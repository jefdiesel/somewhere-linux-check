# Names Wallet 0.26.7 and Logos Pioneers 0.11.0 from the public package list in a fresh Basecamp 0.4.2 on Linux, then the next versions over them. The workflow unpacks those to $PK, outside the checkout.
# A new, empty wallet is made. Nothing is sent and no test LEZ is asked for.
set -u; W=$PWD; PK=$RUNNER_TEMP/pkgs; mkdir -p out seed/user; LIST=https://logos-names.wrapit.workers.dev/basecamp/logos-repo.json; BAD=0
export RUN=new PORT=3972 QML_INSPECTOR_PORT=3972 HEADLESS_ROOT=$W/hl BIN=$(readlink -f basecamp)/bin/LogosBasecamp SWAY_BIN=$(readlink -f sway)/bin/sway LOGOS_INSPECTOR_FRAMEWORK=$(readlink -f mcp)/test-framework/framework.mjs SHOTS=$W/out PROFILE=$W/seed/user BASECAMP_HEADLESS_CONFIG=/dev/null
mkdir -p $HEADLESS_ROOT; R=$W/hl/headless-ui-runs; export RUNLOG=$R/new/run.log
have() { # <run> <package=version>...: what is installed, and whether these are
  local u=$R/$1/user n=0 p; shift; for m in $u/modules/*/manifest.json $u/plugins/*/manifest.json; do python3 -I -c "import json,sys;m=json.load(open(sys.argv[1]));print(m['name']+'='+m['version'])" $m; done | sort > have.txt
  for p; do grep -qx "$p" have.txt && echo "ok   installed $p" || { echo "BAD  not installed: $p"; n=1; }; done; return $n; }
step() { echo "== $*"; "$@" || BAD=1; }
(cd $PK && sha256sum --strict -c SHA256SUMS.txt) || exit 1
step bash kit/bc-run.sh start; [ $BAD = 0 ] || { tail -50 $RUNLOG; exit 1; }
bash kit/resize.sh new 1280 800; sleep 5
step node kit/newcomer.mjs $R/new/user out $LIST "names_ui:names wallet" logos_pioneers:pioneers
have new names=0.26.7 names_ui=0.26.7 logos_pioneers=0.11.0 logos_pioneers_core=0.9.0 || { echo "RESULT: the public list doesn't give the versions this test starts from"; bash kit/bc-run.sh stop; exit 1; }
bash kit/bc-run.sh term; cp -a $R/new/user old; bash kit/bc-run.sh restart; bash kit/resize.sh new 1280 800; sleep 8   # "old" has no wallet in it: for the second part
step node kit/check.mjs wallet old; step node kit/check.mjs names old
echo "== the four files over them"; node kit/ui.mjs obj:sidebar.section.2 >/dev/null; sleep 5
P=$PK; step node kit/pm-install.mjs --local $P/names-0.26.9.lgx,$P/names_ui-0.26.9.lgx,$P/logos_pioneers_core-0.9.1.lgx,$P/logos_pioneers-0.11.1.lgx
NEW="names=0.26.9 names_ui=0.26.9 logos_pioneers=0.11.1 logos_pioneers_core=0.9.1"; step have new $NEW
step node kit/check.mjs names new; step node kit/check.mjs pioneers new
bash kit/bc-run.sh term; cp $RUNLOG out/run1.log; bash kit/bc-run.sh restart; sleep 8   # every page, after a restart
for s in "1280 800" "494 844" "390 844"; do set -- $s; bash kit/resize.sh new $1 $2; sleep 3; for a in names_ui logos_pioneers; do node kit/ui.mjs "eval:backend.loadUiModule('$a')" >/dev/null 2>&1; sleep 15
  timeout 400 node kit/pages.mjs $a out/page-$a $1 2>&1 | tee -a out/pages.txt; [ ${PIPESTATUS[0]} = 1 ] && BAD=1; done; done
step node kit/check.mjs names again; bash kit/bc-run.sh term; cp $RUNLOG out/run2.log
# Second part: the same start, updated from a package list as people do it. The list is made here from our public one and served on this machine only.
echo "== the same from a list: does Upgrade on Logos Pioneers bring its wallet module along?"
T=http://127.0.0.1:3979; (cd $PK && curl -fsS -o index.json ${LIST%/*}/index.json && curl -fsS -o logos-repo.json $LIST && python3 -I $W/kit/mklist.py . $T *.lgx) || BAD=1
python3 -u -m http.server 3979 --bind 127.0.0.1 --directory $PK > out/list-requests.txt 2>&1 & WEB=$!
F=$(find old -name repositories.json); sed -i "s#$LIST#$T/logos-repo-test.json#" $F; grep -q "$T" $F || { echo "BAD  the list's address wasn't put in"; BAD=1; }
export RUN=list PORT=3973 QML_INSPECTOR_PORT=3973 PROFILE=$W/old; step bash kit/bc-run.sh start; bash kit/resize.sh list 1280 800; sleep 8
node kit/ui.mjs obj:sidebar.section.2 >/dev/null; L=skipped; for i in $(seq 60); do grep -q "GET /index-test.json" out/list-requests.txt && break; sleep 2; done
if grep -q "GET /index-test.json" out/list-requests.txt; then step node kit/upgrade.mjs $R/list/user logos_pioneers names_ui; have list $NEW; L=$?
else echo "Basecamp didn't ask for the list on http://127.0.0.1 within 2 minutes: this part is left out"; node kit/ui.mjs shot:list-not-read.png >/dev/null; fi
bash kit/bc-run.sh term; kill $WEB; cp $R/list/run.log out/run3.log
grep -nE "Failed to (compile|load)|\.qml:[0-9]+.*(Error|ReferenceError)|Illegal instruction|SIGILL|SIGSEGV|crash" out/run?.log | grep -v canberra | cut -c1-240 | tee out/errors.txt | tail -30
case $L in 0) echo "FROM A LIST: everything came along";; skipped) echo "FROM A LIST: not tested, Basecamp did not read a local http list";; *) echo "FROM A LIST: not everything came along (see above)";; esac
[ $BAD = 0 ] && echo "RESULT: updated, every check passed" || { echo "RESULT: NOT all right"; exit 1; }
