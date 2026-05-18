using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace Seeg.Api.Infrastructure.Swagger;

public static class DfcSwagger
{
    public static void Configure(SwaggerGenOptions o)
    {
        o.SwaggerDoc("dfc", new OpenApiInfo 
        { 
            Title = "CNXOne Paie — DFC", 
            Version = "v1", 
            Description = "Comptabilité, virements et prêts CASI." 
        });
    }
}
