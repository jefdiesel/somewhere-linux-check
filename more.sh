# Logos Pioneers, Logos Zombies and LEZ Bridge on Linux: install the signed files, open each, and wait for its own part to answer. Nothing is sent.
set -u; W=$PWD; mkdir -p out seed/user
export RUN=mo PORT=3971 QML_INSPECTOR_PORT=3971 HEADLESS_ROOT=$W/hl BIN=$(readlink -f basecamp)/bin/LogosBasecamp SWAY_BIN=$(readlink -f sway)/bin/sway LOGOS_INSPECTOR_FRAMEWORK=$(readlink -f mcp)/test-framework/framework.mjs SHOTS=$W/out PROFILE=$W/seed/user BASECAMP_HEADLESS_CONFIG=/dev/null
mkdir -p $HEADLESS_ROOT; printf '[onboarding]\ncompleted=true\n' > seed/user/onboarding.ini
bash kit/bc-run.sh start || { tail -50 hl/headless-ui-runs/mo/run.log; exit 1; }
U=hl/headless-ui-runs/mo/user; BAD=0
sleep 8; node kit/ui.mjs obj:sidebar.section.2 >/dev/null; sleep 5
L=$(printf "$W/pkgs/%s.lgx," logos_pioneers_core-0.9.0 zombies_core-0.4.0 lez_bridge-0.2.4 logos_pioneers-0.11.0 zombies_ui-0.4.2 lez_bridge_ui-0.2.4)
timeout 900 node kit/pm-install.mjs --local ${L%,} 2>&1 | cut -c1-240; node kit/ui.mjs shot:$W/out/1-installed.png >/dev/null
for p in modules/logos_pioneers_core:0.9.0 modules/zombies_core:0.4.0 modules/lez_bridge:0.2.4 plugins/logos_pioneers:0.11.0 plugins/zombies_ui:0.4.2 plugins/lez_bridge_ui:0.2.4; do
  v=$(python3 -I -c "import json,sys;print(json.load(open(sys.argv[1]))['version'])" $U/${p%%:*}/manifest.json 2>/dev/null); s=$([ -f $U/${p%%:*}/manifest.sig ] && echo signed || echo UNSIGNED)
  echo "${p%%:*} $v $s" | tee -a out/installed.txt; [ "$v $s" = "${p##*:} signed" ] || BAD=1; done
# look <app> <wanted text> <command that answers>: asks every 5 s, at most 48 times
look() { local n=$1 want=$2 a i; shift 2; for i in $(seq 1 48); do a=$("$@" 2>&1 | tail -1); echo "$a" | tr -d '\\' | grep -qE "$want" && break; sleep 5; done
  echo "$n after $i looks: $a" | cut -c1-400 | tee -a out/answers.txt; node kit/ui.mjs shot:$W/out/$n.png >/dev/null; echo "$a" | tr -d '\\' | grep -qE "$want" || { echo "$n DID NOT ANSWER"; BAD=1; }; }
node kit/ui.mjs "eval:backend.loadUiModule('logos_pioneers')" wait:8000 >/dev/null
# Sending is known once Collections has been read, so open Collections the way its button does
node kit/ui.mjs "text:Collections" wait:6000 shot:$W/out/2-collections.png | tail -2
node kit/ui.mjs "on:logosPioneers.root::root.refreshCollections()" >/dev/null 2>&1
look 2-pioneers '"core":true.*"send":true.*"helper":true.*"net":true' node kit/ui.mjs "on:logosPioneers.root::JSON.stringify({ core: root.coreAnswered, send: root.coreCanSend, helper: root.coreHelperInstalled, net: root.deployed && !root.networkFailed })"
node kit/ui.mjs "eval:backend.loadUiModule('zombies_ui')" wait:8000 >/dev/null
# A zombie is drawn for words, so type some
node kit/ui.mjs "on:input::(function(){ this.text = 'green zombie with a red hat'; return this.text }).call(this)" | tail -1
look 3-zombies '"words":"[a-z]' node kit/probe.mjs page draw "JSON.stringify({ words: root.currentWords, problem: root.drawProblem })"
node kit/ui.mjs "eval:backend.loadUiModule('lez_bridge_ui')" wait:8000 >/dev/null
look 4-bridge '"cfg":"[^"]+".*"problem":"".*"tokens":true' node kit/ui.mjs "on:bridge.root::JSON.stringify({ cfg: root.cfg && root.cfg.deployment ? String(root.cfg.deployment.name) : '', problem: root.moduleProblem, tokens: root.registry !== null, read: root.registryError })"
cp hl/headless-ui-runs/mo/run.log out/
grep -nE "Failed to (compile|load)|\.qml:[0-9]+.*(Error|ReferenceError)|Illegal instruction|SIGILL|crash" out/run.log | grep -v canberra | cut -c1-240 | tee out/errors.txt | tail -30
bash kit/bc-run.sh stop
[ $BAD = 0 ] && [ ! -s out/errors.txt ] && echo "RESULT: all three open and answer" || { echo "RESULT: NOT all right"; exit 1; }
