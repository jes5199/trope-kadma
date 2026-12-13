#!/usr/bin/env bash
# PreToolUse hook (Bash): refuse pgrep/pkill run with -f / --full.
# A full-command-line match also matches the shell running it, so a waiter
# waits for itself and a pkill kills its own shell. Wait or kill by captured PID.
# Only fires where pgrep/pkill is in command position (start, after ; & | ( ` $(
# or a shell keyword / wrapper), so prose that merely mentions it is not blocked.
cmd=$(jq -r '.tool_input.command // empty')
pos='(^|[;&|(`]|\$\(|(^|[;&|(`[:space:]])(while|until|if|then|do|else|elif|!|time|nice|sudo|exec|watch|timeout)[[:space:]]+(-?[^[:space:];&|]+[[:space:]]+){0,3})'
re="${pos}[[:space:]]*(pgrep|pkill)[^;&|]*[[:space:]](-[[:alpha:]]*f[[:alpha:]]*|--full)([[:space:]]|\$)"
if printf '%s\n' "$cmd" | grep -Eq "$re"; then
  jq -n '{hookSpecificOutput:{hookEventName:"PreToolUse",permissionDecision:"deny",permissionDecisionReason:"pgrep/pkill with --full (-f) is banned in this repo: the pattern matches your own shell. Capture the PID when you start the job and wait or kill by it, e.g. `cmd & PID=$!; while kill -0 $PID 2>/dev/null; do sleep 5; done` or `kill $PID`; for a systemd unit use `systemctl --user is-active`; for ship.sh wait on its own exit or ~/.local/state/tt-ship/verify.txt."}}'
fi
exit 0
