import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const base = process.env.TEST_API;
if (!base || !["localhost", "127.0.0.1"].includes(new URL(base).hostname)) {
  throw new Error("TEST_API must point to a disposable local game database and API.");
}
async function request(path, { method = "GET", token, body, status = 200 } = {}) {
  const response = await fetch(base + path, {
    method, headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
    body: body && JSON.stringify(body),
  });
  const raw = await response.text();
  if (status !== null) assert.equal(response.status, status, path + ": " + raw.slice(0, 400));
  return { status: response.status, data: raw && JSON.parse(raw) };
}
const post = (path,token,body,status=200) => request(path,{method:"POST",token,body,status});
async function account() {
  const credentials = {name:"test_"+randomUUID().slice(0,12),password:randomUUID()};
  return { credentials, ...(await post("/accounts",null,credentials)).data };
}
const seller=await account(), buyers=[await account(),await account()];
await request("/me",{status:401});
await post("/sessions",null,{...seller.credentials,password:"incorrect-password"},401);
const second=(await post("/sessions",null,seller.credentials)).data.token;
const me=async token=>(await request("/me",{token})).data;
const mutate=(path,token,body,status)=>post(path,token,{requestId:randomUUID(),...body},status);
const save={data:{chapter:2,balance:999999},version:0};
await request("/save",{method:"PUT",token:seller.token,body:save});
await request("/save",{method:"PUT",token:second,body:save,status:409});
assert.equal((await me(second)).save.chapter,2);
assert.equal((await me(second)).balance,200);
const claim={requestId:randomUUID()};
await post("/rewards/basic",seller.token,claim);
await post("/rewards/basic",second,claim);
assert.equal((await me(second)).game.stock.sg_all,15);
await mutate("/rewards/basic",second,{},409);
await mutate("/packs/open",seller.token,{choice:"shop_ur_test"},409);
await mutate("/packs/open",seller.token,{choice:"free_hero"},409);
const opening={requestId:randomUUID(),choice:"sg_all"};
const draws=await Promise.all([post("/packs/open",seller.token,opening),post("/packs/open",second,opening)]);
assert.deepEqual(draws[0].data,draws[1].data);
await post("/packs/open",second,{...opening,choice:"sg_wu"},409);
const initial=await me(second);
assert.equal(initial.cards.length,5);
assert.equal(initial.game.stock.sg_all,14);
assert.equal(initial.game.draws,1);
const cardId=initial.cards[0].id;
const list=async price=>(await mutate("/listings",second,{cardId,price})).data.listingId;
await mutate("/listings",buyers[0].token,{cardId,price:10},409);
const expensive=await list(1000);
await mutate("/listings",second,{cardId,price:20},409);
await mutate("/listings/"+expensive+"/buy",buyers[0].token,{},409);
await mutate("/listings/"+expensive+"/cancel",buyers[0].token,{},409);
await mutate("/listings/"+expensive+"/cancel",second,{});
const listing=await list(30), route="/listings/"+listing+"/buy";
await mutate(route,second,{},409);
const keys=buyers.map(()=>({requestId:randomUUID()}));
const attempts=await Promise.all(buyers.map((b,i)=>post(route,b.token,keys[i],null)));
assert.deepEqual(attempts.map(r=>r.status).sort(),[200,409]);
const winner=attempts.findIndex(r=>r.status===200);
await post(route,buyers[winner].token,keys[winner]);
const finalSeller=await me(second);
assert.equal(finalSeller.cards.length,4);
assert.equal(finalSeller.balance,initial.balance+30);
for (let i=0;i<buyers.length;i++) {
  const state=await me(buyers[i].token);
  assert.equal(state.balance,i===winner?170:200);
  assert.equal(state.cards.some(c=>c.id===cardId),i===winner);
}
assert.ok((await request("/rankings",{token:second})).data.some(r=>r.name===seller.credentials.name && r.xpTenths===initial.xpTenths));
await mutate("/packs/open",second,{choice:"shop_heroes"});
const heroPack=await me(second);
assert.equal(heroPack.cards.length,9);
await request("/session",{method:"DELETE",token:second});
await request("/me",{token:second,status:401});
assert.equal((await me(seller.token)).id,seller.player);
console.log("Passed: accounts, sessions, cross-device saves, version conflicts, rewards, pack rules, idempotency, collection ranking, concurrent sales, balances and ownership.");
