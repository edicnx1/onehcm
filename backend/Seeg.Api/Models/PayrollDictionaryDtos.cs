namespace Seeg.Api.Models;

public class PayrollElementDto
{
    public string Code { get; set; } = string.Empty;
    public string LabelFr { get; set; } = string.Empty;
    public string Section { get; set; } = string.Empty;
    public string? CategorieCollege { get; set; }
    public string? Description { get; set; }
    public string? BaseCalcul { get; set; }
    public decimal? Taux { get; set; }
    public decimal? MontantValeur { get; set; }
    public decimal? Plafond { get; set; }
    public string? Seuil { get; set; }
    public bool IsIrpp { get; set; }
    public bool IsTcs { get; set; }
    public bool IsCnss { get; set; }
    public bool IsCnamgs { get; set; }
    public string? RegleCalcul { get; set; }
    public string? RegleMetier { get; set; }
    public string? RegleMetierLabel { get; set; }
    public string? ParametresAssocies { get; set; } // Stocké en JSON string
    public long? ReferenceLegaleId { get; set; }
    public string? ReferenceLegaleTitre { get; set; }
    public bool IsActive { get; set; }
}

public record UpsertPayrollElementRequest(
    string Code,
    string LabelFr,
    string Section,
    string? Classification,
    string? CategorieCollege,
    string? Description,
    string? BaseCalcul,
    decimal? Taux,
    decimal? MontantValeur,
    decimal? Plafond,
    string? Seuil,
    bool IsIrpp,
    bool IsTcs,
    bool IsCnss,
    bool IsCnamgs,
    string? RegleCalcul,
    string? RegleMetier,
    string? RegleMetierLabel,
    object? ParametresAssocies,
    long? ReferenceLegaleId,
    bool IsActive = true
);
