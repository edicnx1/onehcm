using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace Seeg.Api.Swagger;

/// <summary>
/// Injecte les descriptions globales des tags dans le document OpenAPI.
/// Utilise la configuration centralisée dans SwaggerConfig.
/// </summary>
public class SwaggerTagDescriptionFilter : IDocumentFilter
{
    public void Apply(OpenApiDocument swaggerDoc, DocumentFilterContext context)
    {
        SwaggerConfig.ApplyTags(swaggerDoc);
    }
}
