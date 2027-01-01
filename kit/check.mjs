// check.mjs <wallet|names|pioneers> <tag>: what someone who updates does with NFTs in Names Wallet and Logos Pioneers, with real presses.
//   wallet    "Create my wallet" in Names: new and empty. Its recovery phrase is never pictured or printed, and no written file may hold it.
//   names     Collectibles: the NFT program is listed once; two cut-short links are refused; a whole link opens the sheet, then Cancel
//   pioneers  the page of an NFT, Send, and a wrong account. This wallet holds no NFT, so the app is given one to show; the wallet module must say it isn't there.
// Nothing is sent: "Get it ready" and "Send NFT" are never pressed, and no test LEZ is asked for.
import { writeFileSync, readdirSync, readFileSync } from "node:fs"; import { execFileSync } from "node:child_process";
const { Inspector, App } = await import(process.env.LOGOS_INSPECTOR_FRAMEWORK); const insp = new Inspector(), app = new App(insp), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [what, tag] = process.argv.slice(2), OUT = process.env.SHOTS, RESIZE = process.env.RESIZE || "kit/resize.sh", RUN = process.env.RUN;
// In a window 494 wide Basecamp leaves an app 390; in one 390 wide, 286.
const SIZES = [[1280, 800], [494, 844], [390, 844]], name = what === "pioneers" ? "logos_pioneers" : "names_ui";
const mark = what === "pioneers" ? "root.switchTab !== undefined && root.coreAnswered !== undefined" : "root.openSend !== undefined && root.walletRefresh !== undefined";
const PROGRAM = "DCRRy1brERFcJyHeUXHi84MLrwBB2gxM53kuT9Wxmw6w", COLLECTION = "5rm5BEFRf4jTsJ4XCrfNvMRnWyVw2cEGsxQVdxtrHzCf", LINK = `nft:${PROGRAM}/${COLLECTION}`;
const NFT = { holding: "G37b581qAMLMBBDJTrPVrnbrPR4eYGPZ5c2RsiKX5C2z", definition: COLLECTION, name: "Darts test v3", copy_number: 1, block: 31580 };
let bad = 0, id = 0; const ok = (is, words) => { console.log(`${is ? "ok  " : "BAD "} ${tag} ${what}: ${words}`); if (!is) bad++; return is; };
const ev = async (o, x) => { const r = await insp.send("evaluate", { objectId: o, expression: `(function(){ try { return ${x} } catch (e) { return "THREW " + e } }).call(this)` }); if (r.error) throw new Error(r.error); return r.result; };
const root = (x) => ev(id, x), json = async (x) => JSON.parse(await root(`JSON.stringify(${x})`));
const until = async (f, s) => { for (const t = Date.now(); Date.now() - t < s * 1000; await sleep(1500)) { const v = await f().catch(() => null); if (v) return v; } return null; };
const SEEN = "(function(i){ for (var a = i; a; a = a.parent) if (a.visible === false) return false; return i.width > 0 && !(i.Window && i.Window.window && i.Window.window.visibility === 0) })(this)";
const INTO = "(function(i){ for (var a = i.parent; a; a = a.parent) if (a.contentY !== undefined && a.contentHeight !== undefined && a.height > 0) { var p = i.mapToItem(a.contentItem, 0, 0); a.contentY = Math.max(0, Math.min(p.y - a.height / 2, a.contentHeight - a.height)); return 1 } return 0 })(this)";
const item = async (prop, value) => { for (const m of (await app.findByProperty(prop, value)).matches || []) try { if ((await ev(m.id, SEEN)) === true) return m.id; } catch {} return 0; };
const button = (label) => until(() => item("label", label), 20);
const press = async (label) => { const b = await button(label); if (!b) return ok(false, `no button "${label}"`); if ((await ev(b, "this.live")) !== true) return ok(false, `"${label}" is off`); await ev(b, INTO); await sleep(700); const r = await insp.send("click", { objectId: b }); await sleep(1500); return r.ok === true || ok(false, `"${label}" could not be pressed`); };
// Everything written on the page, once each.
const words = async () => JSON.parse(await root(`(function(){ var o = []; (function w(i){ if (!i || i.visible === false || i.opacity === 0) return; if (typeof i.text === "string" && i.contentWidth !== undefined && i.text !== "" && i.width > 0) o.push(i.text.replace(/<[^>]*>/g, "")); var c = i.children || []; for (var k = 0; k < c.length; k++) w(c[k]) })(root.mapToItem ? root : root.contentItem); return JSON.stringify(o) })()`));
const picture = async (n) => { if (what !== "pioneers" && (await root('root.recoveryPhrase === ""')) !== true) { ok(false, "a recovery phrase is open: no picture"); return; } const s = await app.screenshot(), i = s.image || s.result?.image; writeFileSync(`${OUT}/${tag}-${n}.png`, Buffer.from(i, "base64")); };
// One picture at each size, with the item that matters in view.
const pictures = async (n, at) => { for (const [w, h] of SIZES) { execFileSync("bash", [RESIZE, RUN, String(w), String(h)], { stdio: "ignore" }); await sleep(2500); const t = at ? await at() : 0; if (t) { await ev(t, INTO); await sleep(700); } await picture(`${n}-${w}`); } execFileSync("bash", [RESIZE, RUN, "1280", "800"], { stdio: "ignore" }); await sleep(1500); };
try {
  await insp.send("evaluate", { expression: `backend.loadUiModule("${name}")` });
  id = await until(async () => { for (const m of (await app.findByProperty("visible", true)).matches || []) try { if ((await ev(m.id, `typeof root !== "undefined" && ${mark} ? "here" : ""`)) === "here") return m.id; } catch {} return 0; }, 90);
  if (!id) throw new Error("its own page wasn't found");
  if (what === "wallet") {
    await root('(root.go("collectibles"), 1)'); ok(await until(async () => (await root("root.needsWelcome")) === true, 120), "a new user sees Welcome");
    await until(async () => (await root('root.cliStatus !== null && root.cliPath !== ""')) === true, 180); await press("Create my wallet");
    const phrase = await until(() => root("root.recoveryPhrase"), 200); ok(phrase && !/^THREW/.test(phrase), "a wallet was made" + (phrase ? "" : ": " + await root("root.walletError")));
    await press("I've written it down"); ok((await root('root.recoveryPhrase === ""')) === true, "the recovery phrase is put away");
    ok(await until(async () => (await root("root.hasCliWallet")) === true, 60), "Names shows its account"); await picture("wallet");
    const run = process.env.RUNLOG, files = readdirSync(OUT).map((f) => `${OUT}/${f}`).concat(run ? [run] : []), w = String(phrase || "-").split(" ");
    ok(phrase && !files.some((f) => { const t = readFileSync(f, "latin1"); return t.includes(phrase) || t.includes(w.slice(0, 4).join(" ")); }), "the phrase is in no written file");
  }
  if (what === "names") {
    const old = tag === "old"; await root('(root.go("collectibles"), 1)'); ok((await root("root.hasCliWallet")) === true || await until(async () => (await root("root.hasCliWallet")) === true, 120), "the wallet is there");
    ok(await until(async () => (await root("root.nftRead !== null || root.nftPrograms.length > 0")) === true, old ? 20 : 180) || old, "the NFT programs were read"); await sleep(4000);
    const n = (await json("root.nftPrograms")).filter((p) => JSON.stringify(p).includes(PROGRAM)).length, t = await words(), shown = t.filter((x) => x.includes("DCRRy1")).length;
    if (old) { console.log(`     before the update: programs ${n}, "Receive an NFT" on the page: ${t.includes("Receive an NFT")}`); await picture("names-collectibles-1280"); }
    else {
      ok(n === 1 && shown === 1, `the NFT program is listed ${n} time(s), shown ${shown} time(s): ${t.find((x) => x.includes("DCRRy1"))}`);
      await pictures("names-collectibles-programs", () => item("text", "NFT programs on this network"));
      const field = await until(() => item("hint", "nft:<program>/<collection>, or the collection's ID"), 20); if (!field) throw new Error("no field for the link");
      const type = async (v) => { await ev(field, `(this.text = ${JSON.stringify(v)}, 1)`); await sleep(1200); };
      // Cut inside the program's ID: refused on the page itself.
      await type(LINK.slice(0, 40)); const why = (await words()).filter((x) => /link|collection's ID|account ID/i.test(x) && !/Paste the collection's link|^nft:|^A collection's link, or/.test(x)), b = await button("Get an account ready…");
      const off = (await ev(b, "this.live")) === false; if (!off) { await press("Get an account ready…"); await sleep(8000); }
      const s1 = await json("root.nftSheet"); ok(off || (s1 !== null && (await root("root.nftSheetStatus")) !== "") || (await root("root.nftLinkStatus")) !== "", `a link cut in the middle is refused: ${off ? why.join(" | ") : await root('root.nftSheetStatus + root.nftLinkStatus')}`);
      await pictures("names-link-cut-middle", () => item("hint", "nft:<program>/<collection>, or the collection's ID")); if (s1 !== null) await press("Cancel");
      // Without its last three letters: refused once it is checked.
      await type(LINK.slice(0, -3)); await press("Get an account ready…"); const said = await until(async () => { const x = await root('root.nftSheetStatus !== "" ? root.nftSheetStatus : root.nftLinkStatus'); return /^Checking/.test(x) ? "" : x; }, 90), go = await item("label", "Get it ready");
      ok(said && (!go || (await ev(go, "this.live")) === false), `a link without its last letters is refused: ${said}`); await pictures("names-link-cut-end", () => item("label", "Get it ready")); if ((await json("root.nftSheet")) !== null) await press("Cancel");
      // The whole link: the sheet names the collection. Cancelled.
      await type(LINK); await press("Get an account ready…"); const sheet = await until(async () => (await words()).includes("Darts test v3"), 90); ok(sheet, "a whole link opens the sheet, with the collection's name");
      console.log("     the sheet says:", (await words()).filter((x) => /^Fee|not enough|no LEZ|can't pay|needs/i.test(x)).join(" | ").slice(0, 300)); await pictures("names-link-whole", () => item("label", "Get it ready")); await press("Cancel"); ok((await json("root.nftSheet")) === null, "cancelled"); await type("");
    }
  }
  if (what === "pioneers") {
    ok(await until(async () => (await root("root.coreAnswered")) === true, 120), "the wallet module answers"); await root("(root.switchTab(ColUi.TAB_COLLECTIONS), 1)"); ok(await until(async () => (await root("root.heldCopiesKnown")) === true, 90), "it says which NFTs this wallet holds");
    ok((await root("root.sendNeedsUpdate")) === false, "no word about an update that is needed"); await pictures("pioneers-collections");
    const show = `(root.heldCopies = [${JSON.stringify(NFT)}], root.openCopyView("${NFT.holding}", "copies"), 1)`; await sleep(3000); await root(show); await sleep(1500); ok((await root("root.copyViewShown")) === true, "the page of an NFT opens"); await pictures("pioneers-nft", async () => { if ((await root("root.copyViewShown")) !== true) await root(show); return 0; });
    if ((await root("root.copyViewShown")) !== true) await root(show);
    await press("Send"); ok((await root("sendCard.opened")) === true, "Send opens its page");
    const said = await until(() => root("sendCard.line"), 40); ok(said === "This wallet doesn't hold that NFT.", `the wallet module says: ${said}`); await pictures("pioneers-send", () => item("label", "Check account"));
    await root('(sendCard.close(), 1)'); await root(show); await press("Send"); await until(() => root("sendCard.line"), 40); const f = await item("objectName", "sendAccount"); await ev(f, '(this.text = "Public/abc", 1)'); await sleep(800); ok((await root("sendCard.line")) === "", "typing clears the line");
    await press("Check account"); const then = await until(async () => { const x = await root("sendCard.line"); return /^Checking/.test(x) ? "" : x; }, 60); ok(then && (await root("sendCard.phase")) === "paste" && !(await item("label", "Send NFT")), `a check ends in words and offers no Send: ${then}`); await pictures("pioneers-send-checked", () => item("label", "Check account")); await root("(sendCard.close(), 1)");
  }
} catch (e) { ok(false, "stopped: " + e.message); await picture(`${what}-stopped`).catch(() => 0); }
insp.disconnect(); process.exit(bad ? 1 : 0);
