#!/usr/bin/env bash
# Installs Bastard Backgammon as a hardened systemd service.
#
# Usage: sudo scripts/install.sh [-b BINARY] [-p PORT] [-n] [-S] [-A]
#        sudo scripts/install.sh --uninstall
#   -b BINARY   server binary                       (default: ./bin/backgammon, see 'make build')
#   -p PORT     port written into a new /etc/backgammon/backgammon.json (default: 8080)
#   -n          do not enable/start the service
#   -S          skip the SELinux module
#   -A          skip the AppArmor profile
#   -h          this help
#
# What it does:
#   * creates the system user and group "backgammon"
#   * installs the binary to /usr/local/bin/backgammon (root owned, 0755)
#   * creates /etc/backgammon/backgammon.json (if absent) from configs/backgammon.json
#     with data-dir /var/lib/backgammon and listen 127.0.0.1, plus /etc/backgammon/tls
#   * creates /var/lib/backgammon (backgammon:backgammon, 0700)
#   * installs deploy/systemd/* (service + certificate reload path unit)
#   * loads the SELinux module (SELinux enabled and policy devel files present)
#     or the AppArmor profile (AppArmor enabled)
#   * enables and starts backgammon.service
# Configuration and data are kept on --uninstall.
set -euo pipefail

usage() { sed -n '2,24p' "$0" | sed 's/^# \{0,1\}//'; }

root=$(cd "$(dirname "$0")/.." && pwd)
units=(backgammon.service backgammon-certs-reload.path backgammon-certs-reload.service)

if [ "${1:-}" = "--uninstall" ]; then
  [ "$(id -u)" -eq 0 ] || { echo "run as root (sudo)" >&2; exit 1; }
  systemctl disable --now backgammon.service backgammon-certs-reload.path 2>/dev/null || true
  for u in "${units[@]}"; do rm -f "/etc/systemd/system/$u"; done
  systemctl daemon-reload
  rm -f /usr/local/bin/backgammon
  rm -rf /usr/local/share/doc/backgammon
  if command -v semodule >/dev/null && grep -qw backgammon < <(semodule -l 2>/dev/null); then semodule -r backgammon || true; fi
  if [ -f /etc/apparmor.d/usr.local.bin.backgammon ]; then
    apparmor_parser -R /etc/apparmor.d/usr.local.bin.backgammon 2>/dev/null || true
    rm -f /etc/apparmor.d/usr.local.bin.backgammon
  fi
  echo "Uninstalled. Configuration (/etc/backgammon) and data (/var/lib/backgammon) were kept."
  exit 0
fi

bin=$root/bin/backgammon port=8080 start=1 selinux=1 apparmor=1
while getopts "b:p:nSAh" o; do
  case "$o" in
    b) bin=$OPTARG ;;
    p) port=$OPTARG ;;
    n) start=0 ;;
    S) selinux=0 ;;
    A) apparmor=0 ;;
    h) usage; exit 0 ;;
    *) usage >&2; exit 1 ;;
  esac
done
shift $((OPTIND - 1))
[ $# -eq 0 ] || { echo "unexpected argument: $1" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || { echo "run as root (sudo)" >&2; exit 1; }
[ -x "$bin" ] || { echo "binary $bin not found; run 'make build' first" >&2; exit 1; }
[[ "$port" =~ ^[0-9]+$ ]] && [ "$port" -ge 1 ] && [ "$port" -le 65535 ] || { echo "invalid port: $port" >&2; exit 1; }
command -v systemctl >/dev/null || { echo "systemd is required" >&2; exit 1; }

if ! getent group backgammon >/dev/null; then groupadd --system backgammon; fi
if ! id backgammon >/dev/null 2>&1; then
  useradd --system --gid backgammon --no-create-home --home-dir /var/lib/backgammon \
    --shell "$(command -v nologin || echo /bin/false)" --comment "Bastard Backgammon" backgammon
  echo "created system user backgammon"
fi

install -o root -g root -m 0755 "$bin" /usr/local/bin/backgammon
install -d -o root -g root -m 0755 /usr/local/share/doc/backgammon
for f in INSTALL.md SECURITY.md; do
  [ -f "$root/docs/$f" ] && install -m 0644 "$root/docs/$f" /usr/local/share/doc/backgammon/
done

install -d -o root -g backgammon -m 0750 /etc/backgammon
install -d -o root -g backgammon -m 0750 /etc/backgammon/tls
install -d -o backgammon -g backgammon -m 0700 /var/lib/backgammon
for f in /etc/backgammon/tls/*.pem; do
  [ -e "$f" ] || continue
  chown root:backgammon "$f"
  case "$f" in */ca.pem|*/fullchain.pem) chmod 0644 "$f" ;; *) chmod 0640 "$f" ;; esac
done
if [ ! -f /etc/backgammon/backgammon.json ]; then
  # the example config with production paths; TLS stays off until certificates exist
  /usr/local/bin/backgammon -config "$root/configs/backgammon.json" -data-dir /var/lib/backgammon \
    -listen 127.0.0.1 -port "$port" -tls-cert "" -tls-key "" -http-redirect-port 0 -acme-webroot "" \
    -web-dir "" -print-config > /etc/backgammon/backgammon.json.new
  chown root:backgammon /etc/backgammon/backgammon.json.new
  chmod 0640 /etc/backgammon/backgammon.json.new
  mv /etc/backgammon/backgammon.json.new /etc/backgammon/backgammon.json
  echo "created /etc/backgammon/backgammon.json"
fi
setpriv=()
command -v setpriv >/dev/null && setpriv=(setpriv --reuid=backgammon --regid=backgammon --init-groups --)
"${setpriv[@]}" /usr/local/bin/backgammon -config /etc/backgammon/backgammon.json -check-config

for u in "${units[@]}"; do install -m 0644 "$root/deploy/systemd/$u" "/etc/systemd/system/$u"; done

if [ "$selinux" -eq 1 ] && command -v selinuxenabled >/dev/null && selinuxenabled; then
  if [ -f /usr/share/selinux/devel/Makefile ]; then
    "$root/deploy/selinux/build.sh" "$port"
  else
    echo "SELinux is enabled but selinux-policy-devel is missing; backgammon runs without its own SELinux domain." >&2
  fi
elif [ "$apparmor" -eq 1 ] && [ -d /sys/kernel/security/apparmor ] && command -v apparmor_parser >/dev/null; then
  install -m 0644 "$root/deploy/apparmor/usr.local.bin.backgammon" /etc/apparmor.d/usr.local.bin.backgammon
  apparmor_parser -r /etc/apparmor.d/usr.local.bin.backgammon
  echo "AppArmor profile loaded (backgammon)"
fi

systemctl daemon-reload
if [ "$start" -eq 1 ]; then
  systemctl enable backgammon.service
  systemctl restart backgammon.service
  if [ -f /etc/backgammon/tls/fullchain.pem ]; then systemctl enable --now backgammon-certs-reload.path; fi
  systemctl --no-pager status backgammon.service | head -5 || true
fi
cat <<MSG

Installed. Next steps:
  * edit /etc/backgammon/backgammon.json and: systemctl restart backgammon
  * HTTPS: scripts/gen-selfsigned-cert.sh -o /etc/backgammon/tls -g backgammon
           or scripts/letsencrypt.sh -d your.host.name
  * security exposure report: systemd-analyze security backgammon.service
  * logs: journalctl -u backgammon -f
MSG
