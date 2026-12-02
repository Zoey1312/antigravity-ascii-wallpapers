#!/usr/bin/env bash
set -euo pipefail

ACTION="${1:-install}"
IDE_PATH="${2:-${ANTIGRAVITY_IDE_PATH:-}}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js 18 or newer is required, but 'node' was not found." >&2
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "Error: Node.js 18+ is required (found $(node -v))." >&2
  exit 1
fi

if [ -n "$IDE_PATH" ]; then
  node "$SCRIPT_DIR/manage-ide-wallpapers.cjs" "$ACTION" "$IDE_PATH"
else
  node "$SCRIPT_DIR/manage-ide-wallpapers.cjs" "$ACTION"
fi
