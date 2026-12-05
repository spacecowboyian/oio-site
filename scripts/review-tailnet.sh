#!/usr/bin/env bash
set -euo pipefail

# Private phone preview for the current OIO checkout on Ian's Mac.
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
state_dir="${HOME}/.cache/oio-site"
plist="${state_dir}/review-preview.plist"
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
  tailscale serve status --json | jq -r --arg key "$key" '.Web[$key].Handlers["/"].Proxy // empty'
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
    [[ -z "$current_route" || "$current_route" == "http://127.0.0.1:$local_port" ]] || {
      echo "Port $tailnet_port already serves $current_route; leaving it alone." >&2; exit 1;
    }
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
      if curl --noproxy '*' -fsS "http://127.0.0.1:$local_port/" -o /dev/null 2>&1; then ready=true; break; fi
      sleep 1
    done
    [[ "$ready" == true ]] || { echo "Preview did not start; see $log_file" >&2; exit 1; }
    if [[ -z "$current_route" ]]; then
      tailscale serve --bg --https="$tailnet_port" "http://127.0.0.1:$local_port"
    fi
    private_route
    curl --noproxy '*' -fsS "$url" -o /dev/null
    echo "Review $(git -C "$root" rev-parse --short HEAD) at $url"
    ;;
  status)
    private_route
    echo "Checkout: $root"
    echo "Commit: $(git -C "$root" rev-parse --short HEAD)"
    echo "Tailnet route: $(route)"
    if loaded; then echo 'Local preview: managed by launchd'; else echo 'Local preview: stopped'; fi
    echo "URL: $url"
    ;;
  stop)
    private_route
    check_plist_owner
    current_route=$(route)
    [[ -z "$current_route" || "$current_route" == "http://127.0.0.1:$local_port" ]] || {
      echo "Port $tailnet_port serves another target; leaving it alone." >&2; exit 1;
    }
    if [[ -n "$current_route" ]]; then tailscale serve --https="$tailnet_port" off; fi
    if loaded; then launchctl bootout "$service"; fi
    rm -f "$plist"
    echo 'OIO phone preview stopped.'
    ;;
  *) echo "Usage: $0 {start|status|stop}" >&2; exit 2 ;;
esac
