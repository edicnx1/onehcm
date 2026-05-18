using PuppeteerSharp;
using PuppeteerSharp.Media;
using Seeg.Api.Models;

namespace Seeg.Api.Services;

public class RiaPdfService
{
    private readonly string _template = @"
<!DOCTYPE html>
<html>
<head>
    <style>
        @page { size: A4 landscape; margin: 10mm; }
        body { font-family: Arial, sans-serif; font-size: 10px; margin: 0; padding: 0; color: #000; }
        .container { width: 100%; border: 1.5px solid #000; padding: 10px; box-sizing: border-box; }
        
        /* Header */
        .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; border-bottom: 1px solid #000; padding-bottom: 5px; }
        .logo-box { display: flex; align-items: center; gap: 10px; }
        .logo { border: 2px solid #000; padding: 5px; font-weight: bold; font-size: 14px; }
        .title { font-weight: bold; font-size: 12px; border: 1px solid #000; padding: 5px 20px; text-transform: uppercase; }
        .week-box { border: 1px solid #000; padding: 5px 15px; font-weight: bold; }
        .visa-agent { border: 1px solid #000; padding: 2px 20px 20px 20px; text-align: center; font-size: 9px; }

        /* Info Agent */
        .info-agent { display: flex; gap: 20px; margin-bottom: 10px; font-weight: bold; text-transform: uppercase; }
        .info-field { border-bottom: 1px dotted #000; flex-grow: 1; padding-left: 5px; }

        /* Main Table */
        .main-table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
        .main-table th, .main-table td { border: 1px solid #000; height: 18px; text-align: center; }
        .bg-gray { background-color: #f0f0f0; }
        .row-label { text-align: left !important; padding-left: 5px; font-weight: bold; width: 100px; }
        .col-day { width: 80px; }
        .col-tot { width: 30px; background-color: #f0f0f0; font-weight: bold; }
        
        /* Comments */
        .comments-box { border: 1px solid #000; display: flex; margin-bottom: 10px; height: 60px; }
        .comments-label { width: 100px; border-right: 1px solid #000; padding: 5px; font-weight: bold; text-align: center; font-size: 9px; }
        .comments-content { padding: 5px; font-style: italic; font-size: 11px; flex-grow: 1; }

        /* HR Section */
        .hr-section { border: 1.5px solid #000; margin-bottom: 10px; }
        .hr-title { background: #000; color: #fff; text-align: center; font-weight: bold; padding: 2px; letter-spacing: 2px; font-size: 9px; }
        .hr-table { width: 100%; border-collapse: collapse; }
        .hr-table td { border: 1px solid #000; height: 16px; text-align: center; }

        /* Validation Footer */
        .validation-footer { display: flex; border: 1px solid #000; margin-top: 10px; height: 80px; }
        .val-box { border-right: 1px solid #000; flex: 1; display: flex; flex-direction: column; }
        .val-header { background: #f0f0f0; border-bottom: 1px solid #000; font-weight: bold; font-size: 8px; text-align: center; padding: 2px; }
        .val-content { flex-grow: 1; font-size: 8px; padding: 2px; }
        .last-box { border-right: none; position: relative; }
        .stamp-placeholder { position: absolute; right: 5px; top: 5px; width: 60px; height: 60px; border: 1px dashed #ccc; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #ccc; font-size: 7px; text-align: center; transform: rotate(-15deg); }
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <div class='logo-box'>
                <div class='logo'>SEEG</div>
                <div class='title'>Relevé Individuel des Temps et Activités</div>
            </div>
            <div class='week-box'>SEMAINE N° {{WeekNo}}</div>
            <div class='visa-agent'>Visa agent</div>
        </div>

        <div class='info-agent'>
            <span>NOMS ET PRENOMS :</span> <span class='info-field'>{{FullName}}</span>
            <span>Matricule :</span> <span class='info-field' style='flex-grow:0; width:80px;'>{{Matricule}}</span>
            <span>Service :</span> <span class='info-field' style='flex-grow:0; width:150px;'>{{Service}}</span>
        </div>

        <table class='main-table'>
            <thead>
                <tr class='bg-gray'>
                    <th>Jours</th>
                    <th colspan='2'>Lundi</th>
                    <th colspan='2'>Mardi</th>
                    <th colspan='2'>Mercredi</th>
                    <th colspan='2'>Jeudi</th>
                    <th colspan='2'>Vendredi</th>
                    <th colspan='2'>Samedi</th>
                    <th colspan='2'>Dimanche</th>
                </tr>
                <tr style='font-size: 8px;'>
                    <th>Horaires</th>
                    <th>val</th><th>Tot</th><th>val</th><th>Tot</th><th>val</th><th>Tot</th><th>val</th><th>Tot</th><th>val</th><th>Tot</th><th>val</th><th>Tot</th><th>val</th><th>Tot</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td class='row-label'>Normal</td>
                    <td>{{L1_N}}</td><td class='col-tot'>{{L1_T}}</td>
                    <td>{{L2_N}}</td><td class='col-tot'>{{L2_T}}</td>
                    <td>{{L3_N}}</td><td class='col-tot'>{{L3_T}}</td>
                    <td>{{L4_N}}</td><td class='col-tot'>{{L4_T}}</td>
                    <td>{{L5_N}}</td><td class='col-tot'>{{L5_T}}</td>
                    <td>{{L6_N}}</td><td class='col-tot'>{{L6_T}}</td>
                    <td>{{L7_N}}</td><td class='col-tot'>{{L7_T}}</td>
                </tr>
                <tr>
                    <td class='row-label'>Except° 1</td>
                    <td>{{L1_E1}}</td><td class='col-tot'>{{L1_T1}}</td>
                    <td>{{L2_E1}}</td><td class='col-tot'>{{L2_T1}}</td>
                    <td>{{L3_E1}}</td><td class='col-tot'>{{L3_T1}}</td>
                    <td>{{L4_E1}}</td><td class='col-tot'>{{L4_T1}}</td>
                    <td>{{L5_E1}}</td><td class='col-tot'>{{L5_T1}}</td>
                    <td>{{L6_E1}}</td><td class='col-tot'>{{L6_T1}}</td>
                    <td>{{L7_E1}}</td><td class='col-tot'>{{L7_T1}}</td>
                </tr>
                <tr><td class='row-label'>Except° 2</td><td></td><td class='col-tot'></td><td></td><td class='col-tot'></td><td></td><td class='col-tot'></td><td></td><td class='col-tot'></td><td></td><td class='col-tot'></td><td></td><td class='col-tot'></td><td></td><td class='col-tot'></td></tr>
                <tr><td class='row-label'>Except° 3</td><td></td><td class='col-tot'></td><td></td><td class='col-tot'></td><td></td><td class='col-tot'></td><td></td><td class='col-tot'></td><td></td><td class='col-tot'></td><td></td><td class='col-tot'></td><td></td><td class='col-tot'></td></tr>
                <tr class='bg-gray'>
                    <td class='row-label'>Total</td>
                    <td colspan='2'>{{T1}}</td><td colspan='2'>{{T2}}</td><td colspan='2'>{{T3}}</td><td colspan='2'>{{T4}}</td><td colspan='2'>{{T5}}</td><td colspan='2'>{{T6}}</td><td colspan='2'>{{T7}}</td>
                </tr>
            </tbody>
        </table>

        <div class='comments-box'>
            <div class='comments-label'>Commentaires éventuels</div>
            <div class='comments-content'>{{Comments}}</div>
        </div>

        <div class='hr-section'>
            <div class='hr-title'>PARTIE RESERVEE A LA DIRECTION DES RESSOURCES HUMAINES</div>
            <table class='hr-table'>
                <tr>
                    <td class='row-label' style='width:150px;'>Dont heure(s) sup de jour</td>
                    <td>{{H1}}</td><td>{{H2}}</td><td>{{H3}}</td><td>{{H4}}</td><td>{{H5}}</td><td>{{H6}}</td><td>{{H7}}</td>
                </tr>
                <tr>
                    <td class='row-label'>heure(s) sup de nuit</td>
                    <td></td><td></td><td></td><td></td><td></td><td></td><td></td>
                </tr>
                <tr>
                    <td class='row-label'>Panier</td>
                    <td></td><td></td><td></td><td></td><td></td><td></td><td></td>
                </tr>
            </table>
        </div>

        <div class='validation-footer'>
            <div class='val-box'><div class='val-header'>Nom et Visa N+1</div><div class='val-content'>{{Visa1}}</div></div>
            <div class='val-box'><div class='val-header'>Nom et Visa N+2</div><div class='val-content'></div></div>
            <div class='val-box'><div class='val-header'>Nom et Visa N+3</div><div class='val-content'></div></div>
            <div class='val-box last-box'>
                <div class='val-header'>Nom et Visa Chef d'Unité</div>
                <div class='val-content'>{{VisaChef}}</div>
                <div class='stamp-placeholder'>S E E G<br/>RESSOURCES HUMAINES</div>
            </div>
        </div>
    </div>
</body>
</html>";

    public async Task<byte[]> GeneratePdfAsync(IEnumerable<dynamic> items, string fullName, string matricule)
    {
        var html = _template
            .Replace("{{FullName}}", fullName)
            .Replace("{{Matricule}}", matricule)
            .Replace("{{Service}}", "RH-DRES")
            .Replace("{{WeekNo}}", "41")
            .Replace("{{Comments}}", "Saisies des quinzaines et des R.I.A des agents de la DRES. Etablissement des demandes et contrats temporaires.")
            .Replace("{{Visa1}}", "MBOUROU J.")
            .Replace("{{VisaChef}}", "NZOGHE KEVIN");

        // Simulation de remplissage des jours pour le test
        foreach(int i in Enumerable.Range(1, 7)) {
            html = html.Replace($"{{{{L{i}_N}}}}", "07h30-15h30").Replace($"{{{{L{i}_T}}}}", "08");
            html = html.Replace($"{{{{L{i}_E1}}}}", "15h30-18h30").Replace($"{{{{L{i}_T1}}}}", "03");
            html = html.Replace($"{{{{T{i}}}}}", "11");
            html = html.Replace($"{{{{H{i}}}}}", "03");
        }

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
