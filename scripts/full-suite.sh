#!/usr/bin/env bash
# The merge gate (tt-kj1): the full vitest suite, at nice 19, full output in a log. Exits non-zero when vitest does OR
# the log reports any error (an "Unhandled Error", or an "Errors  N" summary line): vitest's own exit code was once hidden
# behind a pipe, and an unhandled RPC timeout passed every test while the run exited 1.
#   scripts/full-suite.sh [LOG] [vitest args / test paths...]
set -u
LOG=${1:-/tmp/full-suite.log}
[ $# -gt 0 ] && shift
mkdir -p "$(dirname "$LOG")"
cd "$(dirname "$0")/.."
. scripts/lib/offroot-tmp.sh   # temp files off root unless the caller set TMPDIR
tt_offroot_tmp "suite-$$"
trap 'tt_tmp_cleanup' EXIT
trap 'exit 143' TERM INT
TIMEF=$(mktemp)
/usr/bin/time -o "$TIMEF" -f '%M' nice -n 19 npx vitest run --testTimeout=60000 "$@" > "$LOG" 2>&1
code=$?
rss=$(tail -1 "$TIMEF"); rm -f "$TIMEF"
grep -E '^ *(Test Files|Tests|Errors|Duration) ' "$LOG"
grep -E '^\[loop-watch\]' "$LOG"
echo "peak RSS: $((rss / 1024)) MB (largest single process)"
bad=0
# Merge-conflict markers committed into tracked files (2026-12-05: a merge committed them into scripts/data-coverage.ts).
markers=$(git grep -nE '^(<<<<<<<|>>>>>>>)( |$)' -- src tests scripts docs public tools ':!scripts/full-suite.sh' 2>/dev/null | head -5)
if [ -n "$markers" ]; then echo "GATE: merge-conflict markers in tracked files:"; echo "$markers"; bad=1; fi
# The data-coverage audit (docs/DATA-COVERAGE.md): every item it calls UNUSED must still be unread. It went red on main with
# b33 (2026-12-05) and nobody saw it, because no gate ran it.
if ! TT_DATA_DIR=${TT_DATA_DIR:-\$TT_DATA_DIR} nice -n 19 npx tsx scripts/data-coverage.ts --check > "$LOG.coverage" 2>&1; then
  echo "GATE: data-coverage --check failed (see $LOG.coverage):"; grep -E '^FAIL' "$LOG.coverage" | head -5; bad=1; fi
if grep -qE 'Unhandled Error|Errors  ' "$LOG"; then echo "GATE: the log reports an error (see $LOG)"; bad=1; fi
if [ "$code" -ne 0 ]; then echo "GATE: vitest exited $code"; bad=1; fi
if [ ! -s "$LOG" ] || ! grep -qE '^ *Test Files ' "$LOG"; then echo "GATE: no summary in $LOG (vitest never ran or died)"; bad=1; fi
[ "$bad" -eq 0 ] && echo "GATE: green (log $LOG)" || echo "GATE: RED"
exit $(( bad ? (code ? code : 1) : 0 ))
