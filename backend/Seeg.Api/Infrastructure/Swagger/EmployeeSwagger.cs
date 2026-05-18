using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace Seeg.Api.Infrastructure.Swagger;

public static class EmployeeSwagger
{
    public static void Configure(SwaggerGenOptions o)
    {
        o.SwaggerDoc("employee", new OpenApiInfo 
        { 
            Title = "CNXOne Paie — Employee", 
            Version = "v1", 
            Description = "Gestion des dossiers agents et profil personnel." 
        });
    }
}
