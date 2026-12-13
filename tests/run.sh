#!/bin/bash
# Kleos test runner. Creates nothing inside the repo: logs go to $KLEOS_OUT (default /tmp/kleos-tests).
#
# Needs: node 18+ and playwright with a chromium browser (npm i -g playwright && npx playwright install chromium).
# Usage:
#   tests/run.sh                      every suite (page suites first, then the server suites)
#   tests/run.sh gate backup          only the named suites
#   KLEOS_HTML=/path/page.html tests/run.sh newfeat6    page suites on another copy of the page
#
# Page suites (newfeat ... smoke, rulesexport) open the HTML straight from disk.
# Server suites (gate, backup, concurrency, ratelimit_page, e2e, logarchive_api, quests_api, map_api, map_page, site_map) start a fake Supabase and the real
# worker/index.js on port 8787 and use ../app: run them one after the other, never at the same time.
# Known harmless line in the e2e log: "save failed: HTTP 503 paused" (the test pauses the fake server on purpose).
DIR="$(cd "$(dirname "$0")" && pwd)" || exit 1
export NODE_PATH="${NODE_PATH:-$(npm root -g)}"
OUT="${KLEOS_OUT:-/tmp/kleos-tests}"; mkdir -p "$OUT"
cd "$OUT" || exit 1   # the suites save their screenshots in the current folder: keep them out of the repo
LIST="${@:-newfeat newfeat2 newfeat3 newfeat4 newfeat5 newfeat6 fragforce perkscroll freq multiuse statuses recovery lists cfields a11y uilists qsearch mainbuild purse shardrm frag ab modal_gp tbl lc cre undo smoke rulesexport gate backup concurrency ratelimit_page e2e logarchive logarchive_api quests quests_api map_api map_page site_map tabs}"
bad=0
for t in $LIST; do
  timeout 600 node "$DIR/$t.js" > "$OUT/$t.log" 2>&1; rc=$?
  p=$(grep -c '^PASS' "$OUT/$t.log"); f=$(grep -c '^FAIL' "$OUT/$t.log")
  [ $rc -ne 0 ] || [ "$f" -ne 0 ] && bad=1
  printf '%-16s exit=%s pass=%s fail=%s | %s\n' "$t" "$rc" "$p" "$f" "$(tail -1 "$OUT/$t.log" | cut -c1-80)"
done
[ $bad -eq 0 ] && echo "ALL SUITES OK" || echo "SOME SUITES FAILED (logs in $OUT)"
exit $bad
