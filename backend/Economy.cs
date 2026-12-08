using System.Diagnostics;
using System.Text.Json.Nodes;

static class Economy
{
    public static async Task<JsonNode> Open(Store db,Guid player,string choice,CancellationToken ct)
    {
        if(string.IsNullOrWhiteSpace(choice) || choice.Length>50) throw new ApiError(400,"无效卡包");
        var state=await db.Json("""
            SELECT jsonb_build_object('balance',balance,'xp',xp,'game',game,'owned',
            (SELECT coalesce(jsonb_agg(DISTINCT slice_key),'[]') FROM cards WHERE owner=p.id))::text
            FROM players p WHERE id=@p0
            """,player);
        state["choice"]=choice;
        var start=new ProcessStartInfo {
            FileName=Environment.GetEnvironmentVariable("NOOBCARDS_NODE")??"node",
            UseShellExecute=false,CreateNoWindow=true,RedirectStandardInput=true,RedirectStandardOutput=true,
            StandardInputEncoding=new System.Text.UTF8Encoding(false),StandardOutputEncoding=System.Text.Encoding.UTF8
        };
        start.ArgumentList.Add(Path.Combine(AppContext.BaseDirectory,"roller.mjs"));
        // The rules worker needs no access to deployment credentials.
        foreach (var key in start.Environment.Keys.ToArray())
            if (!new[]{"PATH","SYSTEMROOT","WINDIR","TEMP","TMP"}.Contains(key,StringComparer.OrdinalIgnoreCase))
                start.Environment.Remove(key);
        using var process=Process.Start(start)??throw new InvalidOperationException("抽卡引擎未启动");
        using var timeout=CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(15));
        JsonNode result;
        try
        {
            var output=process.StandardOutput.ReadToEndAsync(timeout.Token);
            await process.StandardInput.WriteAsync(state.ToJsonString().AsMemory(),timeout.Token);
            process.StandardInput.Close();
            await process.WaitForExitAsync(timeout.Token);
            if(process.ExitCode!=0) throw new InvalidOperationException("抽卡引擎错误");
            result=JsonNode.Parse(await output)!;
        }
        finally { if(!process.HasExited) process.Kill(entireProcessTree:true); }
        if(result["error"] is JsonNode error) throw new ApiError(409,(string)error!);
        var booster=result["booster"]!;
        foreach(var card in booster["cards"]!.AsArray())
        {
            var id=Guid.NewGuid();
            await db.Exec("INSERT INTO cards VALUES (@p0,@p1,@p2,@p3,@p4,@p5)",id,player,
                (string)card!["sliceKey"]!,(int?)card["wishId"]??0,(string)card["packId"]!,(string)card["rarity"]!);
            card["instanceId"]=id;
        }
        await db.Exec("UPDATE players SET balance=balance+@p0,xp=xp+@p1,game=CAST(@p2 AS jsonb) WHERE id=@p3",
            (int)result["coins"]!-(int)result["cost"]!,(int)result["addedXp"]!,result["game"]!.ToJsonString(),player);
        return result;
    }
}
