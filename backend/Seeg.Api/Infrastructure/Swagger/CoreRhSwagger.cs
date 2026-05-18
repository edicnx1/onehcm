using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace Seeg.Api.Infrastructure.Swagger;

public static class CoreRhSwagger
{
    public static void Configure(SwaggerGenOptions o)
    {
        o.SwaggerDoc("core-rh", new OpenApiInfo 
        { 
            Title = "CNXOne Paie — Core RH", 
            Version = "v1", 
            Description = "Validation des congés et des temps (Supervision)." 
        });
    }
}
