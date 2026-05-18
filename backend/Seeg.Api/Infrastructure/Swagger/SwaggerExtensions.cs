using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;
using System.Reflection;
using Seeg.Api.Swagger;

namespace Seeg.Api.Infrastructure.Swagger;

public static class SwaggerExtensions
{
    public static void AddRoleBasedSwagger(this IServiceCollection services)
    {
        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen(o =>
        {
            // Appels aux fichiers auxiliaires
            AuthSwagger.Configure(o);
            SystemSwagger.Configure(o);
            SirhSwagger.Configure(o);
            EmployeeSwagger.Configure(o);
            DfcSwagger.Configure(o);
            DsiSwagger.Configure(o);
            CoreRhSwagger.Configure(o);
            ChefSecteurSwagger.Configure(o);
            PaieSwagger.Configure(o);

            o.DocumentFilter<SwaggerTagDescriptionFilter>();
            o.OperationFilter<RegulatoryValidationSwaggerFilter>();

            o.DocInclusionPredicate((docName, apiDesc) => 
            {
                if (!apiDesc.TryGetMethodInfo(out _)) return false;

                var path = apiDesc.RelativePath ?? "";
                if (path.Contains("regulatory-watch", StringComparison.OrdinalIgnoreCase) && 
                    (path.Contains("validate-1", StringComparison.OrdinalIgnoreCase) || 
                     path.Contains("validate-final", StringComparison.OrdinalIgnoreCase)))
                {
                    return docName == "paie" || docName == "core-rh";
                }

                if (path.Equals("v1/referentiels/categories", StringComparison.OrdinalIgnoreCase) || 
                    path.Equals("v1/referentiels/echelons", StringComparison.OrdinalIgnoreCase))
                {
                    if (docName == "paie") return true;
                }

                return apiDesc.GroupName == docName;
            });

            o.AddSecurityDefinition("bearer", new OpenApiSecurityScheme
            {
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT",
                Description = "Entrez votre token JWT. Format : Bearer {token}"
            });

            o.AddSecurityRequirement(new OpenApiSecurityRequirement
            {
                [new OpenApiSecurityScheme 
                { 
                    Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "bearer" } 
                }] = Array.Empty<string>()
            });

            var xmlFile = $"{Assembly.GetExecutingAssembly().GetName().Name}.xml";
            var xmlPath = Path.Combine(AppContext.BaseDirectory, xmlFile);
            if (File.Exists(xmlPath)) o.IncludeXmlComments(xmlPath);
        });
    }
}
