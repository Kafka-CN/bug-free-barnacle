using System.Text.Json.Nodes;

static class Market
{
    public static void Map(RouteGroupBuilder api)
    {
        api.MapGet("/listings",(Database db,CancellationToken ct)=>db.Run(s=>s.Json("""
            SELECT coalesce(json_agg(x),'[]')::text FROM
            (SELECT l.id,l.card,l.price,l.seller,c.slice_key,c.rarity,c.wish_id,c.pack_id FROM listings l JOIN cards c ON c.id=l.card
            WHERE l.state='open' ORDER BY l.created DESC,l.id LIMIT 100) x
            """),ct));
        api.MapPost("/listings",(ListInput input,HttpContext c,Database db,CancellationToken ct)=>{
            var player=(Guid)c.Items["player"]!;
            return db.Run(s=>s.Once(player,input.RequestId,$"list:{input.CardId}:{input.Price}",async ()=>{
                if(input.Price<1) throw new ApiError(400,"价格必须为正整数");
                var id=Guid.NewGuid();
                var count=await s.Exec("""
                    INSERT INTO listings(id,card,seller,price,state)
                    SELECT @p0,id,owner,@p1,'open' FROM cards WHERE id=@p2 AND owner=@p3
                    ON CONFLICT DO NOTHING
                    """,id,input.Price,input.CardId,player);
                if(count==0) throw new ApiError(409,"无法挂牌：请检查卡牌归属及挂单状态");
                return new JsonObject{["listingId"]=id};
            }),ct);
        });
        api.MapPost("/listings/{id:guid}/cancel",(Guid id,ActionInput input,HttpContext c,Database db,CancellationToken ct)=>{
            var player=(Guid)c.Items["player"]!;
            return db.Run(s=>s.Once(player,input.RequestId,"cancel:"+id,async ()=>{
                if(await s.Exec("UPDATE listings SET state='cancelled',closed=now() WHERE id=@p0 AND seller=@p1 AND state='open'",id,player)==0)
                    throw new ApiError(409,"挂单无法撤销");
                return new JsonObject{["listingId"]=id,["state"]="cancelled"};
            }),ct);
        });
        api.MapPost("/listings/{id:guid}/buy",(Guid id,ActionInput input,HttpContext c,Database db,CancellationToken ct)=>{
            var buyer=(Guid)c.Items["player"]!;
            return db.Run(async s=>{
                var seller=(Guid?)await s.Value("SELECT seller FROM listings WHERE id=@p0",id)??throw new ApiError(404,"挂单不存在");
                if(seller==buyer) throw new ApiError(409,"不能购买自己的挂单");
                return await s.Once(buyer,input.RequestId,"buy:"+id,async ()=>{
                    var listing=await s.Json("SELECT to_jsonb(l)::text FROM listings l WHERE id=@p0 FOR UPDATE",id);
                    if((string?)listing["state"]!="open") throw new ApiError(409,"挂单已关闭");
                    var price=(int)listing["price"]!;
                    var card=Guid.Parse((string)listing["card"]!);
                    if(await s.Exec("UPDATE players SET balance=balance-@p0 WHERE id=@p1 AND balance>=@p0",price,buyer)==0)
                        throw new ApiError(409,"金币不足");
                    if(await s.Exec("UPDATE cards SET owner=@p0 WHERE id=@p1 AND owner=@p2",buyer,card,seller)!=1)
                        throw new ApiError(409,"卡牌归属已变更");
                    await s.Exec("UPDATE players SET balance=balance+@p0 WHERE id=@p1",price,seller);
                    await s.Exec("UPDATE listings SET state='sold',buyer=@p0,closed=now() WHERE id=@p1",buyer,id);
                    return new JsonObject{["listingId"]=id,["cardId"]=card,["price"]=price,["state"]="sold"};
                },seller);
            },ct);
        });
    }
}
