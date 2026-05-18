using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Endpoints;
using Seeg.Api.Storage;
using Seeg.Api.Swagger;
using Seeg.Api.Infrastructure.Swagger;
using Swashbuckle.AspNetCore.SwaggerUI;
using Seeg.Engine.Runner;
using Serilog;
using Seeg.Api.Features.Audit;
using Seeg.Api.Features.Notifications;
using Seeg.Api.Services;
using System.Reflection;
using FluentValidation;
using Seeg.Api.Validators;
using Dapper;
using BCrypt.Net;
using Seeg.Api.Models;

SqlMapper.AddTypeHandler(new DateOnlyTypeHandler());

var builder = WebApplication.CreateBuilder(args);

// ---- Configuration Loading ------------------------------------------------
builder.Configuration
    .AddJsonFile("appsettings.json", optional: false, reloadOnChange: true)
    .AddJsonFile($"appsettings.{builder.Environment.EnvironmentName}.json", optional: true, reloadOnChange: true)
    .AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true) // Surcharge locale
    .AddEnvironmentVariables();

// ---- Logging --------------------------------------------------------------
builder.Host.UseSerilog((ctx, lc) => lc
    .ReadFrom.Configuration(ctx.Configuration)
    .Enrich.FromLogContext()
    .WriteTo.Console());

// ---- Configuration --------------------------------------------------------
var jwtCfg     = builder.Configuration.GetSection("Jwt").Get<JwtOptions>()
    ?? throw new InvalidOperationException("Missing Jwt config section");
var rbacCfg    = builder.Configuration.GetSection("RoleMapping").Get<Dictionary<string, string>>() ?? new();
var minioCfg   = builder.Configuration.GetSection("Minio").Get<MinioOptions>() ?? new();

builder.Services.AddSingleton(jwtCfg);
builder.Services.AddSingleton(rbacCfg);
builder.Services.AddSingleton(minioCfg);

// ---- Postgres pools (one per security scope) ------------------------------
string GetConnString(string name)
{
    var cs = builder.Configuration.GetConnectionString(name)
             ?? throw new InvalidOperationException($"{name} missing");

    if (cs.StartsWith("postgres://") || cs.StartsWith("postgresql://"))
    {
        var uri = new Uri(cs);
        var userInfo = uri.UserInfo.Split(':');
        var user = userInfo[0];
        var pass = userInfo.Length > 1 ? userInfo[1] : "";
        var host = uri.Host;
        var port = uri.Port > 0 ? uri.Port : 5432;
        var db = uri.AbsolutePath.TrimStart('/');
        
        return $"Host={host};Port={port};Database={db};Username={user};Password={pass};Pooling=true;SSL Mode=Require;Trust Server Certificate=true;";
    }
    return cs;
}

NpgsqlDataSource BuildPool(string cs) =>
    new NpgsqlDataSourceBuilder(cs)
        .EnableDynamicJson()
        .Build();

builder.Services.AddSingleton<NpgsqlDataSource>(_ => BuildPool(GetConnString("Pg_RW")));
builder.Services.AddKeyedSingleton<NpgsqlDataSource>("ro", (_, _) => BuildPool(GetConnString("Pg_RO")));

// ---- Services -------------------------------------------------------------
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IAuditService, AuditService>();
builder.Services.AddScoped<AccountingService>();
builder.Services.AddScoped<ExternalFileProcessor>();
builder.Services.AddSingleton<JwtService>();
builder.Services.AddMemoryCache();
builder.Services.AddValidatorsFromAssemblyContaining<CreateUserValidator>();
builder.Services.AddScoped<FicheSignaletiqueService>();
builder.Services.AddProblemDetails();

// Storage & Payroll Engine
builder.Services.AddSingleton<MinioStorage>();
builder.Services.AddSingleton<AePdfService>();
builder.Services.AddSingleton<RiaPdfService>();
builder.Services.AddSingleton<PayslipPdfService>();
builder.Services.AddSingleton<AccountingPdfService>();
builder.Services.AddSingleton<IReferenceLookups>(sp =>
{
    var ds = sp.GetRequiredService<NpgsqlDataSource>();
    return new PgReferenceLookups(ds);
});
builder.Services.AddScoped<PayslipBuilder>();
builder.Services.AddHostedService<Seeg.Api.Services.NouvelleStatusProcessor>();

// ---- Authn / Authz --------------------------------------------------------
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer           = true,
            ValidateAudience         = true,
            ValidateIssuerSigningKey = true,
            ValidateLifetime         = true,
            ValidIssuer              = jwtCfg.Issuer,
            ValidAudience            = jwtCfg.Audience,
            IssuerSigningKey         = JwtService.LoadPublicKey(jwtCfg),
            NameClaimType            = ClaimTypes.Email,
            RoleClaimType            = ClaimTypes.Role,
            ClockSkew                = TimeSpan.FromSeconds(30),
        };
    });

