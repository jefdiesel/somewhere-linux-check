// ev.mjs <visible text in the app> <js using that app's root>: first match's result
const { Inspector, App } = await import(process.env.LOGOS_INSPECTOR_FRAMEWORK);
const insp = new Inspector(); const app = new App(insp);
const r = await app.findByProperty("text", process.argv[2]);
for (const m of (r.matches || [])) {
  const e = await insp.send("evaluate", { objectId: m.id, expression: "(function(){ if (typeof root === \"undefined\" || (root.callNames === undefined && root.answerAppRequest === undefined)) return undefined; return " + process.argv[3] + " })()" });
  if (e.ok && e.result !== undefined && e.result !== null) { console.log(typeof e.result === "string" ? e.result : JSON.stringify(e.result)); process.exit(0); }
}
console.log("nomatch"); process.exit(0);
