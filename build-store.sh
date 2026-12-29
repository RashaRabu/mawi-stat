#!/bin/bash
set -eu
cd "$(dirname "$0")"
source_dir=${1:-../Mawi-store}
for file in index.html leaderboard.html config.js navbar.css pricing.js skript.js style.css stats assets galery; do
  cp -R "$source_dir/$file" public/
done
