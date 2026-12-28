#!/usr/bin/env bash
# Lightweight smoke test for fnOS YesPlayMusic stack (:8365 or temp port via BASE_URL)
set -euo pipefail
BASE="${BASE_URL:-http://100.109.89.37:8365}"

echo "=== Smoke test: $BASE ==="
code_root=$(curl -sS -o /dev/null -w "%{http_code}" --max-time 5 "$BASE/")
echo "[web] / => HTTP $code_root"
test "$code_root" = "200"

code_detail=$(curl -sS -o /dev/null -w "%{http_code}" --max-time 8 "$BASE/api/song/detail?ids=186016")
echo "[ncm-api] /api/song/detail?ids=186016 => HTTP $code_detail"
test "$code_detail" = "200"

code_album=$(curl -sS -o /dev/null -w "%{http_code}" --max-time 8 "$BASE/api/album/new?area=all&limit=5")
echo "[ncm-api] /api/album/new => HTTP $code_album"
test "$code_album" = "200"

for pair in "186016:晴天" "185811:青花瓷" "2096458223:锤子"; do
  id=${pair%%:*}; name=${pair#*:}
  res=$(curl -sS --max-time 15 -w "\n%{time_total}" "$BASE/api/song/url?id=$id&br=320000")
  elapsed=$(echo "$res" | tail -n1)
  body=$(echo "$res" | sed '$d')
  summary=$(echo "$body" | python3 -c "
import sys, json
d = json.load(sys.stdin)
item = (d.get('data') or [{}])[0]
print(f\"code={d.get('code')} br={item.get('br')} size={item.get('size')} src={item.get('sourceName') or item.get('sourceKey') or ('bili' if 'bili' in str(item.get('url')) else 'upstream')} hasUrl={bool(item.get('url'))}\")
")
  echo "[play] $name ($id) ${elapsed}s => $summary"
done

src_res=$(curl -sS --max-time 12 -w "\n%{time_total}" "$BASE/api/song/sources?id=186016&name=%E6%99%B4%E5%A4%A9&artist=%E5%91%A8%E6%9D%B0%E4%BC%A6")
src_elapsed=$(echo "$src_res" | tail -n1)
src_body=$(echo "$src_res" | sed '$d')
echo "[sources] elapsed=${src_elapsed}s"
echo "$src_body" | python3 -c "
import sys, json
d = json.load(sys.stdin)
for c in d.get('candidates', []):
    print(f\"  - [{c['key']}] avail={c['available']} | {c.get('note')}\")
"
echo "=== DONE ==="
