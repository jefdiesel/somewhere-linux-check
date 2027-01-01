// upgrade.mjs <user dir> <package>...: presses Upgrade in Package Manager for each, prints what the dialog says, and what version everything is at afterwards
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
const { Inspector, App } = await import(process.env.LOGOS_INSPECTOR_FRAMEWORK); const insp = new Inspector(), app = new App(insp), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), [USER, ...WANT] = process.argv.slice(2);
const ev = async (o, x) => { const r = await insp.send("evaluate", { objectId: o, expression: `(function(){ return (${x}) }).call(this)` }); if (r.error) throw new Error(r.error); return r.result; };
const ON = "this.visible === true && !(this.Window && this.Window.window && this.Window.window.visibility === 0)";
const one = async (n) => { for (const m of (await app.findByProperty("objectName", n)).matches || []) try { if ((await ev(m.id, ON)) === true) return m.id; } catch {} return 0; };
const until = async (f, s) => { for (const t = Date.now(); Date.now() - t < s * 1000; await sleep(1500)) { const v = await f().catch(() => null); if (v) return v; } return null; };
const store = async () => ((await app.findByProperty("objectName", "pmui.installLocalDialog")).matches || [])[0].id;
const rows = async () => JSON.parse(await ev(await store(), "(function(){ store.setInstallStateFilter(0); store.setPageSize(100); var m = store.packagesModel, r = store.packageRoleIds, o = []; for (var i = 0; i < m.rowCount(); i++) { var g = function(k) { return m.data(m.index(i, 0), r[k]) }; if (g('isInstalled')) o.push({ i: i, name: g('name'), v: g('installedVersion'), latest: g('latestVersion'), up: g('updateAvailable') }) } return JSON.stringify(o) })()"));
const versions = () => { const o = {}; for (const d of ["modules", "plugins"]) for (const m of readdirSync(`${USER}/${d}`)) { const f = `${USER}/${d}/${m}/manifest.json`; if (existsSync(f)) try { const j = JSON.parse(readFileSync(f)); o[j.name] = j.version; } catch {} } return o; };
const text = async (n) => { const o = await one(n); return o ? String(await ev(o, "this.text")).replace(/\s+/g, " ") : ""; }, shot = async (n) => { const s = await app.screenshot(), i = s.image || s.result?.image; writeFileSync(`${process.env.SHOTS}/${n}.png`, Buffer.from(i, "base64")); };
const KINDS = ["installError", "missingDeps", "installGate", "upgradeCascade", "unloadCascade"], dialog = async () => { for (const k of KINDS) { const o = await one(`confirmationDialog.${k}.trustAndConfirm`) || await one(`confirmationDialog.${k}.confirm`); if (o) return { k, o }; } return null; };
let bad = 0;
try {
  await until(async () => (await ev(await store(), "store.isLoading")) === false && (await rows()).some((r) => WANT.includes(r.name) && r.up), 240);
  for (const name of WANT) {
    const was = versions(), r = (await rows()).find((x) => x.name === name); console.log(name, JSON.stringify(r)); if (!r || !r.up) { console.log("  NO UPGRADE is offered"); bad++; continue; }
    await ev(await store(), `(store.upgradePackage(${r.i}), 1)`); const d = await until(dialog, 120); if (!d) { console.log("  NO DIALOG"); bad++; continue; } await sleep(2500);
    console.log("  the dialog:", d.k, "|", await text("confirmationDialog.body"));
    for (const m of (await app.findByProperty("visible", true)).matches || []) try { const s = await ev(m.id, "/^confirmationDialog\\.(change|optional)\\./.test(this.objectName || '') ? this.objectName.replace('confirmationDialog.', '') + (this.checked !== undefined ? ' ticked ' + this.checked : ' ' + this.text) : ''"); if (s) console.log("    ", s); } catch {}
    await shot(`list-${name}-dialog`); await until(async () => (await ev(d.o, "this.enabled")) === true, 180); await insp.send("click", { objectId: d.o });
    const end = await until(async () => { const e = await dialog(); if (e && e.k === "installError") return "ERROR " + await text("confirmationDialog.body") + " " + await text("confirmationDialog.installError.message"); if (e && e.o !== d.o) { console.log("  another dialog:", e.k, await text("confirmationDialog.body")); await insp.send("click", { objectId: e.o }); } return versions()[name] === r.latest ? "ok" : null; }, 900);
    await sleep(15000); const is = versions(); console.log("  ", end || "NOT DONE after 15 minutes", "| changed:", Object.keys(is).filter((k) => is[k] !== was[k]).map((k) => `${k} ${was[k] || "-"} -> ${is[k]}`).join(", ")); await shot(`list-${name}-end`); if (end !== "ok") bad++;
  }
} catch (e) { console.log("STOPPED", e.message); bad++; }
insp.disconnect(); process.exit(bad ? 1 : 0);
