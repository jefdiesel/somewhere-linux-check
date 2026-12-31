set -u; W=$PWD; mkdir -p out seed/user
export RUN=sw PORT=3970 QML_INSPECTOR_PORT=3970 JOURNEY_PORT=3970 HEADLESS_ROOT=$W/hl BIN=$(readlink -f basecamp)/bin/LogosBasecamp SWAY_BIN=$(readlink -f sway)/bin/sway LOGOS_INSPECTOR_FRAMEWORK=$(readlink -f mcp)/test-framework/framework.mjs SHOTS=$W/out PROFILE=$W/seed/user BASECAMP_HEADLESS_CONFIG=/dev/null
mkdir -p $HEADLESS_ROOT; printf '[onboarding]\ncompleted=true\n' > seed/user/onboarding.ini
bash kit/bc-run.sh start || { tail -50 hl/headless-ui-runs/sw/run.log; exit 1; }
sleep 8; node kit/ui.mjs obj:sidebar.section.2 shot:$W/out/0-start.png; sleep 5
L=$(printf "$W/deps/%s.lgx," libp2p_module-1.1.2 membership_allocation_client_module-0.3.5 rln_lez_module-6.3.2 rln_module-0.20.3 delivery_module-0.4.2)$W/pkgs/names-0.26.7.lgx,$W/pkgs/names_ui-0.26.7.lgx,$W/pkgs/somewhere_module-0.8.7.lgx,$W/pkgs/game_audio-0.2.0.lgx,$W/pkgs/somewhere_ui-0.8.13.lgx
timeout 900 node kit/pm-install.mjs --local $L 2>&1 | cut -c1-240; node kit/ui.mjs shot:$W/out/1-installed.png
node kit/ui.mjs "eval:backend.loadUiModule('somewhere_ui')" wait:5000 shot:$W/out/2-open.png
# Every look writes down what Somewhere says and, beside it, what the messaging part says about the connection.
T0=$(date +%s); for i in $(seq 1 60); do
  node kit/ui.mjs "on:menu::(logos.callModuleAsync('delivery_module', 'getConnectionStatus', [], function(r) { root.soundProblem = 'raw ' + JSON.stringify(r) }, 4000), true)" wait:2500 > /dev/null 2>&1
  L=$(node kit/ui.mjs "on:menu::String(root.status && root.status.state) + ' | ' + String(root.soundProblem)" 2>&1 | tail -1); echo "$(($(date +%s) - T0)) s: $L" | tee -a out/looks.txt
  [ $i = 3 ] && node kit/ui.mjs shot:$W/out/3-open-1.png > /dev/null
  case "$L" in *online*) O=$((${O:-0} + 1)); [ $O -ge 6 ] && break;; esac; sleep 8; done   # a few looks more after the first "online"
