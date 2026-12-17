#!/bin/sh
# Run sh deploy.sh --dry-run to check the upload without publishing.
set -eu
cd "$(dirname "$0")"

case "$*" in
  ""|--dry-run) ;;
  *) echo "Usage: $0 [--dry-run]" >&2; exit 2 ;;
esac

npm run check

# Only publish the self-contained game, never the repository or local files.
assets=$(mktemp -d)
trap 'rm -rf "$assets"' EXIT
cp index.html "$assets/index.html"

# Keep the existing workers.dev URL and dashboard-managed custom domain.
if command -v wrangler >/dev/null 2>&1; then
  set -- wrangler deploy "$@"
else
  set -- npx --yes wrangler@4.173.1 deploy "$@"
fi
"$@" --name chalkboard-cannons \
  --compatibility-date 2026-12-17 --assets "$assets"
