# A blank Basecamp 0.4.2: add the package list, install Names Wallet, Somewhere, Zombies, Logos Pioneers and LEZ Bridge from it with the ticks as they come,
# open each, visit every page at 1280 and 390, write down what sticks out. No account is made, nothing is sent.
set -u; W=$PWD; mkdir -p out seed/user; LIST=https://logos-names.wrapit.workers.dev/basecamp/logos-repo.json
export RUN=new PORT=3972 QML_INSPECTOR_PORT=3972 HEADLESS_ROOT=$W/hl BIN=$(readlink -f basecamp)/bin/LogosBasecamp SWAY_BIN=$(readlink -f sway)/bin/sway LOGOS_INSPECTOR_FRAMEWORK=$(readlink -f mcp)/test-framework/framework.mjs SHOTS=$W/out PROFILE=$W/seed/user BASECAMP_HEADLESS_CONFIG=/dev/null
mkdir -p $HEADLESS_ROOT; U=$W/hl/headless-ui-runs/new/user; BAD=0
bash kit/bc-run.sh start || { tail -50 hl/headless-ui-runs/new/run.log; exit 1; }
bash kit/resize.sh new 1280 800; sleep 5
node kit/newcomer.mjs $U out $LIST "names_ui:names wallet" somewhere_ui:somewhere zombies_ui:zombies logos_pioneers:pioneers "lez_bridge_ui:lez bridge" 2>&1 | tee out/install.txt; [ ${PIPESTATUS[0]} = 0 ] || BAD=1
for d in modules plugins; do for m in $U/$d/*/manifest.json; do [ -f $m ] && echo "$d $(python3 -I -c "import json,sys;m=json.load(open(sys.argv[1]));print(m['name'],m['version'])" $m) $([ -f $(dirname $m)/manifest.sig ] && echo signed || echo UNSIGNED)"; done; done | tee out/installed.txt
look() { # <when>
  for w in 1280 390; do bash kit/resize.sh new $w $([ $w = 390 ] && echo 844 || echo 800); sleep 3
    for a in names_ui somewhere_ui zombies_ui logos_pioneers lez_bridge_ui; do node kit/ui.mjs "eval:backend.loadUiModule('$a')" >/dev/null 2>&1; [ $w = 1280 ] && sleep 25 || sleep 4
      timeout 300 node kit/pages.mjs $a out/$1-$a $w 2>&1 | tee -a out/$1-pages.txt; [ ${PIPESTATUS[0]} = 1 ] && BAD=1; done; done; }
look first
bash kit/bc-run.sh term; sleep 3; bash kit/bc-run.sh restart; sleep 8; look again   # and once more after a restart
cp hl/headless-ui-runs/new/run.log out/
grep -nE "Failed to (compile|load)|\.qml:[0-9]+.*(Error|ReferenceError)|Illegal instruction|SIGILL|SIGSEGV|crash" out/run.log | grep -v canberra | cut -c1-240 | tee out/errors.txt | tail -30
bash kit/bc-run.sh stop
[ $BAD = 0 ] && echo "RESULT: installed, every page opened" || { echo "RESULT: NOT all right"; exit 1; }
