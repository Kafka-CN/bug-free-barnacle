using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Npgsql;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using System.Threading.RateLimiting;

var builder=WebApplication.CreateBuilder(args);
var pool=NpgsqlDataSource.Create(builder.Configuration.GetConnectionString("Game")
    ?? throw new InvalidOperationException("Set ConnectionStrings__Game before startup."));
builder.Services.AddSingleton(new Database(pool));
builder.WebHost.ConfigureKestrel(options=>options.Limits.MaxRequestBodySize=65536);
builder.Services.AddRateLimiter(options=>{
    options.RejectionStatusCode=429;
    options.AddPolicy("auth",ctx=>RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "local",_=>new FixedWindowRateLimiterOptions {
            PermitLimit=25,Window=TimeSpan.FromMinutes(1),QueueLimit=0 }));
});
var app=builder.Build();
app.Lifetime.ApplicationStopped.Register(pool.Dispose);
app.Use(async (ctx,next)=>{
    ctx.Response.Headers.CacheControl="no-store";
    if (!ctx.Request.IsHttps && !(ctx.Connection.RemoteIpAddress is { } ip && System.Net.IPAddress.IsLoopback(ip)))
    {
        ctx.Response.StatusCode=400;
        await ctx.Response.WriteAsJsonAsync(new { error="请通过 HTTPS 访问游戏服务" });
        return;
    }
    try { await next(); }
    catch(ApiError e){ctx.Response.StatusCode=e.Status; await ctx.Response.WriteAsJsonAsync(new {error=e.Message});}
});
app.UseRateLimiter();
var api=app.MapGroup("/api");
var hasher=new PasswordHasher<string>();
var dummyHash=hasher.HashPassword("",Convert.ToHexString(RandomNumberGenerator.GetBytes(32)));
string Digest(string token)=>Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
async Task<object> StartSession(Store db,Guid player)
{
    var token=Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
    await db.Exec("DELETE FROM sessions WHERE player=@p0 AND expires<=now()",player);
    await db.Exec("INSERT INTO sessions VALUES (@p0,@p1,now()+interval '14 days')",Digest(token),player);
    return new {token,player};
}
api.MapPost("/accounts",(Credentials input,Database db,CancellationToken ct)=>db.Run(async s=>{
    var name=input.Name?.Trim().ToLowerInvariant()??"";
    if (!Regex.IsMatch(name,@"\A[\p{L}\p{Nd}_-]{3,32}\z") || input.Password?.Length is not (>=10 and <=128))
        throw new ApiError(400,"用户名需 3–32 个字符，密码需 10–128 个字符");
    var id=Guid.NewGuid();
    var count=await s.Exec("INSERT INTO players(id,name,password_hash) VALUES(@p0,@p1,@p2) ON CONFLICT(name) DO NOTHING",id,name,hasher.HashPassword(name,input.Password));
    if(count==0) throw new ApiError(409,"用户名已使用");
    return await StartSession(s,id);
},ct)).RequireRateLimiting("auth");
api.MapPost("/sessions",(Credentials input,Database db,CancellationToken ct)=>db.Run(async s=>{
    if(input.Password?.Length is not (>=1 and <=128)) throw new ApiError(401,"登录失败");
    var name=input.Name?.Trim().ToLowerInvariant()??"";
    var data=await s.Value("SELECT json_build_object('id',id,'hash',password_hash)::text FROM players WHERE name=@p0",name);
    var player=data is string json ? JsonNode.Parse(json) : null;
    var valid=hasher.VerifyHashedPassword(name,(string?)player?["hash"]??dummyHash,input.Password);
    if(player==null || valid==PasswordVerificationResult.Failed) throw new ApiError(401,"登录失败");
    return await StartSession(s,Guid.Parse((string)player["id"]!));
},ct)).RequireRateLimiting("auth");

var game=api.MapGroup("").AddEndpointFilter(async(context,next)=>{
    var ctx=context.HttpContext;
    var header=ctx.Request.Headers.Authorization.ToString();
    if (!header.StartsWith("Bearer ",StringComparison.OrdinalIgnoreCase)||header.Length!=71) throw new ApiError(401,"需要登录");
    var digest=Digest(header[7..]);
    var db=ctx.RequestServices.GetRequiredService<Database>();
    ctx.Items["player"]=await db.Run(s=>s.Value("SELECT player FROM sessions WHERE digest=@p0 AND expires>now()",digest),ctx.RequestAborted)
        ?? throw new ApiError(401,"会话已失效");
    ctx.Items["digest"]=digest;
    return await next(context);
});
Guid Player(HttpContext c)=>(Guid)c.Items["player"]!;
game.MapDelete("/session",(HttpContext c,Database db,CancellationToken ct)=>db.Run(s=>s.Exec("DELETE FROM sessions WHERE digest=@p0",c.Items["digest"]!),ct));
game.MapGet("/me",(HttpContext c,Database db,CancellationToken ct)=>db.Run(s=>s.Json("""
 SELECT jsonb_build_object('id',id,'name',name,'balance',balance,'xpTenths',xp,'game',game,
 'save',save,'saveVersion',save_version,'cards',coalesce((SELECT jsonb_agg(to_jsonb(c) - 'owner' ORDER BY c.id)
 FROM cards c WHERE owner=p.id),'[]'))::text FROM players p WHERE id=@p0
 """,Player(c)),ct));
game.MapPut("/save",(SaveInput input,HttpContext c,Database db,CancellationToken ct)=>db.Run(async s=>{
    if(input.Data is not JsonObject || input.Data.ToJsonString().Length>32768) throw new ApiError(400,"无效的存档");
    var version=await s.Value("UPDATE players SET save=CAST(@p0 AS jsonb),save_version=save_version+1 WHERE id=@p1 AND save_version=@p2 RETURNING save_version",input.Data.ToJsonString(),Player(c),input.Version);
    if(version==null) throw new ApiError(409,"进度已更新，请重新读取");
    return new {version};
},ct));
game.MapPost("/rewards/basic",(ActionInput input,HttpContext c,Database db,CancellationToken ct)=>db.Run(s=>s.Once(Player(c),input.RequestId,"claim",async ()=>{
    var state=await s.Json("SELECT game::text FROM players WHERE id=@p0",Player(c));
    var now=DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
    if((long)state["basicReadyAt"]!>now) throw new ApiError(409,"领取冷却中");
    state["basicReadyAt"]=now+300000;
    state["stock"]!["sg_all"]=(int)state["stock"]!["sg_all"]!+5;
    await s.Exec("UPDATE players SET game=CAST(@p0 AS jsonb) WHERE id=@p1",state.ToJsonString(),Player(c));
    return state;
}),ct));
game.MapPost("/packs/open",(PackInput input,HttpContext c,Database db,CancellationToken ct)=>db.Run(s=>s.Once(Player(c),input.RequestId,"pack:"+input.Choice,
    ()=>Economy.Open(s,Player(c),input.Choice,ct)),ct));
Market.Map(game);
game.MapGet("/rankings",(Database db,CancellationToken ct)=>db.Run(s=>s.Json("""
 SELECT coalesce(json_agg(r),'[]')::text FROM
 (SELECT name,xp AS "xpTenths",dense_rank() over(order by xp desc) AS rank FROM players WHERE xp>0 ORDER BY xp DESC,name LIMIT 100) r
 """),ct));
app.Run();

record Credentials(string Name,string Password);
record SaveInput(long Version,JsonNode Data);
record ActionInput(Guid RequestId);
record PackInput(Guid RequestId,string Choice);
record ListInput(Guid RequestId,Guid CardId,int Price);
