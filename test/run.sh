#!/usr/bin/env bash
# Gerçek Paper sunucusunda, gerçek RoseAC ve botlarla test.
# Kullanım: run.sh <sürüm> <Event.jar> <RoseAC.jar>
set -euo pipefail
VERSION="$1"; EVENT="$(realpath "$2")"; ROSE="$(realpath "$3")"
HERE="$(cd "$(dirname "$0")" && pwd)"
S="$PWD/server"; rm -rf "$S"; mkdir -p "$S/plugins/Event" "$S/plugins/RoseAC" "$S/plugins/bStats"
URL="$(curl -fsS -A 'Event-CI (github.com/jesthub25/Event)' "https://fill.papermc.io/v3/projects/paper/versions/$VERSION/builds/latest" \
  | python3 -c "import json,sys;print(json.load(sys.stdin)['downloads']['server:default']['url'])")"
curl -fsSL -A 'Event-CI (github.com/jesthub25/Event)' -o "$S/paper.jar" "$URL"
cp "$EVENT" "$S/plugins/Event.jar"; cp "$ROSE" "$S/plugins/RoseAC.jar"
echo 'sadece-bildirim: true' > "$S/plugins/RoseAC/config.yml"
echo 'enabled: false' > "$S/plugins/bStats/config.yml"
sed -e 's/^  katilim-suresi: .*/  katilim-suresi: 15/' -e 's/^  ilk-tur-bekleme: .*/  ilk-tur-bekleme: 2/' \
    -e 's/^  tur-arasi-bekleme: .*/  tur-arasi-bekleme: 3/' -e 's/^  mac-sonu-bekleme: .*/  mac-sonu-bekleme: 2/' \
    "$HERE/../src/main/resources/config.yml" > "$S/plugins/Event/config.yml"
cp "$HERE/data.yml" "$S/plugins/Event/data.yml"
echo 'eula=true' > "$S/eula.txt"
cat > "$S/server.properties" <<P
online-mode=false
enforce-secure-profile=false
enable-rcon=true
rcon.password=test
rcon.port=25575
level-type=minecraft\:flat
generate-structures=false
spawn-protection=0
difficulty=peaceful
gamemode=survival
view-distance=4
simulation-distance=4
max-players=20
P
printf 'settings:\n  connection-throttle: -1\n' > "$S/bukkit.yml"
cd "$S"
java -Xms1G -Xmx2G -jar paper.jar --nogui > console.log 2>&1 &
PID=$!; trap 'kill $PID 2>/dev/null || true' EXIT
for _ in $(seq 1 300); do grep -q 'Done (' console.log && break; kill -0 $PID 2>/dev/null || break; sleep 1; done
grep -q 'Done (' console.log || { tail -80 console.log; exit 1; }
R=0; node "$HERE/e2e.js" "$VERSION" || R=1
kill $PID; for _ in $(seq 1 40); do kill -0 $PID 2>/dev/null || break; sleep 1; done
grep -E '\[Event\]|jestron\.event' console.log | tail -60 || true
if grep -nE 'at .*org\.jestron\.event\.|to Event v|(WARN|ERROR)\]: \[Event\]' console.log; then echo 'HATA: konsolda Event hatası var'; R=1; fi
grep -q 'RoseAC hile kontrolune baglanildi' console.log || { echo 'HATA: RoseAC bağlantısı kurulmadı'; R=1; }
exit $R
