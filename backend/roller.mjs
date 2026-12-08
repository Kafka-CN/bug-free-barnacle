// This module is copied beside src/ in the build and publish directories.
import { randomInt } from "node:crypto";
import { openBoosterPack, levelFor, SANGUO_PACKS, shopProducts } from "./src/card-packs/open-pack.mjs";

let input = "";
for await (const chunk of process.stdin) input += chunk;
const { choice, game, xp, balance, owned } = JSON.parse(input);
const rare = choice === "free_hero";
const product = rare ? { packId:"sg_all", price:0, rareOnly:true, famousOnly:true }
  : shopProducts.find(p => p.id === choice && p.price > 0);
const packId = product?.packId ?? choice;
const before = levelFor(Math.floor(xp / 10));
function reject(message) { process.stdout.write(JSON.stringify({error:message})); process.exit(0); }
if (!SANGUO_PACKS.some(p => p.id === packId)) reject("卡包不存在");
if (rare && game.rareClaimCount >= Math.floor(before / 10)) reject("未达到领取等级");
if (product && balance < product.price) reject("金币不足");
if (!product && game.stock[packId] < 1) reject("卡包不足");
const first = !product && game.draws === 0;
const keys = new Set(owned);
const booster = openBoosterPack(packId, {
  ...product, level:before, isFirstDraw:first, ownedKeys:keys, recentWishes:game.recentWishes,
  random:() => randomInt(0x100000000) / 0x100000000,
  pityR:!product && !game.gotR ? game.pityR : 0, pitySR:!product && !game.gotSR ? game.pitySR : 0,
  minDrama:!product && !first && (game.draws+1)%3 === 0 ? 4 : 0
});
if (rare) game.rareClaimCount++;
if (!product) game.stock[packId]--;
game.draws++;
let coins = 0, addedXp = 0;
for (const card of booster.cards) {
  coins += [1,3,8,18,36][card.tier] + Number(!keys.has(card.sliceKey));
  addedXp += [4,8,16,35,80][card.tier];
  keys.add(card.sliceKey);
  if (card.wishId > 0) game.recentWishes.push(card.wishId);
}
game.recentWishes = game.recentWishes.slice(-99);
if (!product && !first) {
  if (booster.peakTier >= 1) {game.gotR=true; game.pityR=0;}
  else if (!game.gotR && game.draws>=2) game.pityR=Math.min(.65,game.pityR+.2);
  if (booster.peakTier >= 2) {game.gotSR=true; game.pitySR=0;}
  else if (!game.gotSR && game.draws>=3) game.pitySR=Math.min(.3,game.pitySR+.05);
}
const after=levelFor(Math.floor((xp+addedXp)/10));
for (let level=before+1;level<=after;level++) game.stock[["sg_shu","sg_wei","sg_wu","sg_all"][(level-2)%4]]+=5;
process.stdout.write(JSON.stringify({game, addedXp, coins, cost:product?.price??0, booster}));
