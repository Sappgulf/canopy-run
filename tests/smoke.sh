#!/usr/bin/env bash
set -euo pipefail

repo_dir="$(cd "$(dirname "$0")/.." && pwd)"
port="${CANOPY_RUN_TEST_PORT:-5184}"
client_path="${WEB_GAME_CLIENT_PATH:-/Users/austinbeatty/.codex/skills/develop-web-game/scripts/web_game_playwright_client.js}"
output_dir="$repo_dir/output/web-game/repo-smoke"
server_log="${TMPDIR:-/tmp}/canopy-run-http-${port}.log"

if [[ ! -f "$client_path" ]]; then
  echo "Playwright client not found at $client_path" >&2
  echo "Set WEB_GAME_CLIENT_PATH to the bundled web-game client path." >&2
  exit 1
fi

mkdir -p "$output_dir"
python3 -m http.server "$port" --bind 127.0.0.1 --directory "$repo_dir" >"$server_log" 2>&1 &
server_pid=$!
cleanup() {
  kill "$server_pid" 2>/dev/null || true
}
trap cleanup EXIT

sleep 1
node "$client_path" \
  --url "http://127.0.0.1:${port}" \
  --actions-file "$repo_dir/tests/playtest-actions.json" \
  --iterations 1 \
  --pause-ms 1200 \
  --screenshot-dir "$output_dir"

echo "Canopy Run smoke test passed: $output_dir"
