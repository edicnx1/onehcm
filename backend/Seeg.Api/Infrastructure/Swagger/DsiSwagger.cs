using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace Seeg.Api.Infrastructure.Swagger;

public static class DsiSwagger
{
    public static void Configure(SwaggerGenOptions o)
    {
        o.SwaggerDoc("dsi", new OpenApiInfo 
        { 
            Title = "CNXOne Paie — DSI", 
            Version = "v1", 
            Description = "Intégration technique et logs d'audit." 
        });
    }
}
