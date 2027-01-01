// newcomer.mjs <user dir> <out dir> <list address or -> <package:search words>...: what a newcomer does in Package Manager, with real presses:
// "Let's go", Manage Repositories, the list's address, Add; then for each app: search, Install, the dialog as it comes (ticks untouched), its highlighted button, wait.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const { Inspector, App } = await import(process.env.LOGOS_INSPECTOR_FRAMEWORK); const insp = new Inspector(), app = new App(insp);
const [USER, OUT, LIST, ...APPS] = process.argv.slice(2), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), T0 = Date.now();
const log = (...a) => console.log(String(Math.round((Date.now() - T0) / 1000)).padStart(5) + " s", ...a);
const ON = "(function(){ return this.visible === true && !(this.Window && this.Window.window && this.Window.window.visibility === 0) }).call(this)";
const ev = async (id, js) => { if (id === null) throw new Error("nothing there for " + js.slice(0, 60)); const r = await insp.send("evaluate", { objectId: id, expression: `(function(){ return (${js}) }).call(this)` }); if (r.error) throw new Error(r.error); return r.result; };
const all = async (n) => { const out = []; for (const m of (await app.findByProperty("objectName", n)).matches || []) try { if ((await ev(m.id, ON)) === true) out.push(m.id); } catch {} return out; };
const one = async (n) => (await all(n))[0] ?? null, until = async (f, s) => { for (const t = Date.now(); Date.now() - t < s * 1000; await sleep(1000)) { const v = await f().catch(() => null); if (v) return v; } return null; };
const shot = async (n) => { const r = await app.screenshot(), i = r.image || r.result?.image; if (i) writeFileSync(`${OUT}/${n}.png`, Buffer.from(i, "base64")); };
const press = async (id) => { const r = await insp.send("click", { objectId: id }).catch(() => ({})); if (r.ok && r.clicked !== false) return "click"; await ev(id, "(this.clicked(), 1)"); return "clicked()"; };
const version = (p) => { for (const d of ["plugins", "modules"]) { const f = `${USER}/${d}/${p}/manifest.json`; if (existsSync(f)) try { return JSON.parse(readFileSync(f)).version; } catch {} } return ""; };
const words = async (n) => { const id = await one(n); return id ? String(await ev(id, "this.text")).replace(/\s+/g, " ") : ""; };
const DIALOGS = ["installError", "missingDeps", "installGate", "upgradeCascade", "unloadCascade"];
const dialog = async () => { for (const m of DIALOGS) { const id = await one(`confirmationDialog.${m}.trustAndConfirm`) ?? await one(`confirmationDialog.${m}.confirm`); if (id) return { m, id }; } return null; };
let bad = 0;
try {
  if (LIST !== "-") {
    await sleep(4000); await shot("00-first"); log("Let's go:", JSON.stringify(await app.click("Let's go").catch((e) => e.message)).slice(0, 80)); await sleep(4000);
    await press(await until(() => one("sidebar.section.2"), 60)); const repos = await until(() => one("pmui.repositoriesButton"), 120); if (!repos) throw new Error("no Package Manager"); const t1 = Date.now(); let tries = 0; await sleep(1500); const field = await until(async () => { const f = await one("repositories.urlField"); if (f) return f; if ((Date.now() - t1) / 5000 > tries) { tries++; const b = await one("pmui.repositoriesButton"); if (b) await press(b); } return null; }, 120); log("Manage Repositories opened after", tries, "presses"); if (!field) throw new Error("no field for the list's address"); await ev(field, `(this.text = ${JSON.stringify(LIST)}, 1)`); await sleep(500); await press(await one("repositories.addButton"));
    const row = await until(() => one(`repositories.row.${LIST}`), 90); await sleep(1500); await shot("01-list"); log("list added:", row !== null); if (!row) throw new Error("the list was not added");
  }
  for (const a of APPS) {
    const [p, find] = a.split(":"); await press(await one("sidebar.section.2")); await sleep(2500);
    const head = await until(() => one("pmui.header"), 60); await ev(head, `(this.searchItem.text = ${JSON.stringify(find)}, 1)`); await sleep(2500);
    const pill = await until(async () => { for (const id of await all("pmui.ActionPill")) if ((await ev(id, "this.modelData ? this.modelData.name : ''")) === p && (await ev(id, "this.runnable")) === true) return id; return null; }, 90);
    await shot(`${p}-1-row`); if (!pill) { log(p, version(p) ? `already there ${version(p)}` : "NO INSTALL BUTTON"); if (!version(p)) bad++; continue; }
    // The page is grey for a while after each install: the button can be seen but not pressed.
    const t = Date.now(); let d = null, presses = 0; while (!d && Date.now() - t < 180000) { await press(pill).catch(() => 0); presses++; d = await until(dialog, 10); } if (presses > 1) log(p, "dialog after", presses, "presses"); await sleep(1500); d = (await dialog()) ?? d; if (!d) { log(p, "NO DIALOG"); await shot(`${p}-2-none`); bad++; continue; }
    const seen = []; for (const m of (await app.findByProperty("visible", true)).matches || []) try { const s = await ev(m.id, "/^confirmationDialog\\.(change|optional)\\./.test(this.objectName || '') ? this.objectName.replace('confirmationDialog.', '') + (this.checked !== undefined ? ' ticked ' + this.checked : ' ' + this.text) : ''"); if (s) seen.push(s); } catch {}
    log(p, d.m, "|", await words("confirmationDialog.body")); for (const s of seen) log("    ", s); await shot(`${p}-2-dialog`);
    await until(async () => (await ev(d.id, "this.enabled")) === true, 180); await press(d.id);
    let said = ""; const end = await until(async () => { const e = await dialog(); if (e && e.m === "installError") return "ERROR " + await words("confirmationDialog.body") + " " + await words("confirmationDialog.installError.message");
      if (e && e.id !== d.id) { log("   another dialog:", e.m, await words("confirmationDialog.body")); await shot(`${p}-3-${e.m}`); await press(e.id); await sleep(2000); }
      let now = ""; for (const id of await all("pmui.ActionPill")) if ((await ev(id, "this.modelData ? this.modelData.name : ''")) === p) now = String(await ev(id, "(function(x){ var s = []; (function w(i){ if (i.text) s.push(i.text); for (var c = 0; i.children && c < i.children.length; c++) w(i.children[c]) })(x); return s.join(' ') })(this)"));
      if (now !== said) { said = now; log(`   the row says "${now}" after ${Math.round((Date.now() - t) / 1000)} s`); } return version(p) ? "ok" : null; }, 2700);
    await sleep(3000); await shot(`${p}-4-end`); log(p, end || "NOT THERE after 45 minutes", version(p), `${Math.round((Date.now() - t) / 1000)} s`); if (end !== "ok") bad++;
  }
} catch (e) { log("STOPPED", e.message); await shot("stopped").catch(() => 0); bad++; }
insp.disconnect(); process.exit(bad ? 1 : 0);
