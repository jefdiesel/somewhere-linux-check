// pages.mjs <app> <out prefix> <width label> [only]: opens every page of an app, pictures each, and lists what sticks out on the right or is cut
import { writeFileSync } from "node:fs";
const { Inspector, App } = await import(process.env.LOGOS_INSPECTOR_FRAMEWORK); const insp = new Inspector(), app = new App(insp), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [name, out, label, only] = process.argv.slice(2);
const A = {
  somewhere_ui: { mark: 'root.askPictures !== undefined && root.homeFeedless === undefined && typeof logos !== "undefined"', pages: ["home", "public", "notifications", "rooms", "messages", "following", "wire", "about"].map((p) => [p, `root.go("${p}", true)`]).concat([["newroom", 'root.open("newroom","")']]), back: 'root.go("home", true)' },
  names_ui: { mark: "root.openSend !== undefined && root.walletRefresh !== undefined", pages: ["activity", "collectibles", "messages", "profile", "posts", "search", "settings"].map((p) => [p, `root.go("${p}")`]).concat(["home", "send", "receive", "stake", "add", "bridge", "names"].map((p) => ["wallet-" + p, `root.openWallet("${p}")`])), back: 'root.openWallet("home")' },
  zombies_ui: { mark: "root.currentWords !== undefined && root.drawProblem !== undefined", pages: ["draw", "collected", "saved", "how"].map((p) => [p, `root.page = "${p}"`]), back: 'root.page = "draw"' },
  logos_pioneers: { mark: "root.switchTab !== undefined && root.coreAnswered !== undefined", pages: ["TAB_PIONEER", "TAB_COLLECTIONS", "TAB_PORTRAITS"].map((p) => [p.slice(4).toLowerCase(), `root.switchTab(ColUi.${p})`]), back: "root.switchTab(ColUi.TAB_PIONEER)" },
  lez_bridge_ui: { mark: "root.rdmReading !== undefined && root.go !== undefined", pages: ["home", "deposit", "claim", "pending", "holdings", "redeem", "exits", "recover", "registry", "proving", "settings"].map((p) => [p, `root.go("${p}")`]), back: 'root.go("home")' },
}[name];
const ev = async (id, x) => (await insp.send("evaluate", { objectId: id, expression: `(function(){ try { return ${x} } catch (e) { return "THREW " + e } })()` })).result;
// Basecamp gives only the front tab its real size.
await insp.send("evaluate", { expression: `backend.loadUiModule("${name}")` }); await sleep(3000);
const seek = async () => { for (const m of (await app.findByProperty("visible", true)).matches || []) if ((await ev(m.id, `typeof root !== "undefined" && ${A.mark} ? "here" : ""`)) === "here") return m.id; return 0; };
let id = 0; for (let i = 0; i < 20 && !id; i++) { id = await seek(); if (!id) await sleep(3000); }
if (!id) { console.log(name, label, "ITS OWN SCREEN WASN'T FOUND"); process.exit(1); }
const audit = `(function(){ var o = [], n = 0, at = root.mapToItem ? root : root.contentItem, W = at.width, seen = {};
 function say(kind, it, p, txt, edge){ var k = kind + txt.slice(0, 40); if (seen[k]) return; seen[k] = 1; o.push(kind + " ends " + Math.round(p.x + it.contentWidth) + " of " + Math.round(edge) + " " + txt.slice(0, 50)) }
 function walk(it, clip, free){ if (!it.visible || it.opacity === 0) return; n++; var p = it.mapToItem(at, 0, 0), w = it.width, h = it.height, isText = it.text !== undefined && it.contentWidth !== undefined && it.paintedWidth !== undefined, txt = isText ? String(it.text) : "";
  if (isText && txt && w > 0 && h > 0 && p.y + h > 0 && p.y < at.height && !free) {
    if (p.x + Math.min(it.contentWidth, w) > clip + 2) say("OUT", it, p, txt, clip);
    if (it.contentWidth > w + 2 && it.elide === 0) say("WIDE", it, p, txt, p.x + w);
    if (it.truncated === true) say("cut", it, p, txt, clip); }
  var c = it.children, side = free || (it.contentX !== undefined && it.contentWidth > w + 2 && it.flickableDirection !== 2), cr = it.clip ? Math.min(clip, p.x + w) : clip; for (var i = 0; i < c.length; i++) walk(c[i], cr, side) }
 walk(at, W, false); return JSON.stringify({ width: Math.round(W), items: n, found: o.slice(0, 14) }) })()`;
let bad = 0;
for (const [p, js] of A.pages) { if (only && !new RegExp(only).test(p)) continue; const r = await ev(id, `(${js}, "ok")`); await sleep(2500); const a = await ev(id, audit), s = await app.screenshot(), i = s.image || s.result?.image; writeFileSync(`${out}-${p}-${label}.png`, Buffer.from(i, "base64")); console.log(name, label, p, r === "ok" ? "" : r, a); if (/OUT|THREW/.test(r + a)) bad++; }
await ev(id, `(${A.back}, 1)`); insp.disconnect(); process.exit(bad ? 2 : 0);
