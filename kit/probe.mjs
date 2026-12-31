// probe.mjs <property> <value> <js on that object's root>: the first match's answer
const { Inspector, App } = await import(process.env.LOGOS_INSPECTOR_FRAMEWORK);
const insp = new Inspector(); const app = new App(insp);
const r = await app.findByProperty(process.argv[2], process.argv[3]);
for (const m of (r.matches || [])) {
  const e = await insp.send("evaluate", { objectId: m.id, expression: "(function(){ try { return " + process.argv[4] + " } catch (x) { return undefined } })()" });
  if (e.ok && e.result !== undefined && e.result !== null) { console.log(typeof e.result === "string" ? e.result : JSON.stringify(e.result)); process.exit(0); }
}
console.log("nomatch"); process.exit(0);
