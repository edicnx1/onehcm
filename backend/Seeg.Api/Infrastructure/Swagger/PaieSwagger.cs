using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace Seeg.Api.Infrastructure.Swagger;

public static class PaieSwagger
{
    public static void Configure(SwaggerGenOptions o)
    {
        o.SwaggerDoc("paie", new OpenApiInfo 
        { 
            Title = "CNXOne Paie — Gestionnaire Paie", 
            Version = "v1", 
            Description = "Calculs de paie, périodes et bulletins (CSP + Gestionnaire)." 
        });
    }
}
