#!/usr/bin/env bash
# Red/green cases for no-pgrep-full.sh: D = must deny, A = must allow. Exit 1 on any mismatch.
H="$(dirname "$0")/no-pgrep-full.sh"; bad=0
while IFS=$'\t' read -r want c; do
  r=$(jq -n --arg c "$c" '{tool_name:"Bash",tool_input:{command:$c}}' | "$H" | jq -r '.hookSpecificOutput.permissionDecision')
  got=A; [ "$r" = deny ] && got=D
  [ "$got" = "$want" ] || { bad=$((bad+1)); echo "MISS want=$want got=$got: $c"; }
done <<'CASES'
D	pgrep -f ship
D	while pgrep -f "vite" >/dev/null; do sleep 1; done
D	until ! pgrep -f x; do sleep 2; done
D	pkill --full foo
D	pgrep -af node
D	pgrep -u jes -f x
D	echo a; pgrep -f x
D	true && pkill -f vite
D	X=$(pgrep -f vite)
D	nice -n 19 pkill -f vite
A	pgrep -x vite
A	pkill vite; ls -f
A	pkill vite
A	ls -f
A	echo hi
A	kill -0 123
A	git commit -m "never use pgrep -f in loops"
A	bd remember "wait by PID, not pkill -f"
CASES
echo "no-pgrep-full: $bad mismatches"; [ "$bad" -eq 0 ]
