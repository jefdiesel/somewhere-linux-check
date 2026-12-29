set -u; W=$PWD; mkdir -p out seed/user
export RUN=sw PORT=3970 QML_INSPECTOR_PORT=3970 JOURNEY_PORT=3970 HEADLESS_ROOT=$W/hl BIN=$(readlink -f basecamp)/bin/LogosBasecamp SWAY_BIN=$(readlink -f sway)/bin/sway LOGOS_INSPECTOR_FRAMEWORK=$(readlink -f mcp)/test-framework/framework.mjs SHOTS=$W/out PROFILE=$W/seed/user BASECAMP_HEADLESS_CONFIG=/dev/null
mkdir -p $HEADLESS_ROOT; printf '[onboarding]\ncompleted=true\n' > seed/user/onboarding.ini
bash kit/bc-run.sh start || { tail -50 hl/headless-ui-runs/sw/run.log; exit 1; }
sleep 8; node kit/ui.mjs obj:sidebar.section.2 shot:$W/out/0-start.png; sleep 5
L=$(printf "$W/deps/%s.lgx," rln_lez_module-6.3.2 rln_module-0.20.3 delivery_module-0.4.2 names-0.25.3)$W/pkgs/somewhere_module-0.3.0.lgx,$W/pkgs/somewhere_ui-0.3.0.lgx
timeout 900 node kit/pm-install.mjs --local $L 2>&1 | cut -c1-240; node kit/ui.mjs shot:$W/out/1-installed.png
node kit/ui.mjs "eval:backend.loadUiModule('somewhere_ui')" wait:5000 shot:$W/out/2-open.png
for i in 1 2 3 4 5 6; do sleep 30; node kit/ui.mjs shot:$W/out/3-open-$i.png >/dev/null; done
node kit/ui.mjs list > out/list.txt 2>&1
cp hl/headless-ui-runs/sw/run.log out/; find hl/headless-ui-runs/sw/user -name '*.log' -exec cp {} out/ \;
grep -nE "signal|crash|SIG|Failed to (compile|load)|\.qml:[0-9]+.*Error|somewhere" out/run.log | grep -v canberra | tail -40 | cut -c1-240
bash kit/bc-run.sh stop