node kit/ui.mjs list > out/list.txt 2>&1
# What the messaging part itself says about the connection (only written down, doesn't decide the result)
node kit/ui.mjs "on:menu::(logos.callModuleAsync('delivery_module', 'getConnectionStatus', [], function(r) { root.soundProblem = 'raw ' + JSON.stringify(r) }, 8000), true)" wait:5000 > /dev/null 2>&1
node kit/ui.mjs "on:menu::String(root.soundProblem)" 2>&1 | tail -1 | tee out/raw-status.txt
node kit/ui.mjs "on:menu::JSON.stringify({ state: root.status && root.status.state, pass: root.status && root.status.pass, error: root.status && root.status.error, posts: root.children.length })" > out/state.txt 2>&1; cat out/state.txt
node kit/ui.mjs "on:menu::(root.go('public'), true)" wait:3000 shot:$W/out/4-public.png
node kit/ui.mjs "on:homeFeed::JSON.stringify({ rows: count, names: posts.slice(0, 8).map(function(p) { return p.name || '' }) })" > out/feed.txt 2>&1; cat out/feed.txt
# 0.6.2: the bell, the About page and the rule for @names, on Linux
node kit/ui.mjs "on:menu::(root.go('about'), true)" wait:2000 shot:$W/out/4-about.png
node kit/ui.mjs "on:menu::(root.go('notifications'), true)" wait:2000 shot:$W/out/4-notifications.png
node kit/ui.mjs "on:menu::JSON.stringify({ about: Logic.VERSION, bell: root.hasNotices, names: ['@bob hi','me@bob','\u0439@bob','@bob\u060C'].map(function(t) { return Logic.mentions(t, 'x').length }).join('') })" > out/new.txt 2>&1; cat out/new.txt
# 0.6.5: the sounds. This machine has no loudspeaker, so playing may fail; the part must be found and the settings open
node kit/ui.mjs "on:menu::(root.go('notifications'), true)" wait:1500 obj:soundsGear wait:3000 shot:$W/out/4-sounds.png
node kit/ui.mjs "on:menu::(root.sound('private', 0, function(how) { root.soundProblem = 'played ' + how }), true)" wait:4000 >/dev/null
node kit/ui.mjs "on:menu::JSON.stringify({ sound_part: root.soundPart, said: root.soundProblem })" 2>&1 | tail -1 | tee out/sounds.txt
# 0.6.3: Rooms with its columns, wide and small
node kit/ui.mjs "on:menu::(root.go('rooms'), true)" wait:3000 shot:$W/out/4-rooms.png
# Names 0.26.6: opens, reads a name with a banner, and makes a PNG small for a profile
python3 -I png.py out/p.png
node kit/ui.mjs "eval:backend.loadUiModule('names_ui')" wait:45000 shot:$W/out/5-names.png
N() { node kit/ev.mjs Activity "$1" 2>&1 | tail -3; }
# Asks again until the answer holds what is looked for, at most <tries> times 5 s; says how long it took
WAIT() { local want=$1 tries=$2 a; shift 2; for i in $(seq 1 $tries); do a=$(N "$1"); echo "$a" | grep -q "$want" && break; sleep 5; done; echo "$a"; echo "asked $i times" >&2; }
WAIT '^"*[0-9]' 48 "root.appVersion" | tee out/names.txt
# 0.7.0: Names makes a picture and a banner, Basecamp's own picture host draws both, :word: and `code` are understood
T() { node kit/ui.mjs "on:menu::$1" 2>&1 | tail -1; }
MAKE() { T "(root.openProblem = '', root.askPictures('prepare_picture', ['$W/out/photo.png', '$1'], function(a) { if (a.kind !== 'ok') { root.openProblem = 'NO ' + a.kind + a.error; return } root.makePicture(a.value, 1280, function(p) { root.openProblem = p ? '$1 ' + p.width + 'x' + p.height + ' of ' + a.value.entry.length : 'NO picture' }) }), 1)" >/dev/null; sleep 8; T "root.openProblem" | tee -a out/pictures.txt; }
# 0.7.1: real emoji for the reactions, or drawn ones
T "'emoji font ' + root.emojiFont" | tee -a out/pictures.txt
# 0.8.0: the engine that takes links is the one running
T "'links ' + (root.status !== null && root.status.link_open === null)" | tee -a out/pictures.txt
python3 -I photo.py out/photo.png; MAKE photo; MAKE cover
T "JSON.stringify([Logic.emojiWord('so :hea', 7) !== null, root.pictureHost !== null])" | tee -a out/pictures.txt
N "(root.show('jefmacbook'),'show')"; WAIT jefmacbook 24 "JSON.stringify([root.record && root.record.name])"; sleep 5; node kit/ui.mjs shot:$W/out/6-jefmacbook.png
N "JSON.stringify([root.record && root.record.name, root.record && Object.keys(root.record.texts || {}), String(root.accent)])" | tee -a out/names.txt
N "(root.takePicture('banner','file://$W/out/p.png'),'picked')"
WAIT 'banner[\\":]*\[' 24 "JSON.stringify({ banner: root.pictureDraft.banner && [root.pictureDraft.banner.width, root.pictureDraft.banner.height, String(root.profileDraft.banner).length], problem: root.pictureProblem })" | tee -a out/names.txt
cp hl/headless-ui-runs/sw/run.log out/; find hl/headless-ui-runs/sw/user -name '*.log' -exec cp {} out/ \;
grep -nE "signal|crash|SIG|Failed to (compile|load)|\.qml:[0-9]+.*Error|somewhere" out/run.log | grep -v canberra | tail -40 | cut -c1-240
bash kit/bc-run.sh stop
grep -q 'state[\\":]*online' out/state.txt && ! grep -q 'blocked by deps' out/run.log && grep -q '0.26.7' out/names.txt && grep -q 'banner[\\":]*\[' out/names.txt && grep -q '0\.8\.13' out/new.txt && grep -q 'links true' out/pictures.txt && grep -q 'sound_part[\\":]*here' out/sounds.txt && grep -q 'bell[\\":]*true' out/new.txt && grep -qE 'photo 1280x960 of ([4-9][0-9]{4}|1[0-9]{5})' out/pictures.txt && grep -q 'cover 1200x400' out/pictures.txt && grep -q 'true,true' out/pictures.txt && grep -q '1001' out/new.txt && echo "RESULT: open and online" || { echo "RESULT: NOT online"; exit 1; }
