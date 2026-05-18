using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace Seeg.Api.Swagger;

/// <summary>
/// Attribue dynamiquement des tags spécifiques aux routes de validation de la veille réglementaire
/// et aux référentiels dupliqués pour le Gestionnaire de Paie.
/// </summary>
public class RegulatoryValidationSwaggerFilter : IOperationFilter
{
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        var path = context.ApiDescription.RelativePath ?? "";
        if (path.Contains("regulatory-watch", StringComparison.OrdinalIgnoreCase) && 
            (path.Contains("validate-1", StringComparison.OrdinalIgnoreCase) || 
             path.Contains("validate-final", StringComparison.OrdinalIgnoreCase)))
        {
            operation.Tags.Clear();
            if (context.DocumentName == "paie")
            {
                operation.Tags.Add(new OpenApiTag { Name = "Gestionnaire Paie | Veille Légale" });
            }
            else if (context.DocumentName == "core-rh")
            {
                operation.Tags.Add(new OpenApiTag { Name = "Correspondant RH | Veille Légale" });
            }
        }
        else if (path.Equals("v1/referentiels/categories", StringComparison.OrdinalIgnoreCase) || 
                 path.Equals("v1/referentiels/echelons", StringComparison.OrdinalIgnoreCase))
        {
            if (context.DocumentName == "paie")
            {
                operation.Tags.Clear();
                operation.Tags.Add(new OpenApiTag { Name = "Gestionnaire Paie | Préparation & Calcul" });
            }
        }
    }
}
