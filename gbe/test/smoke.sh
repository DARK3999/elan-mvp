#!/usr/bin/env bash
# GBÈ — test de fumée. Démarre le serveur sur un port de test et vérifie
# les routes clés. Sortie non nulle si un test échoue.
#   Usage : npm test   (ou bash test/smoke.sh)
set -u
cd "$(dirname "$0")/.."

PORT=3199
KEY="test-key-$$"
PASS=0; FAIL=0
ok(){ echo "  ✅ $1"; PASS=$((PASS+1)); }
ko(){ echo "  ❌ $1"; FAIL=$((FAIL+1)); }
check(){ [ "$1" = "$2" ] && ok "$3 ($1)" || ko "$3 (attendu $2, obtenu $1)"; }

export PORT GBE_AGENT_KEY="$KEY" GBE_DATA_DIR="$(mktemp -d)"
node server.js >/dev/null 2>&1 & SRV=$!
trap 'kill $SRV 2>/dev/null; rm -rf "$GBE_DATA_DIR"' EXIT
sleep 1

B="http://localhost:$PORT"
code(){ curl -s -o /dev/null -w "%{http_code}" "$@"; }

echo "== Pages =="
check "$(code $B/)" 200 "index.html"
check "$(code $B/agent)" 200 "espace agent (page)"
check "$(code $B/confidentialite.html)" 200 "politique de confidentialité"
check "$(code $B/icon-512.png)" 200 "icône 512"

echo "== Signalement =="
check "$(code -X POST $B/api/report -H 'Content-Type: application/json' -d '{"type":"physique","zone":"Littoral","text":"smoke"}')" 200 "POST /api/report"
check "$(code -X POST $B/api/report -H 'Content-Type: application/json' -d 'not-json')" 400 "JSON invalide rejeté"

echo "== Audio (clé requise) =="
head -c 1024 /dev/urandom > "$GBE_DATA_DIR/t.webm"
AUD=$(curl -s -X POST $B/api/audio -H 'Content-Type: audio/webm' --data-binary @"$GBE_DATA_DIR/t.webm" | sed -n 's/.*"url":"\([^"]*\)".*/\1/p')
[ -n "$AUD" ] && ok "upload audio" || ko "upload audio"
check "$(code "$B$AUD")" 401 "vocal sans clé → 401"
check "$(code "$B$AUD?key=$KEY")" 200 "vocal avec clé → 200"
check "$(code -X POST $B/api/audio -H 'Content-Type: text/plain' --data 'x')" 415 "format audio refusé"

echo "== Espace agent (clé) =="
check "$(code $B/api/reports)" 401 "reports sans clé → 401"
check "$(code "$B/api/reports?key=mauvaise")" 401 "reports mauvaise clé → 401"
check "$(code "$B/api/reports?key=$KEY")" 200 "reports bonne clé → 200"
TOTAL=$(curl -s "$B/api/reports?key=$KEY" | sed -n 's/.*"total":\([0-9]*\).*/\1/p')
[ "$TOTAL" = "1" ] && ok "1 signalement comptabilisé" || ko "total attendu 1, obtenu $TOTAL"

echo ""
echo "Résultat : $PASS réussis, $FAIL échoués"
[ "$FAIL" -eq 0 ]
