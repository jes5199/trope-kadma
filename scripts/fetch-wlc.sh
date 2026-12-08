#!/usr/bin/env bash
# Fetch public-domain WLC (OpenScriptures morphhb) book XML into local/wlc/ (gitignored).
# Anonymous GETs of public files; nothing from this project is sent anywhere.
#
# Usage: scripts/fetch-wlc.sh            # Task 6 set: Gen Exod Esth Ps Isa
#        scripts/fetch-wlc.sh all        # every book TropeTrainer's readings.jsonl covers
#        scripts/fetch-wlc.sh Gen Lev    # explicit OSHB book names
set -euo pipefail
cd "$(dirname "$0")/.."
DEST=local/wlc
BASE=https://raw.githubusercontent.com/openscriptures/morphhb/master/wlc

# Refuse to run with less than 1 GB free in $HOME (the files total a few tens of MB).
avail_kb=$(df -Pk "$HOME" | awk 'NR==2 {print $4}')
if [ "${avail_kb:-0}" -lt 1048576 ]; then
  echo "fetch-wlc: under 1 GB free in \$HOME (${avail_kb} KB); aborting" >&2
  exit 1
fi

TASK6=(Gen Exod Esth Ps Isa)
# OSHB names for the 30 real books in readings.jsonl (cls is a combined set, no OSHB file).
ALL=(Gen Exod Lev Num Deut Josh Judg 1Sam 2Sam 1Kgs 2Kgs Isa Jer Ezek Hos Joel Amos Obad Jonah
     Mic Hab Zech Mal Ps Song Ruth Lam Eccl Esth Neh)

if [ $# -eq 0 ]; then books=("${TASK6[@]}")
elif [ "$1" = all ]; then books=("${ALL[@]}")
else books=("$@"); fi

mkdir -p "$DEST"
for b in "${books[@]}"; do
  out="$DEST/$b.xml"
  if [ -s "$out" ]; then echo "have $out"; continue; fi
  curl -fsSL --retry 3 -o "$out.part" "$BASE/$b.xml"
  # Verify it is OSIS XML with verses, not an error page.
  if ! grep -q '<verse osisID=' "$out.part"; then
    echo "fetch-wlc: $b.xml has no <verse> elements; refusing it" >&2
    rm -f "$out.part"; exit 1
  fi
  mv "$out.part" "$out"
  echo "got $out ($(wc -c < "$out") bytes)"
done
