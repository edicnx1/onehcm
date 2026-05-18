using PuppeteerSharp;
using PuppeteerSharp.Media;
using System.Text;

namespace Seeg.Api.Services;

public class AccountingPdfService
{
    private readonly string _template = @"
<!DOCTYPE html>
<html>
<head>
    <style>
        @page { size: A4 landscape; margin: 10mm; }
        body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 10px; color: #333; }
        .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0056b3; padding-bottom: 10px; margin-bottom: 20px; }
        .logo { font-size: 24px; font-weight: bold; color: #0056b3; }
        .title { text-align: right; }
        .title h1 { margin: 0; font-size: 18px; text-transform: uppercase; }
        .period { color: #666; }
        
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th { background-color: #f2f2f2; border: 1px solid #ddd; padding: 8px; text-align: left; font-weight: bold; text-transform: uppercase; font-size: 9px; }
        td { border: 1px solid #ddd; padding: 6px; font-size: 9px; }
        .amount { text-align: right; font-family: 'Courier New', Courier, monospace; }
        .total-row { font-weight: bold; background-color: #f9f9f9; }
        
        .footer { position: fixed; bottom: 0; width: 100%; text-align: center; font-size: 8px; color: #999; border-top: 1px solid #eee; padding-top: 5px; }
    </style>
</head>
<body>
    <div class='header'>
        <div class='logo'>SEEG</div>
        <div class='title'>
            <h1>Journal de Paie</h1>
            <div class='period'>Période : {{PeriodLabel}}</div>
        </div>
    </div>

    <table>
        <thead>
            <tr>
                <th style='width: 70px;'>Date</th>
                <th style='width: 60px;'>Compte</th>
                <th>Libellé Compte</th>
                <th style='width: 80px;' class='amount'>Débit</th>
                <th style='width: 80px;' class='amount'>Crédit</th>
                <th style='width: 80px;'>Section</th>
                <th style='width: 150px;'>Employé / Matricule</th>
            </tr>
        </thead>
        <tbody>
            {{Rows}}
        </tbody>
        <tfoot>
            <tr class='total-row'>
                <td colspan='3' style='text-align: right;'>TOTAUX GÉNÉRAUX</td>
                <td class='amount'>{{TotalDebit}}</td>
                <td class='amount'>{{TotalCredit}}</td>
                <td colspan='2'></td>
            </tr>
        </tfoot>
    </table>

    <div class='footer'>
        Généré par ONE HCM PAIE - SEEG | {{Timestamp}} | Page 1/1
    </div>
</body>
</html>";

    public async Task<byte[]> GenerateJournalAsync(string periodLabel, IEnumerable<dynamic> postings)
    {
        var rowsSb = new StringBuilder();
        decimal totalDebit = 0;
        decimal totalCredit = 0;

        foreach (var p in postings)
        {
            decimal debit = (decimal)p.debit_amount;
            decimal credit = (decimal)p.credit_amount;
            totalDebit += debit;
            totalCredit += credit;

            rowsSb.Append($@"
                <tr>
                    <td>{p.posted_at:dd/MM/yyyy}</td>
                    <td>{p.account_code}</td>
                    <td>{p.account_label}</td>
                    <td class='amount'>{debit:N0}</td>
                    <td class='amount'>{credit:N0}</td>
                    <td>{p.work_unit_code}</td>
                    <td>{p.full_name} ({p.matricule})</td>
                </tr>");
        }

        var html = _template
            .Replace("{{PeriodLabel}}", periodLabel)
            .Replace("{{Rows}}", rowsSb.ToString())
            .Replace("{{TotalDebit}}", totalDebit.ToString("N0"))
            .Replace("{{TotalCredit}}", totalCredit.ToString("N0"))
            .Replace("{{Timestamp}}", DateTime.Now.ToString("dd/MM/yyyy HH:mm"));

        await EnsureBrowserDownloadedAsync();
        using var browser = await Puppeteer.LaunchAsync(new LaunchOptions { Headless = true, Args = new[] { "--no-sandbox" } });
        using var page = await browser.NewPageAsync();
        await page.SetContentAsync(html);
        
        return await page.PdfDataAsync(new PdfOptions { 
            Format = PaperFormat.A4, 
            Landscape = true,
            PrintBackground = true 
        });
    }

    private static bool _downloaded = false;
    private static async Task EnsureBrowserDownloadedAsync()
    {
        if (_downloaded) return;
        var browserFetcher = new BrowserFetcher();
        await browserFetcher.DownloadAsync();
        _downloaded = true;
    }
}