builder.Services.AddAuthorization(opts =>
{
    foreach (var (policy, roles) in RbacPolicies.Map)
        opts.AddPolicy(policy, p => p.RequireRole(roles));
});

builder.Services.AddCors(opts => opts.AddDefaultPolicy(p =>
    p.WithOrigins(builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>())
     .AllowCredentials().AllowAnyHeader().AllowAnyMethod()));

// ---- Forwarded headers ----------------------------------------------------
builder.Services.Configure<ForwardedHeadersOptions>(o =>
{
    o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    o.KnownIPNetworks.Clear();
    o.KnownProxies.Clear();
});

// ---- Response compression -------------------------------------------------
builder.Services.AddResponseCompression(o =>
{
    o.EnableForHttps = true;
    o.Providers.Add<BrotliCompressionProvider>();
    o.Providers.Add<GzipCompressionProvider>();
    o.MimeTypes = ResponseCompressionDefaults.MimeTypes.Concat(new[]
    {
        "application/json", "application/problem+json", "text/csv"
    });
});

// ---- Output cache ---------------------------------------------------------
builder.Services.AddOutputCache(o =>
{
    o.AddBasePolicy(b => b.Expire(TimeSpan.FromSeconds(15)));
    o.AddPolicy("periods",  b => b.Expire(TimeSpan.FromMinutes(5)).Tag("periods"));
});

// ---- Rate limiting --------------------------------------------------------
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(ctx =>
    {
        var key = ctx.User.Identity?.IsAuthenticated == true
            ? "u:" + (ctx.User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "anon")
            : "ip:" + (ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown");

        return RateLimitPartition.GetTokenBucketLimiter(key, _ => new TokenBucketRateLimiterOptions
        {
            TokenLimit = 240,
            TokensPerPeriod = 120,
            ReplenishmentPeriod = TimeSpan.FromMinutes(1),
            AutoReplenishment = true
        });
    });
});

// ---- Health checks --------------------------------------------------------
builder.Services.AddHealthChecks()
    .AddNpgSql(
        GetConnString("Pg_RO"),
        name: "postgres",
        tags: new[] { "ready" });

// ---- Swagger --------------------------------------------------------------
builder.Services.AddRoleBasedSwagger();

var app = builder.Build();

// ---- Run Migrations (DbUp) ------------------------------------------------
{
    var migrationCs = GetConnString("Pg_RW");
    var upgrader = DbUp.DeployChanges.To
        .PostgresqlDatabase(migrationCs)
        .WithScriptsEmbeddedInAssembly(typeof(Program).Assembly)
        .JournalToPostgresqlTable("public", "schemaversions")
        .LogToConsole()
        .Build();

    try
    {
        var result = upgrader.PerformUpgrade();
        if (!result.Successful)
        {
            Log.Warning(result.Error, "Database migration completed with warnings or non-critical errors. Continuing startup...");
        }
        else
        {
            Log.Information("Database migration successful.");
        }
    }
    catch (Exception ex)
    {
        Log.Error(ex, "A critical error occurred during database migration, but we will attempt to continue startup.");
    }
}

// Warm-load the reference snapshot
try
{
    if (app.Services.GetService<IReferenceLookups>() is PgReferenceLookups pg)
        await pg.ReloadAsync();
}
catch (Exception ex)
{
    Log.Warning(ex, "Reference lookups failed to warm-load");
}

// Warm-initialize MinIO bucket
try
{
    if (app.Services.GetService<MinioStorage>() is { } minio)
        await minio.EnsureBucketAsync();
}
catch (Exception ex)
{
    Log.Warning(ex, "MinIO bucket initialization failed to warm-load");
}

app.UseExceptionHandler();
app.UseStatusCodePages();

app.UseForwardedHeaders();
app.UseSerilogRequestLogging();
app.UseResponseCompression();
app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseMiddleware<AuditLoggingMiddleware>();
app.UseAuthorization();
app.UseOutputCache();

app.UseSwagger();
app.UseSwaggerUI(o =>
{
    o.SwaggerEndpoint("/swagger/auth/swagger.json", "1. Authentification");
    o.SwaggerEndpoint("/swagger/system/swagger.json", "2. Système");
    o.SwaggerEndpoint("/swagger/sirh/swagger.json", "3. SIRH");
    o.SwaggerEndpoint("/swagger/employee/swagger.json", "4. Employee");
    o.SwaggerEndpoint("/swagger/dfc/swagger.json", "5. DFC");
    o.SwaggerEndpoint("/swagger/dsi/swagger.json", "6. DSI");
    o.SwaggerEndpoint("/swagger/core-rh/swagger.json", "7. Core RH");
    o.SwaggerEndpoint("/swagger/chef-secteur/swagger.json", "8. Chef de Secteur");
    o.SwaggerEndpoint("/swagger/paie/swagger.json", "9. Paie (Gestionnaire)");
    o.RoutePrefix = string.Empty;
});

