#!/usr/bin/env bash
set -euo pipefail

# Private phone preview for the current OIO checkout on Ian's Mac.
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
state_dir="${HOME}/.cache/oio-site"
plist="${state_dir}/review-preview.plist"
metadata="${state_dir}/review-preview.meta"
log_file="${state_dir}/review-preview.log"
label=com.oio.site.review-preview
service="gui/$(id -u)/$label"
local_port=4321
tailnet_port=8444

for dependency in tailscale jq curl lsof pnpm python3 launchctl plutil node; do
  command -v "$dependency" >/dev/null || { echo "Missing $dependency" >&2; exit 1; }
done

host=$(tailscale status --json | jq -r '.Self.DNSName // empty' | sed 's/\.$//')
[[ -n "$host" ]] || { echo 'Tailscale is not connected.' >&2; exit 1; }
url="https://${host}:${tailnet_port}/"
key="${host}:${tailnet_port}"

route() {
  tailscale serve status --json | jq -c --arg key "$key" '.Web[$key] // empty'
}

route_is_ours() {
  tailscale serve status --json | jq -e --arg key "$key" \
    '.Web[$key] as $r | $r != null and ($r | keys == ["Handlers"]) and
      ($r.Handlers | keys == ["/"]) and
      ($r.Handlers["/"] | keys == ["Proxy"]) and
      $r.Handlers["/"].Proxy == "http://127.0.0.1:4321"' >/dev/null
}

private_route() {
  if tailscale serve status --json | jq -e --arg key "$key" '.AllowFunnel[$key] == true' >/dev/null; then
    echo "Port $tailnet_port is public through Funnel; refusing to use it." >&2
    exit 1
  fi
}

loaded() {
  launchctl print "$service" >/dev/null 2>&1
}

managed_listener() {
  local job_pid listener_pids
  job_pid=$(launchctl print "$service" 2>/dev/null | sed -n 's/^[[:space:]]*pid = \([0-9][0-9]*\)$/\1/p' | head -n 1)
  listener_pids=$(lsof -tiTCP:$local_port -sTCP:LISTEN 2>/dev/null || true)
  [[ -n "$job_pid" && "$listener_pids" == "$job_pid" ]]
}

check_plist_owner() {
  [[ ! -f "$plist" ]] || [[ "$(plutil -extract WorkingDirectory raw -o - "$plist")" == "$root" ]] || {
    echo 'Another checkout owns the OIO preview service; stop it there first.' >&2; exit 1;
  }
}

case "${1:-}" in
  start)
    private_route
    check_plist_owner
    current_route=$(route)
    if [[ -n "$current_route" ]]; then
      route_is_ours && [[ -f "$plist" ]] || {
        echo "Port $tailnet_port has an existing route not owned by this preview; leaving it alone." >&2; exit 1;
      }
    elif tailscale serve status --json | jq -e --arg port "$tailnet_port" '.TCP[$port] != null' >/dev/null; then
      echo "Port $tailnet_port is occupied by another Tailscale service." >&2; exit 1
    fi
    if loaded && [[ -n "$(lsof -tiTCP:$local_port -sTCP:LISTEN 2>/dev/null || true)" ]]; then
      managed_listener || { echo "Local port $local_port is not owned by the OIO preview; leaving it alone." >&2; exit 1; }
    fi
    rm -f "$metadata"
    (cd "$root" && pnpm build)
    if ! loaded; then
      [[ -z "$(lsof -tiTCP:$local_port -sTCP:LISTEN 2>/dev/null || true)" ]] || {
        echo "Local port $local_port is already in use; leaving it alone." >&2; exit 1;
      }
      mkdir -p "$state_dir"
      python3 - "$plist" "$root" "$host" "$(command -v node)" "$log_file" <<'PY'
import plistlib
import sys

path, root, host, node, log = sys.argv[1:]
with open(path, 'wb') as file:
    plistlib.dump({
        'Label': 'com.oio.site.review-preview',
        'ProgramArguments': [node, root + '/node_modules/astro/bin/astro.mjs',
                             'preview', '--host', '127.0.0.1', '--port', '4321'],
        'WorkingDirectory': root,
        'EnvironmentVariables': {'__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS': host},
        'StandardOutPath': log,
        'StandardErrorPath': log,
        'RunAtLoad': True,
        'KeepAlive': True,
    }, file)
PY
      launchctl bootstrap "gui/$(id -u)" "$plist"
    else
      launchctl kickstart -k "$service"
    fi
    ready=false
    for _ in {1..30}; do
      if managed_listener && curl --noproxy '*' -fsS "http://127.0.0.1:$local_port/" -o /dev/null 2>&1; then ready=true; break; fi
      sleep 1
    done
    [[ "$ready" == true ]] || { echo "Managed preview did not own port $local_port; see $log_file" >&2; exit 1; }
    if [[ -z "$current_route" ]]; then
      tailscale serve --bg --https="$tailnet_port" "http://127.0.0.1:$local_port"
    fi
    private_route
    curl --noproxy '*' -fsS "$url" -o /dev/null
    revision=$(git -C "$root" rev-parse --short HEAD)
    if [[ -n "$(git -C "$root" status --porcelain)" ]]; then revision="${revision}+uncommitted"; fi
    printf '%s\n%s\n' "$root" "$revision" > "$metadata"
    echo "Review $(tail -n 1 "$metadata") at $url"
    ;;
  status)
    private_route
    if loaded && [[ -f "$metadata" ]]; then
      echo "Preview checkout: $(head -n 1 "$metadata")"
      echo "Built commit: $(tail -n 1 "$metadata")"
    else
      echo 'Local preview: stopped or build identity unavailable'
    fi
    echo "Tailnet route: $(route)"
    echo "URL: $url"
    ;;
  stop)
    private_route
    check_plist_owner
    current_route=$(route)
    if [[ -n "$current_route" ]]; then
      [[ -f "$plist" ]] && route_is_ours || {
        echo "Port $tailnet_port includes another or unowned route; leaving it alone." >&2; exit 1;
      }
      tailscale serve --https="$tailnet_port" off
    fi
    if loaded; then launchctl bootout "$service"; fi
    rm -f "$plist" "$metadata"
    echo 'OIO phone preview stopped.'
    ;;
  *) echo "Usage: $0 {start|status|stop}" >&2; exit 2 ;;
esac
