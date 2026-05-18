using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace Seeg.Api.Infrastructure.Swagger;

public static class SirhSwagger
{
    public static void Configure(SwaggerGenOptions o)
    {
        o.SwaggerDoc("sirh", new OpenApiInfo 
        { 
            Title = "CNXOne Paie — SIRH", 
            Version = "v1", 
            Description = "Paramétrage entreprise, référentiels et tableaux de bord." 
        });
    }
}
