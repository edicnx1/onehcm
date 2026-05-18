using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;
using Dapper;
using Npgsql;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace Seeg.Api.Features.Notifications;

public class NotificationService : INotificationService
{
    private readonly NpgsqlDataSource _dataSource;
    private readonly IConfiguration _configuration;
    private readonly ILogger<NotificationService> _logger;

    /// <summary>
    /// GLOBAL TOGGLE FOR EMAIL SENDING. 
    /// Set to 'false' to simulate email sending (logs only, no SMTP connection).
    /// </summary>
    public static bool IsEmailEnabled = false; // <--- CHANGE THIS TO 'false' TO DISABLE EMAILS GLOBALLY

    public NotificationService(
        NpgsqlDataSource dataSource, 
        IConfiguration configuration, 
        ILogger<NotificationService> logger)
    {
        _dataSource = dataSource;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task SendEmailAsync(string to, string subject, string body, IEnumerable<AttachmentRequest>? attachments = null)
    {
        // Simulation si désactivé via le code
        if (!IsEmailEnabled)
        {
            _logger.LogInformation("SMTP: SIMULATION (CODE) - Email to {To} with subject '{Subject}' was NOT sent (IsEmailEnabled=false).", to, subject);
            return;
        }

        var host = _configuration["SMTP_HOST"] ?? _configuration["Smtp:Host"];
        var portStr = _configuration["SMTP_PORT"] ?? _configuration["Smtp:Port"];
        var user = _configuration["SMTP_USERNAME"] ?? _configuration["Smtp:Username"];
        var pass = _configuration["SMTP_PASSWORD"] ?? _configuration["Smtp:Password"];
        
        var senderEmail = user; 

        if (string.IsNullOrEmpty(host) || string.IsNullOrEmpty(user) || string.IsNullOrEmpty(pass))
        {
            _logger.LogWarning("SMTP Configuration is incomplete. Email to {To} cancelled.", to);
            return;
        }

        int configPort = int.TryParse(portStr, out var p) ? p : 587;

        // Liste des tentatives ordonnées : On essaie le port configuré, puis les ports standards en fallback.
        var attempts = new List<(int Port, SecureSocketOptions Options)> 
        { 
            (configPort, configPort == 465 ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.Auto) 
        };

        // Ajouter des fallbacks si ce n'est pas déjà le port configuré
        if (configPort != 465) attempts.Add((465, SecureSocketOptions.SslOnConnect));
        if (configPort != 587) attempts.Add((587, SecureSocketOptions.Auto));

        var message = new MimeMessage();
        message.From.Add(new MailboxAddress("SEEG | ONE HCM•PAIE", senderEmail ?? "no-reply@seeg-gabon.com"));
        message.To.Add(new MailboxAddress("", to ?? ""));
        message.Subject = subject;

        var builder = new BodyBuilder { HtmlBody = GetHtmlTemplate(subject, body) };
        if (attachments != null)
        {
            foreach (var att in attachments)
                builder.Attachments.Add(att.FileName, att.Content, ContentType.Parse(att.ContentType));
        }
        message.Body = builder.ToMessageBody();

        Exception? lastEx = null;
        foreach (var (port, options) in attempts)
        {
            using var client = new SmtpClient();
            try
            {
                client.ServerCertificateValidationCallback = (s, c, h, e) => true;
                client.CheckCertificateRevocation = false;

                // Timeout plus court pour les tentatives individuelles sur Render (30s par port)
                using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(30)); 
                
                _logger.LogInformation("SMTP: Attempting {Host}:{Port} (Mode: {Options})...", host, port, options);
                await client.ConnectAsync(host, port, options, cts.Token);
                
                _logger.LogInformation("SMTP: Connected to {Port}. Authenticating...", port);
                await client.AuthenticateAsync(user, pass, cts.Token);
                
                await client.SendAsync(message, cts.Token);
                await client.DisconnectAsync(true, cts.Token);

                _logger.LogInformation("SMTP: Success via port {Port}!", port);
                return; // Succès !
            }
            catch (Exception ex)
            {
                lastEx = ex;
                _logger.LogWarning("SMTP: Failed via {Port} ({Msg}). Trying next fallback if available...", port, ex.Message);
            }
        }

        _logger.LogError(lastEx, "SMTP FATAL: All ports failed for {Host}.", host);
        throw new Exception($"Échec SMTP final après plusieurs tentatives sur {host}. Dernier port testé ({attempts.Last().Port}) : {lastEx?.Message}");
    }