// ---- Endpoint groups ------------------------------------------------------
var v1 = app.MapGroup("/v1");

app.MapAuditEndpoints();
app.MapNotificationEndpoints();

AuthEndpoints.Map(v1);
EmployeesEndpoints.Map(v1); // Unified Employees management (US-4.1)
PeriodsEndpoints.Map(v1);
PayslipsEndpoints.Map(v1);
DocumentsEndpoints.Map(v1);
CalculationsEndpoints.Map(v1);
DashboardEndpoints.Map(v1);
CompanyEndpoints.Map(v1);
PayrollItemsEndpoints.Map(v1);
LegalParamsEndpoints.Map(v1);
DfcDashboardEndpoints.Map(v1);
AbsenceEndpoints.Map(v1);
TimeEndpoints.Map(v1);
ChefSecteurEndpoints.Map(v1);
RhEndpoints.Map(v1);
AccountingEndpoints.Map(v1);
PaymentEndpoints.Map(v1);
ExternalFilesEndpoints.Map(v1);
            CasiEndpoints.Map(v1);
            ReferenceEndpoints.Map(v1);
            RegulatoryWatchEndpoints.Map(v1);
PayrollDictionaryEndpoints.Map(v1);
PayrollEndpoints.Map(v1);
            SeedDataEndpoints.Map(app);


app.MapGet("/v1/version", () => Results.Ok(new { 
    version = "1.0.0-automated", 
    deployment_date = DateTime.UtcNow.ToString("O"),
    environment = "Production (Render)",
    status = "running"
}))
.WithTags("Système")
.WithGroupName("system")
.WithSummary("Version de l'API")
.WithDescription("Permet de vérifier si le dernier déploiement a bien été pris en compte.");

app.MapGet("/health", () => Results.Ok(new { status = "ok" }))
   .WithTags("Système")
   .WithGroupName("system")
   .WithSummary("Vérification de santé (Ping)");

app.MapHealthChecks("/health/ready")
   .WithTags("Système")
   .WithGroupName("system")
   .WithSummary("État détaillé des dépendances");

// ---- Seed Admin -----------------------------------------------------------
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
    await using var conn = await db.OpenConnectionAsync();
    
    var hash = BCrypt.Net.BCrypt.HashPassword("admin123");
    
    // On cherche si un ADMIN existe déjà avec un ID différent
    var existingId = await conn.ExecuteScalarAsync<long?>(
        "SELECT id FROM hr.employee WHERE matricule = 'ADMIN'");
    
    long adminId = existingId ?? 1000;
    
    // On s'assure que la personne existe pour l'admin
    await conn.ExecuteAsync(@"
        INSERT INTO hr.person (id, org_id, family_name, first_name, email, nationality)
        VALUES (@Id, 1, 'ADMIN', 'System', 'admin@seeg.ga', 'GA')
        ON CONFLICT (id) DO NOTHING;", new { Id = adminId });
        
    await conn.ExecuteAsync(@"
        INSERT INTO hr.employee (id, org_id, matricule, status, first_hire_date)
        VALUES (@Id, 1, 'ADMIN', 'active', now())
        ON CONFLICT (id) DO NOTHING;", new { Id = adminId });

    await conn.ExecuteAsync(@"
        INSERT INTO core.user_account (id, username, password_hash, role, must_change_password)
        VALUES (@Id, 'ADMIN', @Hash, 'ADMIN_SIRH', false)
        ON CONFLICT (username) DO UPDATE SET password_hash = @Hash;",
        new { Id = adminId, Hash = hash });

    // Migration SQL : Pièces jointes absences
    await conn.ExecuteAsync("ALTER TABLE time_.absence ADD COLUMN IF NOT EXISTS piece_jointe_filename text;");

    // Migration SQL : Echelon et Timestamps
    await conn.ExecuteAsync(@"
        ALTER TABLE hr.employee ADD COLUMN IF NOT EXISTS echelon int;
        
        ALTER TABLE time_.overtime ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now();
        ALTER TABLE time_.overtime ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now();
        
        ALTER TABLE time_.absence ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now();
        ALTER TABLE time_.absence ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now();
        
        -- CASI Loan improvements
        ALTER TABLE pay.casi_loan_request ADD COLUMN IF NOT EXISTS unite text;
        ALTER TABLE pay.casi_loan_request ADD COLUMN IF NOT EXISTS nb_mois int;
        ALTER TABLE pay.casi_loan_request ADD COLUMN IF NOT EXISTS justification text;
        ALTER TABLE pay.casi_loan_request ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now();
        ALTER TABLE pay.casi_loan_request ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now();
    ");
}

app.Run();

public partial class Program { }
