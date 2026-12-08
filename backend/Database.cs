using Npgsql;
using System.Text.Json;
using System.Text.Json.Nodes;

sealed class ApiError(int status, string message) : Exception(message) { public int Status => status; }

sealed class Database(NpgsqlDataSource pool)
{
    public async Task<T> Run<T>(Func<Store, Task<T>> work, CancellationToken ct)
    {
        await using var conn = await pool.OpenConnectionAsync(ct);
        await using var tx = await conn.BeginTransactionAsync(ct);
        var result = await work(new Store(conn, ct));
        await tx.CommitAsync(ct);
        return result;
    }
}

sealed class Store(NpgsqlConnection conn, CancellationToken ct)
{
    private NpgsqlCommand Command(string sql, object[] args)
    {
        var cmd = new NpgsqlCommand(sql, conn);
        for (int i = 0; i < args.Length; i++) cmd.Parameters.AddWithValue("p" + i, args[i]);
        return cmd;
    }
    public async Task<int> Exec(string sql, params object[] args)
    {
        await using var cmd = Command(sql, args);
        return await cmd.ExecuteNonQueryAsync(ct);
    }
    public async Task<object?> Value(string sql, params object[] args)
    {
        await using var cmd = Command(sql, args);
        return await cmd.ExecuteScalarAsync(ct);
    }
    public async Task<JsonNode> Json(string sql, params object[] args) =>
        JsonNode.Parse((string?)await Value(sql,args) ?? throw new ApiError(404,"记录不存在"))!;

    public async Task<JsonNode> Once(Guid player, Guid key, string action, Func<Task<JsonNode>> work, Guid? other=null)
    {
        if (key == Guid.Empty) throw new ApiError(400,"需要 requestId");
        // All mutations lock participating players in one order, including both wallets on a sale.
        var players = other.HasValue ? new[]{player,other.Value} : new[]{player};
        await Exec("SELECT id FROM players WHERE id=ANY(@p0) ORDER BY id FOR UPDATE",players);
        var previous = await Value("SELECT jsonb_build_object('action',action,'response',response)::text FROM receipts WHERE player=@p0 AND key=@p1",player,key);
        if (previous is string json)
        {
            var receipt=JsonNode.Parse(json)!;
            if ((string?)receipt["action"] != action) throw new ApiError(409,"请求编号已用于其他操作");
            return receipt["response"]!;
        }
        var result=await work();
        await Exec("INSERT INTO receipts VALUES(@p0,@p1,@p2,CAST(@p3 AS jsonb))",player,key,action,result.ToJsonString());
        return result;
    }
}
