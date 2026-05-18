using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace Seeg.Api.Infrastructure.Swagger;

public static class ChefSecteurSwagger
{
    public static void Configure(SwaggerGenOptions o)
    {
        o.SwaggerDoc("chef-secteur", new OpenApiInfo 
        { 
            Title = "CNXOne Paie — Chef de Secteur", 
            Version = "v1", 
            Description = "Saisie des temps et demandes de terrain." 
        });
    }
}
