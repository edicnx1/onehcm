using Npgsql;
using Dapper;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Seeg.Api.Services;

public sealed class NouvelleStatusProcessor : BackgroundService
{
    private readonly NpgsqlDataSource _db;
    private readonly ILogger<NouvelleStatusProcessor> _logger;

    public NouvelleStatusProcessor(NpgsqlDataSource db, ILogger<NouvelleStatusProcessor> logger)
    {
        _db = db;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("NouvelleStatusProcessor background service is starting.");
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await using var conn = await _db.OpenConnectionAsync(stoppingToken);
                
                int overtimeCount = await conn.ExecuteAsync(@"
                    UPDATE time_.overtime
                    SET status = 'En attente'
                    WHERE status = 'Nouvelle' AND created_at < NOW() - INTERVAL '1 minute'");

                int absenceCount = await conn.ExecuteAsync(@"
                    UPDATE time_.absence
                    SET status = 'En attente'
                    WHERE status = 'Nouvelle' AND created_at < NOW() - INTERVAL '1 minute'");

                if (overtimeCount > 0 || absenceCount > 0)
                {
                    _logger.LogInformation("NouvelleStatusProcessor: transitioned {OvertimeCount} overtime and {AbsenceCount} absence records from 'Nouvelle' to 'En attente'.", 
                        overtimeCount, absenceCount);
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogError(ex, "Error occurred in NouvelleStatusProcessor execution loop.");
            }

            await Task.Delay(TimeSpan.FromSeconds(15), stoppingToken);
        }
    }
}
