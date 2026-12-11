#!/bin/sh
# Records the Pro self-play dataset in batches of 5000 games (each batch's files are complete when it ends).
# Usage: sh ai/record_batches.sh <first batch> <last batch> [workers]
cd "$(dirname "$0")/.."
W=${3:-10}
for b in $(seq "$1" "$2"); do
  PRO_MS=${PRO_MS:-20} node ai/record_pro.js --games 5000 --from $((b * 5000)) --workers "$W" --out ai/data/pro
done
