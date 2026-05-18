using Dapper;
using Npgsql;

namespace Seeg.Api.Features.Audit;

public interface IAuditService
{
    Task LogAsync(AuditLog log);
    Task<(IEnumerable<AuditLog> Data, int Total)> GetLogsAsync(AuditLogFilter filter);
}

public class AuditService(NpgsqlDataSource dataSource) : IAuditService
{
    public async Task LogAsync(AuditLog log)
    {
        if (log.Id == Guid.Empty) log.Id = Guid.NewGuid();

        const string sql = @"
            INSERT INTO audit.app_audit_logs 
            (id, timestamp, user_id, action, entity_name, entity_id, old_values, new_values, ip_address, user_agent, request_id)
            VALUES 
            (@Id, @Timestamp, @UserId, @Action, @EntityName, @EntityId, to_jsonb(@OldValues), to_jsonb(@NewValues), @IpAddress, @UserAgent, @RequestId)";

        await using var conn = await dataSource.OpenConnectionAsync();
        await conn.ExecuteAsync(sql, log);
    }

    public async Task<(IEnumerable<AuditLog> Data, int Total)> GetLogsAsync(AuditLogFilter filter)
    {
        var sql = new System.Text.StringBuilder(@"
            SELECT *, count(*) OVER() as total_count
            FROM audit.app_audit_logs
            WHERE 1=1");

        var parameters = new DynamicParameters();

        if (filter.From.HasValue)
        {
            sql.Append(" AND timestamp >= @From");
            parameters.Add("From", filter.From.Value);
        }

        if (filter.To.HasValue)
        {
            sql.Append(" AND timestamp <= @To");
            parameters.Add("To", filter.To.Value);
        }

        if (!string.IsNullOrEmpty(filter.UserId))
        {
            sql.Append(" AND user_id = @UserId");
            parameters.Add("UserId", filter.UserId);
        }

        if (!string.IsNullOrEmpty(filter.Action))
        {
            sql.Append(" AND action = @Action");
            parameters.Add("Action", filter.Action);
        }

        if (!string.IsNullOrEmpty(filter.EntityName))
        {
            sql.Append(" AND entity_name = @EntityName");
            parameters.Add("EntityName", filter.EntityName);
        }

        if (!string.IsNullOrEmpty(filter.EntityId))
        {
            sql.Append(" AND entity_id = @EntityId");
            parameters.Add("EntityId", filter.EntityId);
        }

        sql.Append(" ORDER BY timestamp DESC LIMIT @Limit OFFSET @Offset");
        parameters.Add("Limit", filter.PageSize);
        parameters.Add("Offset", (filter.Page - 1) * filter.PageSize);

        await using var conn = await dataSource.OpenConnectionAsync();
        var result = (await conn.QueryAsync<dynamic>(sql.ToString(), parameters)).ToList();

        var logs = result.Select(r => {
            var dict = (IDictionary<string, object>)r;
            return new AuditLog
            {
                Id = dict.TryGetValue("id", out var id) && id != null ? (Guid)id : Guid.Empty,
                Timestamp = dict.TryGetValue("timestamp", out var ts) && ts != null 
                    ? (ts is DateTime dt ? new DateTimeOffset(dt) : (DateTimeOffset)ts) 
                    : DateTimeOffset.MinValue,
                UserId = dict.TryGetValue("user_id", out var uid) ? uid?.ToString() : null,
                Action = dict.TryGetValue("action", out var act) ? act?.ToString() ?? "" : "",
                EntityName = dict.TryGetValue("entity_name", out var ent) ? ent?.ToString() ?? "" : "",
                EntityId = dict.TryGetValue("entity_id", out var eid) ? eid?.ToString() : null,
                OldValues = dict.TryGetValue("old_values", out var ov) ? ov?.ToString() : null,
                NewValues = dict.TryGetValue("new_values", out var nv) ? nv?.ToString() : null,
                IpAddress = dict.TryGetValue("ip_address", out var ip) ? ip?.ToString() : null,
                UserAgent = dict.TryGetValue("user_agent", out var ua) ? ua?.ToString() : null,
                RequestId = dict.TryGetValue("request_id", out var rid) ? rid?.ToString() : null
            };
        }).ToList();

        int total = 0;
        if (result.Count > 0)
        {
            var firstRow = (IDictionary<string, object>)result[0];
            if (firstRow.TryGetValue("total_count", out var tc) && tc != null)
            {
                total = Convert.ToInt32(tc);
            }
        }
        return (logs, total);
    }
}
