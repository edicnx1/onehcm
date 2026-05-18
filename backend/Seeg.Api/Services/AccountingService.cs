using Dapper;
using Npgsql;
using Seeg.Api.Models;

namespace Seeg.Api.Services;

public class AccountingService
{
    private readonly NpgsqlDataSource _db;

    public AccountingService(NpgsqlDataSource db)
    {
        _db = db;
    }

    public async Task PostPayslipAsync(long payslipId, string actorId)
    {
        await using var conn = await _db.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();

        try
        {
            // 1. Get payslip info
            var ps = await conn.QueryFirstOrDefaultAsync(@"
                SELECT id, period_id, net_a_payer, work_unit_code 
                FROM pay.payslip WHERE id = @payslipId", new { payslipId }, tx);
            
            if (ps == null) return;

            // 2. Get lines
            var lines = (await conn.QueryAsync(@"
                SELECT rubrique_code, amount, section 
                FROM pay.payslip_line WHERE payslip_id = @payslipId", new { payslipId }, tx)).ToList();

            // 3. Clear existing postings for this payslip (to avoid duplicates on re-validation)
            await conn.ExecuteAsync("DELETE FROM pay.gl_posting WHERE payslip_id = @payslipId", new { payslipId }, tx);

            // 4. Generate postings based on sections (Simplified OHADA logic)
            // In a real system, we would join with a mapping table rubrique_code -> gl_account_id
            
            foreach (var line in lines)
            {
                string section = (string)line.section;
                decimal amount = (decimal)line.amount;
                string rubrique = (string)line.rubrique_code;

                long? accountId = await GetAccountIdAsync(conn, rubrique, section, tx);
                if (accountId == null) continue;

                // Simple logic: Gains = Debit, Retenues/Cotisations = Credit
                decimal debit = 0, credit = 0;
                if (section.StartsWith("GAIN")) debit = amount;
                else credit = amount;

                if (debit == 0 && credit == 0) continue;

                await conn.ExecuteAsync(@"
                    INSERT INTO pay.gl_posting (period_id, payslip_id, account_id, debit_amount, credit_amount, work_unit_code, posted_at)
                    VALUES (@periodId, @payslipId, @accountId, @debit, @credit, @workUnit, NOW())",
                    new { 
                        periodId = (long)ps.period_id, 
                        payslipId, 
                        accountId, 
                        debit, 
                        credit, 
                        workUnit = (string?)ps.work_unit_code 
                    }, tx);
            }

            // 5. Post Net to Pay (Credit 422 Personnel)
            long? netAccount = await GetAccountIdByCodeAsync(conn, "422", tx);
            if (netAccount != null)
            {
                await conn.ExecuteAsync(@"
                    INSERT INTO pay.gl_posting (period_id, payslip_id, account_id, debit_amount, credit_amount, work_unit_code, posted_at)
                    VALUES (@periodId, @payslipId, @accountId, 0, @net, @workUnit, NOW())",
                    new { 
                        periodId = (long)ps.period_id, 
                        payslipId, 
                        accountId = netAccount, 
                        net = (decimal)ps.net_a_payer, 
                        workUnit = (string?)ps.work_unit_code 
                    }, tx);
            }

            await tx.CommitAsync();
        }
        catch (Exception)
        {
            await tx.RollbackAsync();
            throw;
        }
    }

    private async Task<long?> GetAccountIdAsync(NpgsqlConnection conn, string rubrique, string section, NpgsqlTransaction tx)
    {
        // Placeholder mapping logic
        string targetCode = section switch {
            "GAIN_IMP" => "6611",
            "GAIN_NIMP" => "6613",
            "RET" => "447", // Simplified: all deductions to tax for now if not specified
            "COT_SAL" => "431",
            "IRPP" => "447",
            "COT_PATR" => "664",
            _ => "6611"
        };

        return await GetAccountIdByCodeAsync(conn, targetCode, tx);
    }

    private async Task<long?> GetAccountIdByCodeAsync(NpgsqlConnection conn, string code, NpgsqlTransaction tx)
    {
        return await conn.QueryFirstOrDefaultAsync<long?>(
            "SELECT id FROM pay.gl_account WHERE code = @code", new { code }, tx);
    }
}
