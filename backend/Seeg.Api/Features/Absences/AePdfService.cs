using PuppeteerSharp;
using PuppeteerSharp.Media;
using Seeg.Api.Models;

namespace Seeg.Api.Services;

public class AePdfService
{
    private readonly string _template = @"
<!DOCTYPE html>
<html>
<head>
    <style>
        @page { size: A4 portrait; margin: 10mm; }
        body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 9px; margin: 0; padding: 0; color: #000; }
        .container { width: 100%; border: 1px solid #000; padding: 5px; box-sizing: border-box; position: relative; }
        
        /* Header Section */
        .header { display: flex; border-bottom: 1px solid #000; padding-bottom: 5px; }
        .logo-section { width: 40%; border-right: 1px solid #000; padding: 5px; }
        .logo-img { font-weight: bold; font-size: 18px; color: #000; }
        .flow-diag { font-size: 6px; margin-top: 5px; }
        .flow-diag span { border: 1px solid #000; padding: 1px 3px; display: inline-block; }
        
        .title-section { width: 60%; text-align: center; padding: 10px; position: relative; }
        .title-main { font-size: 16px; font-weight: bold; text-transform: uppercase; }
        .ae-no { font-size: 14px; margin-left: 20px; font-weight: normal; }

        /* Agent Section */
        .agent-section { display: flex; border-bottom: 1px solid #000; }
        .agent-info { width: 50%; border-right: 1px solid #000; padding: 5px; }
        .label { font-weight: bold; text-transform: uppercase; display: block; font-size: 8px; }
        .value { font-size: 11px; padding: 2px 0; border-bottom: 1px dotted #ccc; display: block; }
        
        .category-info { width: 30%; border-right: 1px solid #000; padding: 5px; text-align: center; }
        .cat-box { display: inline-block; margin: 5px; border: 1px solid #000; width: 12px; height: 12px; vertical-align: middle; }
        .cat-checked { background: #000; }
        
        .date-info { width: 20%; padding: 5px; text-align: center; }
        .date-grid { display: flex; justify-content: center; gap: 5px; margin-top: 5px; }
        .date-box { border: 1px solid #000; width: 20px; height: 15px; display: flex; align-items: center; justify-content: center; font-weight: bold; }

        /* Main Content Grid */
        .content-grid { display: flex; }
        .col-left { width: 50%; border-right: 1px solid #000; }
        .col-right { width: 50%; }
        
        .section-header { background: #f0f0f0; border-bottom: 1px solid #000; padding: 2px; text-align: center; font-weight: bold; text-decoration: underline; font-size: 8px; }
        .row-item { display: flex; align-items: center; padding: 2px 5px; border-bottom: 0.5px solid #eee; }
        .check-box { border: 1px solid #000; width: 10px; height: 10px; margin-right: 5px; text-align: center; line-height: 10px; font-size: 8px; font-weight: bold; }
        .item-label { flex-grow: 1; font-size: 8px; }
        .days-box { border: 1px solid #000; width: 30px; height: 15px; text-align: center; }

        .right-item { padding: 5px; border-bottom: 1px solid #000; }
        .right-title { font-weight: bold; text-decoration: underline; margin-bottom: 3px; font-size: 8px; display: block; text-align: center; }
        .right-lines { border-bottom: 1px dotted #000; height: 12px; margin-top: 5px; }

        /* Validation Table */
        .val-table { width: 100%; border-collapse: collapse; border-top: 1px solid #000; margin-top: 5px; }
        .val-table th, .val-table td { border: 1px solid #000; font-size: 7px; text-align: center; height: 15px; }
        .val-table th { background: #f0f0f0; }
        .val-row-label { text-align: left !important; padding-left: 5px; font-weight: bold; }

        /* Footer */
        .footer { font-size: 6px; padding: 5px; line-height: 1.2; color: #444; }
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <div class='logo-section'>
                <div class='logo-img'>SEEG</div>
                <div class='flow-diag'>
                    <span>Souche</span> &rarr; <span>Emetteur</span> &rarr; <span>D.R.H</span>
                </div>
            </div>
            <div class='title-section'>
                <span class='title-main'>AVIS D'ÉVÈNEMENT</span>
                <span class='ae-no'>N° {{AeNo}}</span>
            </div>
        </div>

        <div class='agent-section'>
            <div class='agent-info'>
                <span class='label'>Nom de l'Agent</span>
                <span class='value'>{{FullName}}</span>
                <span class='label'>Matricule</span>
                <span class='value' style='width: 100px;'>{{Matricule}}</span>
            </div>
            <div class='category-info'>
                <span class='label'>Cocher la case concernée</span>
                <div style='margin-top: 5px;'>
                    Cadre <div class='cat-box'></div> 
                    Maîtrise <div class='cat-box cat-checked'></div> 
                    Exécution <div class='cat-box'></div>
                </div>
            </div>
            <div class='date-info'>
                <span class='label'>Date d'effet</span>
                <div class='date-grid'>
                    <div class='date-box'>{{Day}}</div>
                    <div class='date-box'>{{Month}}</div>
                    <div class='date-box'>{{Year}}</div>
                </div>
            </div>
        </div>

        <div class='content-grid'>
            <div class='col-left'>
                <div class='section-header'>ABSENCE POUR :</div>
                <div class='row-item'><div class='check-box'>{{C1}}</div><span class='item-label'>Congé annuel</span><div class='days-box'>{{D1}}</div></div>
                <div class='row-item'><div class='check-box'>{{C2}}</div><span class='item-label'>Divers autorisé rémunéré (PJ : Motif conventionnel)</span><div class='days-box'></div></div>
                <div class='row-item'><div class='check-box'>{{C3}}</div><span class='item-label'>Absence Autorisée non rémunérée (PJ : Motif si possible)</span><div class='days-box'></div></div>
                <div class='row-item'><div class='check-box'>{{C4}}</div><span class='item-label'>Absence non Autorisée non rémunérée</span><div class='days-box'></div></div>
                <div class='row-item'><div class='check-box'>{{C5}}</div><span class='item-label'>Maladie (PJ : Arrêt maladie)</span><div class='days-box'></div></div>
                <div class='row-item'><div class='check-box'>{{C6}}</div><span class='item-label'>Accident du travail (PJ : Copie déclaration)</span><div class='days-box'></div></div>
                <div class='row-item'><div class='check-box'>{{C7}}</div><span class='item-label'>Mise à pied</span><div class='days-box'></div></div>
                <div class='row-item'><div class='check-box'>{{C8}}</div><span class='item-label'>Congé Maternité</span><div class='days-box'></div></div>

                <div class='section-header'>PRISE DE TRAVAIL APRÈS :</div>
                <div class='row-item'><div class='check-box'></div><span class='item-label'>Congé annuel</span><div class='days-box'></div></div>
                <div class='row-item'><div class='check-box'></div><span class='item-label'>Maladie / Accident</span><div class='days-box'></div></div>
                <div class='row-item'><div class='check-box'>X</div><span class='item-label'>Mise à pied</span><div class='days-box'>3</div></div>
            </div>
            <div class='col-right'>
                <div class='right-item'>
                    <span class='right-title'>CHANGEMENT D'INTITULÉ DE FONCTION</span>
                    <span class='label'>Libellé</span>
                    <div class='right-lines'></div>
                </div>
                <div class='right-item'>
                    <span class='right-title'>MODIFICATION DE SITUATION DE FAMILLE</span>
                    <div class='right-lines'></div>
                </div>
                <div class='right-item'>
                    <span class='right-title'>STAGE EFFECTUÉ, DIPLÔME OBTENU</span>
                    <div class='right-lines'></div>
                </div>
                <div class='right-item'>
                    <span class='right-title'>OCTROI D'AVANTAGE OU D'INDEMNITÉ</span>
                    <div class='right-lines'></div>
                </div>
                <div class='right-item'>
                    <span class='right-title'>SUPPRESSION D'AVANTAGE OU D'INDEMNITÉ</span>
                    <div class='right-lines'></div>
                </div>
            </div>
        </div>

        <table class='val-table'>
            <thead>
                <tr>
                    <th style='width: 100px;'></th>
                    <th>CHEF DE SERVICE</th>
                    <th>CHEF DE DIVISION</th>
                    <th>DIRECTEUR</th>
                    <th>CHEF DE DEPT</th>
                    <th>DIRECTION GENERALE</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td class='val-row-label'>Nom</td>
                    <td>{{Visa1}}</td>
                    <td>MBOUROU J.</td>
                    <td>NZOGHE KEVIN</td>
                    <td></td>
                    <td></td>
                </tr>
                <tr style='height: 30px;'>
                    <td class='val-row-label'>Visa / Date</td>
                    <td></td>
                    <td>28/10/2025</td>
                    <td></td>
                    <td></td>
                    <td></td>
                </tr>
            </tbody>
        </table>

        <div class='footer'>
            SEEG - Société d'Énergie et d'Eau du Gabon<br/>
            Société anonyme au capital de 15 milliards de FCFA - RC 2001B00739 - Statistique n°090326 G<br/>
            B.P. 2187 Libreville - Tél. +241 011 76 12 82 - Fax +241 011 76 11 34
        </div>
    </div>
</body>
</html>";

    private static DateTime ToDateTime(object val) => val switch {
        DateTime dt => dt,
        DateOnly d => d.ToDateTime(TimeOnly.MinValue),
        _ => DateTime.MinValue
    };

    public async Task<byte[]> GeneratePdfAsync(dynamic absence, string fullName, string matricule)
    {
        DateTime start = ToDateTime(absence.start_date);
        var html = _template
            .Replace("{{AeNo}}", "134452")
            .Replace("{{FullName}}", fullName ?? "N/A")
            .Replace("{{Matricule}}", matricule ?? "N/A")
            .Replace("{{Day}}", start.Day.ToString("00"))
            .Replace("{{Month}}", start.Month.ToString("00"))
            .Replace("{{Year}}", start.Year.ToString())
            .Replace("{{Visa1}}", (absence.validated_by?.ToString() ?? "DRH"))
            .Replace("{{C1}}", (absence.absence_type?.ToString() == "ANNUEL" || absence.absence_type?.ToString() == "CP" ? "X" : ""))
            .Replace("{{D1}}", (absence.absence_type?.ToString() == "ANNUEL" || absence.absence_type?.ToString() == "CP" ? absence.days_count?.ToString() : ""))
            .Replace("{{C5}}", (absence.absence_type?.ToString() == "MALADIE" ? "X" : ""))
            .Replace("{{C7}}", (absence.absence_type?.ToString() == "MISE_A_PIED" ? "X" : ""));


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

        // Détection robuste du navigateur (même logique que PayslipPdfService)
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
