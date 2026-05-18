using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace Seeg.Api.Infrastructure.Swagger;

public static class SystemSwagger
{
    public static void Configure(SwaggerGenOptions o)
    {
        o.SwaggerDoc("system", new OpenApiInfo 
        { 
            Title = "CNXOne Paie — Système", 
            Version = "v1", 
            Description = "Santé du système, version et notifications." 
        });
    }
}
