using Dapper;
using Npgsql;
using Seeg.Api.Storage;
using System.Text;

namespace Seeg.Api.Services;

public class ExternalFileProcessor
{
    private readonly NpgsqlDataSource _db;
    private readonly MinioStorage _minio;

    public ExternalFileProcessor(NpgsqlDataSource db, MinioStorage minio)
    {
        _db = db;
        _minio = minio;
    }

    public async Task ProcessFileAsync(long fileId, string actorId)
    {
        await using var conn = await _db.OpenConnectionAsync();
        
        // 1. Get file metadata
        var file = await conn.QueryFirstOrDefaultAsync(@"
            SELECT id, filename, file_type, bucket, object_key 
            FROM core.external_file WHERE id = @fileId", new { fileId });
        
        if (file == null) return;

        // 2. Download from MinIO
        var ms = new MemoryStream();
        await _minio.GetAsync((string)file.bucket, (string)file.object_key, s => s.CopyTo(ms));
        ms.Position = 0;
        
        using var reader = new StreamReader(ms, Encoding.UTF8);
        string? line;
        
        // 3. Get current open period
        var periodId = await conn.ExecuteScalarAsync<long>(
            "SELECT id FROM pay.period WHERE status = 'open' ORDER BY pay_date DESC LIMIT 1");
        
        if (periodId == 0) throw new Exception("Aucune période de paie ouverte trouvée.");

        string rubriqueCode = (string)file.file_type == "SINGA_EAU_ELEC" ? "RET_EAU_ELEC" : "RET_ASSUR_AUTO";

        // 4. Parse and Insert
        int count = 0;
        while ((line = await reader.ReadLineAsync()) != null)
        {
            if (string.IsNullOrWhiteSpace(line)) continue;
            
            var parts = line.Split(';');
            if (parts.Length < 2) continue;

            string matricule = parts[0].Trim();
            if (!decimal.TryParse(parts[1].Trim(), out decimal amount)) continue;

            // Find employee ID by matricule
            var empId = await conn.ExecuteScalarAsync<long?>(
                "SELECT id FROM hr.employee WHERE matricule = @matricule", new { matricule });

            if (empId == null) continue;

            // Insert into period_input (Deduction)
            await conn.ExecuteAsync(@"
                INSERT INTO pay.period_input (period_id, employee_id, rubrique_code, amount, source, created_by)
                VALUES (@periodId, @empId, @rubriqueCode, @amount, 'DSI_IMPORT', @actorId)
                ON CONFLICT (period_id, employee_id, rubrique_code) 
                DO UPDATE SET amount = EXCLUDED.amount, updated_at = NOW()",
                new { periodId, empId, rubriqueCode, amount, actorId });
            
            count++;
        }

        // 5. Handle "Gains" for those NOT in the file but having the subscription
        // This requires knowing who has the subscription. 
        // For now, let's assume it's a specific contract benefit.
        // TODO: Implement gain logic based on specific HR metadata if available.
    }
}
