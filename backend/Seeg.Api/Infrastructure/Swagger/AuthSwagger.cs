using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace Seeg.Api.Infrastructure.Swagger;

public static class AuthSwagger
{
    public static void Configure(SwaggerGenOptions o)
    {
        o.SwaggerDoc("auth", new OpenApiInfo 
        { 
            Title = "CNXOne Paie — Authentification", 
            Version = "v1", 
            Description = "Gestion des jetons JWT et audit de connexion." 
        });
    }
}
