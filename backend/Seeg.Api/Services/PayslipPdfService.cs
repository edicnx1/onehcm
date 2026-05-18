using PuppeteerSharp;
using PuppeteerSharp.Media;
using Seeg.Api.Models;
using System.Text;

namespace Seeg.Api.Services;

public sealed class PayslipPdfService
{
    public async Task<byte[]> GenerateAsync(PayslipDetail data)
    {
        var html = BuildHtml(data);
        var options = new LaunchOptions 
        { 
            Headless = true, 
            Args = new[] 
            { 
                "--no-sandbox", 
                "--disable-setuid-sandbox", 
                "--disable-dev-shm-usage", 
                "--disable-gpu"
            } 
        };

        // Détection robuste du navigateur :
        // 1. Variable d'environnement (définie dans le Dockerfile de production)
        // 2. Google Chrome Stable (installé via le dépôt officiel Google)
        // 3. Chromium natif Debian (pas le stub snap d'Ubuntu)
        // 4. Fallback: téléchargement automatique pour le développement local
        var envPath = Environment.GetEnvironmentVariable("PUPPETEER_EXECUTABLE_PATH");
        if (!string.IsNullOrEmpty(envPath) && System.IO.File.Exists(envPath))
        {
            options.ExecutablePath = envPath;
        }
        else if (System.IO.File.Exists("/usr/bin/google-chrome-stable"))
        {
            options.ExecutablePath = "/usr/bin/google-chrome-stable";
        }
        else if (System.IO.File.Exists("/usr/bin/chromium"))
        {
            options.ExecutablePath = "/usr/bin/chromium";
        }
        else
        {
            await EnsureBrowserDownloadedAsync();
        }

        using var browser = await Puppeteer.LaunchAsync(options);
        using var page = await browser.NewPageAsync();
        await page.SetContentAsync(html);
        
        return await page.PdfDataAsync(new PdfOptions
        {
            Format = PaperFormat.A4,
            PrintBackground = true,
            MarginOptions = new MarginOptions { Top = "10mm", Bottom = "10mm", Left = "10mm", Right = "10mm" }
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

    private string BuildHtml(PayslipDetail d)
    {
        var sb = new StringBuilder();
        sb.Append(@"<!DOCTYPE html>
<html lang='fr'>
<head>
    <meta charset='UTF-8'>
    <style>
        body { font-family: 'Arial', sans-serif; font-size: 10pt; color: #333; margin: 0; padding: 0; }
        .container { width: 100%; }
        
        /* Multi-page support */
        @media print {
            thead { display: table-header-group; }
            tfoot { display: table-footer-group; }
            button { display: none; }
            body { margin: 0; }
        }
        
        /* Header */
        .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
        .logo { width: 80px; }
        .logo img { width: 100%; }
        .title-box { border: 1px solid #000; padding: 10px 40px; font-weight: bold; font-size: 14pt; }
        .bulletin-no { font-size: 16pt; font-weight: bold; color: #555; }
        
        /* Company Info */
        .company-info { font-size: 8pt; margin-top: 5px; }

        /* Employee Block */
        .employee-block { border: 1px solid #ccc; width: 100%; border-collapse: collapse; margin-bottom: 20px; page-break-inside: avoid; }
        .employee-block td { border: 1px solid #ccc; padding: 5px; }
        .label { font-size: 7pt; color: #666; text-transform: uppercase; }
        .value { font-weight: bold; font-size: 10pt; }

        /* Lines Table */
        .lines-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        .lines-table th { border: 1px solid #ccc; background: #f9f9f9; padding: 5px; font-size: 8pt; text-align: left; }
        .lines-table td { border-left: 1px solid #ccc; border-right: 1px solid #ccc; padding: 4px 8px; font-size: 9pt; }
        .lines-table tr.last td { border-bottom: 1px solid #ccc; }
        .num { text-align: right; }
        
        /* Section Dividers / Totals */
        .row-total { font-weight: bold; background: #f0f0f0; page-break-inside: avoid; }
        .row-total td { border-top: 1px solid #000; border-bottom: 1px solid #000; }

        /* Footer / Cumuls */
        .footer-container { page-break-inside: avoid; }
        .cumuls-table { width: 100%; border-collapse: collapse; border: 1px solid #333; margin-top: 10px; }
        .cumuls-table th { border: 1px solid #333; background: #eee; font-size: 7pt; padding: 2px; }
        .cumuls-table td { border: 1px solid #333; font-size: 8pt; padding: 3px; text-align: right; }
        .cumuls-label { font-weight: bold; background: #eee; text-align: left; }
        
        .net-a-payer-box { border: 2px solid #000; padding: 5px; text-align: center; font-weight: bold; font-size: 12pt; display: inline-block; float: right; }
        .clearfix { clear: both; }
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <div class='company-info'>
                <div class='value'>SEEG</div>
                <div>Société d'Énergie et d'Eau du Gabon</div>
                <div>BP 2187 Libreville</div>
            </div>
            <div class='title-box'>BULLETIN DE PAIE</div>
            <div class='bulletin-no'>946757</div>
        </div>

        <table class='employee-block'>
            <tr>
                <td style='width: 15%'><div class='label'>Matricule</div><div class='value'>"); sb.Append(d.Header.Matricule); sb.Append(@"</div></td>
                <td style='width: 45%'><div class='label'>Emploi</div><div class='value'>Ingénieur Principal</div></td>
                <td style='width: 40%' colspan='2'><div class='label'>Nom et Prénoms</div><div class='value'>"); sb.Append(d.Header.FullName); sb.Append(@"</div></td>
            </tr>
            <tr>
                <td><div class='label'>Date embauche</div><div class='value'>01/01/2010</div></td>
                <td><div class='label'>Catégorie / Échelon</div><div class='value'>Cadre / A1</div></td>
                <td><div class='label'>N° CNSS</div><div class='value'>123-456-789</div></td>
                <td><div class='label'>Parts Fiscales</div><div class='value'>2.5</div></td>
            </tr>
        </table>

        <table class='lines-table'>
            <thead>
                <tr>
                    <th style='width: 40%'>Libellé de la rubrique</th>
                    <th style='width: 15%'>Base/Nbre</th>
                    <th style='width: 10%'>Taux</th>
                    <th style='width: 17%'>Gains</th>
                    <th style='width: 17%'>Retenues</th>
                </tr>
            </thead>
            <tbody>");

        foreach (var section in d.Sections)
        {
            if (section.Section == "RECAP") continue; // Totaux gérés à part ou insérés au milieu

            foreach (var line in section.Lines)
            {
                bool isTotal = line.RubriqueCode == "BRUT" || line.RubriqueCode == "NET_FISCAL";
                sb.Append(isTotal ? "<tr class='row-total'>" : "<tr>");
                sb.Append("<td>"); sb.Append(line.RubriqueLabel); sb.Append("</td>");
                sb.Append("<td class='num'>"); sb.Append(line.Base?.ToString("N0") ?? ""); sb.Append("</td>");
                sb.Append("<td class='num'>"); sb.Append(line.Rate?.ToString("P2") ?? ""); sb.Append("</td>");
                
                if (line.Sign > 0)
                {
                    sb.Append("<td class='num'>"); sb.Append(line.Amount.ToString("N0")); sb.Append("</td>");
                    sb.Append("<td></td>");
                }
                else
                {
                    sb.Append("<td></td>");
                    sb.Append("<td class='num'>"); sb.Append(line.Amount.ToString("N0")); sb.Append("</td>");
                }
                sb.Append("</tr>");
            }
        }

        sb.Append(@"
                <tr class='last'><td>&nbsp;</td><td></td><td></td><td></td><td></td></tr>
            </tbody>
        </table>

        <div class='footer-container'>
            <div style='display: flex; justify-content: flex-end; margin-bottom: 10px;'>
                <div class='net-a-payer-box'>
                    <span style='font-size: 8pt;'>NET A PAYER :</span> "); sb.Append(d.Header.NetAPayer.ToString("N0")); sb.Append(@" FCFA
                </div>
            </div>
            <div class='clearfix'></div>

            <table class='cumuls-table'>
                <tr>
                    <th>Brut Imposable</th>
                    <th>Indem. non imp.</th>
                    <th>CNSS YTD</th>
                    <th>IRPP YTD</th>
                    <th>NET A PAYER</th>
                </tr>
                <tr>
                    <td>25 400 000</td>
                    <td>2 450 000</td>
                    <td>635 000</td>
                    <td>4 500 000</td>
                    <td style='font-weight: bold;'>"); sb.Append(d.Header.NetAPayer.ToString("N0")); sb.Append(@"</td>
                </tr>
            </table>
        </div>
    </div>
</body>
</html>");
        return sb.ToString();
    }
}
