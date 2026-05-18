using System.Xml.Serialization;

namespace Seeg.Api.Models;

public record PayrollItemDto(
    string Code,
    string LabelFr,
    string? LabelEn,
    string Classification,
    string Template,
    string Section,
    int DisplayOrder,
    bool PrintOnPayslip,
    string? FormulaCode,
    bool IsActive,
    List<string>? LegacyCodes,
    string? CategorieCollege = null,
    string? Description = null,
    string? BaseCalcul = null,
    decimal? Taux = null,
    decimal? MontantValeur = null,
    decimal? Plafond = null,
    string? Seuil = null,
    bool? IsIrpp = null,
    bool? IsTcs = null,
    bool? IsCnss = null,
    bool? IsCnamgs = null,
    string? RegleCalcul = null,
    string? RegleMetier = null,
    string? RegleMetierLabel = null,
    string? ParametresAssocies = null,
    long? ReferenceLegaleId = null,
    string? ReferenceLegaleTitre = null
);

public record CreatePayrollItemRequest(
    string Code,
    string LabelFr,
    string? LabelEn,
    string Classification,
    string Template,
    string Section,
    int DisplayOrder,
    bool PrintOnPayslip,
    string? FormulaCode,
    List<string>? LegacyCodes,
    string? CategorieCollege = null,
    string? Description = null,
    string? BaseCalcul = null,
    decimal? Taux = null,
    decimal? MontantValeur = null,
    decimal? Plafond = null,
    string? Seuil = null,
    bool? IsIrpp = null,
    bool? IsTcs = null,
    bool? IsCnss = null,
    bool? IsCnamgs = null,
    string? RegleCalcul = null,
    string? RegleMetier = null,
    string? RegleMetierLabel = null,
    object? ParametresAssocies = null,
    long? ReferenceLegaleId = null
);

public record UpdatePayrollItemRequest(
    string LabelFr,
    string? LabelEn,
    string Classification,
    string Template,
    string Section,
    int DisplayOrder,
    bool PrintOnPayslip,
    string? FormulaCode,
    List<string>? LegacyCodes,
    string? CategorieCollege = null,
    string? Description = null,
    string? BaseCalcul = null,
    decimal? Taux = null,
    decimal? MontantValeur = null,
    decimal? Plafond = null,
    string? Seuil = null,
    bool? IsIrpp = null,
    bool? IsTcs = null,
    bool? IsCnss = null,
    bool? IsCnamgs = null,
    string? RegleCalcul = null,
    string? RegleMetier = null,
    string? RegleMetierLabel = null,
    object? ParametresAssocies = null,
    long? ReferenceLegaleId = null
);

// XML Export/Import structures

[XmlRoot("Rubriques")]
public class PayrollItemXmlList
{
    [XmlElement("Rubrique")]
    public List<PayrollItemXml> Items { get; set; } = new();
}

public class PayrollItemXml
{
    [XmlAttribute("code")]
    public string Code { get; set; } = "";
    
    [XmlElement("LabelFr")]
    public string LabelFr { get; set; } = "";

    [XmlElement("LabelEn")]
    public string? LabelEn { get; set; }

    [XmlElement("Classification")]
    public string Classification { get; set; } = "";

    [XmlElement("Template")]
    public string Template { get; set; } = "";

    [XmlElement("Section")]
    public string Section { get; set; } = "";

    [XmlElement("DisplayOrder")]
    public int DisplayOrder { get; set; }

    [XmlElement("PrintOnPayslip")]
    public bool PrintOnPayslip { get; set; }

    [XmlElement("FormulaCode")]
    public string? FormulaCode { get; set; }

    [XmlElement("LegacyCodes")]
    public string? LegacyCodesStr { get; set; } // Comma separated for XML simplicity
}