    public async Task<IEnumerable<AppNotification>> GetUserNotificationsAsync(string userId, bool unreadOnly = false)
    {
        const string sql = "SELECT * FROM core.app_notifications WHERE user_id = @userId AND (@unreadOnly = FALSE OR is_read = FALSE) ORDER BY created_at DESC LIMIT 50";
        await using var conn = await _dataSource.OpenConnectionAsync();
        return await conn.QueryAsync<AppNotification>(sql, new { userId, unreadOnly });
    }

    public async Task CreateSystemNotificationAsync(string userId, string title, string message, NotificationType type = NotificationType.Info, string? linkUrl = null)
    {
        const string sql = "INSERT INTO core.app_notifications (user_id, title, message, type, link_url) VALUES (@userId, @title, @message, @type::text, @linkUrl)";
        await using var conn = await _dataSource.OpenConnectionAsync();
        await conn.ExecuteAsync(sql, new { userId, title, message, type = type.ToString(), linkUrl });
    }

    public async Task NotifyUserAsync(string userId, string title, string message, bool sendEmail = false, string? emailAddress = null, IEnumerable<AttachmentRequest>? attachments = null, string? emailSubject = null, string? emailBody = null)
    {
        await CreateSystemNotificationAsync(userId, title, message, NotificationType.Info);
        
        if (sendEmail && !string.IsNullOrEmpty(emailAddress))
        {
            try
            {
                await SendEmailAsync(emailAddress, emailSubject ?? title, emailBody ?? message, attachments);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send notification email to {UserId}", userId);
            }
        }
    }

    public async Task MarkAsReadAsync(long notificationId)
    {
        const string sql = "UPDATE core.app_notifications SET is_read = TRUE, read_at = NOW() WHERE id = @notificationId";
        await using var conn = await _dataSource.OpenConnectionAsync();
        await conn.ExecuteAsync(sql, new { notificationId });
    }

    public async Task MarkAllAsReadAsync(string userId)
    {
        const string sql = "UPDATE core.app_notifications SET is_read = TRUE, read_at = NOW() WHERE user_id = @userId AND is_read = FALSE";
        await using var conn = await _dataSource.OpenConnectionAsync();
        await conn.ExecuteAsync(sql, new { userId });
    }

    private string GetHtmlTemplate(string title, string content)
    {
        return $@"
<!DOCTYPE html>
<html>
<head>
    <meta charset='utf-8'>
    <style>
        body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f7f9; }}
        .wrapper {{ width: 100%; padding: 20px 0; }}
        .container {{ max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.05); }}
        .header {{ background-color: #004a99; padding: 30px; text-align: center; border-bottom: 4px solid #ffcc00; }}
        .header h1 {{ color: #ffffff; margin: 0; font-size: 24px; text-transform: uppercase; letter-spacing: 1px; }}
        .content {{ padding: 40px 30px; }}
        .content h2 {{ color: #004a99; margin-top: 0; }}
        .footer {{ background-color: #f8f9fa; padding: 20px; text-align: center; font-size: 12px; color: #6c757d; border-top: 1px solid #dee2e6; }}
        .button {{ display: inline-block; padding: 12px 25px; background-color: #004a99; color: #ffffff !important; text-decoration: none; border-radius: 4px; font-weight: bold; margin-top: 20px; }}
        .signature {{ margin-top: 30px; padding-top: 20px; border-top: 1px dashed #dee2e6; font-style: italic; }}
    </style>
</head>
<body>
    <div class='wrapper'>
        <div class='container'>
            <div class='header'>
                <h1>SEEG</h1>
                <div style='color: #ffcc00; font-size: 12px; font-weight: bold;'>ONE HCM | PAIE</div>
            </div>
            <div class='content'>
                <h2>{title}</h2>
                <div>{content.Replace("\n", "<br/>")}</div>
                
                <div class='signature'>
                    Cordialement,<br/>
                </div>
            </div>
            <div class='footer'>
                © {DateTime.Now.Year} Société d'Énergie et d'Eau du Gabon. Tous droits réservés.<br/>
                Ceci est un message automatique, merci de ne pas y répondre.
            </div>
        </div>
    </div>
</body>
</html>";
    }
}
