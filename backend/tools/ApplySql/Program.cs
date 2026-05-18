using Npgsql;

var sqlPath = args.Length > 0
    ? args[0]
    : Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "sql", "20_cat_conv_alignment.sql"));

var connStr = args.Length > 1
    ? args[1]
    : Environment.GetEnvironmentVariable("PG_RW")
      ?? throw new InvalidOperationException("Usage: ApplySql <sql-file> <connection-string> or set PG_RW");

if (!File.Exists(sqlPath))
    throw new FileNotFoundException(sqlPath);

var sql = await File.ReadAllTextAsync(sqlPath);
await using var conn = new NpgsqlConnection(connStr);
await conn.OpenAsync();
await using var cmd = new NpgsqlCommand(sql, conn) { CommandTimeout = 120 };

if (sql.TrimStart().StartsWith("SELECT", StringComparison.OrdinalIgnoreCase))
{
    await using var reader = await cmd.ExecuteReaderAsync();
    var cols = Enumerable.Range(0, reader.FieldCount).Select(reader.GetName).ToArray();
    Console.WriteLine(string.Join(" | ", cols));
    while (await reader.ReadAsync())
    {
        var vals = Enumerable.Range(0, reader.FieldCount)
            .Select(i => reader.IsDBNull(i) ? "" : reader.GetValue(i)?.ToString());
        Console.WriteLine(string.Join(" | ", vals));
    }
}
else
{
    await cmd.ExecuteNonQueryAsync();
    Console.WriteLine($"OK: {Path.GetFileName(sqlPath)}");
}
