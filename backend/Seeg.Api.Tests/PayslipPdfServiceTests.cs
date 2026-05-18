using Seeg.Api.Models;
using Seeg.Api.Services;
using Xunit;

namespace Seeg.Api.Tests;

public class PayslipPdfServiceTests
{
    [Fact]
    public async Task GenerateAsync_WithValidData_ReturnsPdfBytes()
    {
        // Arrange
        var service = new PayslipPdfService();
        var header = new PayslipSummary(
            PayslipId: 1,
            EmployeeId: 5968,
            Matricule: "5968",
            FullName: "BOUANGA MOUSSAVOU Eric Josué",
            PeriodId: 292,
            PeriodLabel: "Avril 2026",
            PayDate: new DateOnly(2026, 04, 25),
            TotalBrut: 1498000,
            NetImposable: 1420000,
            NetAPayer: 997436,
            Status: "draft",
            HasDocument: false
        );

        var lines = new List<PayslipLine>
        {
            new PayslipLine("SAL_DU_MOI", "Salaire de base mensuel", 1498000, null, null, 1498000, 1, "current", 10),
            new PayslipLine("BRUT", "SALAIRE BRUT", 1498000, null, null, 1498000, 1, "current", 100),
            new PayslipLine("CNSS", "Cnss", 1498000, 0.025m, null, 37450, -1, "current", 200),
            new PayslipLine("NET_MOIS", "Net à payer", null, null, null, 997436, 1, "current", 999)
        };

        var sections = new List<PayslipSection>
        {
            new PayslipSection("GAIN_IMP", 1498000, lines.Where(l => l.DisplayOrder < 100).ToList()),
            new PayslipSection("COT_SAL", 37450, lines.Where(l => l.RubriqueCode == "CNSS").ToList()),
            new PayslipSection("RECAP", 997436, lines.Where(l => l.DisplayOrder >= 100).ToList())
        };

        var detail = new PayslipDetail(header, sections);

        // Act
        var pdfBytes = await service.GenerateAsync(detail);

        // Assert
        Assert.NotNull(pdfBytes);
        Assert.True(pdfBytes.Length > 0, "PDF should not be empty");
        
        // Basic PDF header check
        var headerString = System.Text.Encoding.ASCII.GetString(pdfBytes.Take(5).ToArray());
        Assert.Equal("%PDF-", headerString);
    }
}
