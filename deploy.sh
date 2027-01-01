#!/bin/bash
# Builds the committed site and puts it live at afiqnrzm.com.
set -euo pipefail
cd "$(dirname "$0")"
export XDG_RUNTIME_DIR=/run/user/$(id -u)
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first."; exit 1; }
root=~/sites/afiqnrzm.com
new=$root/releases/$(date +%Y%m%d-%H%M%S)-$(git rev-parse --short HEAD)
old=$(readlink "$root/current" || true)

NEXT_PUBLIC_SITE_URL=https://afiqnrzm.com npm run build
mkdir -p "$new"
cp -a .next/standalone/. "$new/"

start() {
  ln -sfn "$1" "$root/current"
  systemctl --user restart afiqnrzm-site
  for _ in $(seq 20); do
    curl -sf -o /dev/null http://127.0.0.1:3200/ && return 0
    sleep 0.5
  done
  return 1
}
if ! start "$new"; then
  echo "The new version did not start. Going back to the previous one."
  [ -n "$old" ] && start "$old"
  exit 1
fi
echo "Live: $(basename "$new")"
# Keep the five newest versions.
ls -1dt "$root"/releases/* | tail -n +6 | xargs -r rm -rf
