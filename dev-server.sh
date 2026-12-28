#!/usr/bin/env bash
# Installs dependencies when needed, then starts the development server.
# Extra arguments go to the server, for example: ./dev-server.sh --port 3000
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")"

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Node.js and npm are needed. Install Node 26, 24.11+ or 22.18+ from https://nodejs.org" >&2
  exit 1
fi

if ! node -e '
  const [major, minor] = process.versions.node.split(".").map(Number);
  const ok = major >= 26 || (major === 24 && minor >= 11) || (major === 22 && minor >= 18);
  process.exit(ok ? 0 : 1);
'; then
  echo "Node $(node -v) is not supported. Use Node 26 or newer, 24.11+ or 22.18+." >&2
  exit 1
fi

# npm writes this file at the end of a successful install.
installed="node_modules/.package-lock.json"
if [ ! -f "$installed" ] || [ package-lock.json -nt "$installed" ]; then
  echo "Installing dependencies..."
  npm ci
fi

exec npm run dev -- "$@"
