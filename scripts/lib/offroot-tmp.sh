# Temp files off the root filesystem (root sits near its free-space floor; an e2e sweep's Chromium profiles, vite and
# vitest scratch dipped it by ~2 GB). Sourced by the entry points (verify-bg, gate, full-suite, e2e-sweep, nightly-e2e):
#   . scripts/lib/offroot-tmp.sh; tt_offroot_tmp TAG; trap 'tt_tmp_cleanup' EXIT
# tt_offroot_tmp exports TMPDIR as a fresh per-run dir (mode 700) under TT_TMP_BASE (default /mnt/extended_storage/tmp),
# which node (os.tmpdir()), vitest, vite, tsx and Playwright's Chromium all read. A TMPDIR the caller already set is kept
# and never removed (so a nested entry point reuses its parent's dir). If the base is not writable nothing changes (the
# old behaviour: /tmp). tt_tmp_cleanup removes only the dir this shell made.
TT_TMP_OWN=
tt_offroot_tmp() {  # $1 a tag for the dir name (e.g. verify-<sha>)
  [ -n "${TMPDIR:-}" ] && return 0
  local base=${TT_TMP_BASE:-/mnt/extended_storage/tmp} d
  mkdir -p "$base" 2>/dev/null && [ -w "$base" ] || { echo "offroot-tmp: $base not writable; temp files stay in /tmp"; return 0; }
  d=$(mktemp -d "$base/tt-${1:-run}.XXXXXX" 2>/dev/null) || { echo "offroot-tmp: mktemp in $base failed; temp files stay in /tmp"; return 0; }
  chmod 700 "$d"
  TT_TMP_OWN=$d
  export TMPDIR=$d
}
tt_tmp_cleanup() {
  [ -n "$TT_TMP_OWN" ] && [ -d "$TT_TMP_OWN" ] && rm -rf -- "$TT_TMP_OWN"
  TT_TMP_OWN=
}
