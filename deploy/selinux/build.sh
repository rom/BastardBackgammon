#!/usr/bin/env bash
# Builds and installs the Bastard Backgammon SELinux policy module, labels the
# game port and the installed files. Requires selinux-policy-devel
# (Fedora/RHEL) or selinux-policy-dev (Debian).
#
# Usage: sudo deploy/selinux/build.sh [PORTS]
#   PORTS  port or range of the game (default 8080). Ports 80/443 are
#          already http_port_t, which the module allows as well.
set -euo pipefail
cd "$(dirname "$0")"

if [ "${1:-}" = "-h" ]; then sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'; exit 0; fi
if ! command -v make >/dev/null || [ ! -f /usr/share/selinux/devel/Makefile ]; then
  echo "error: SELinux policy development files not found (install selinux-policy-devel)" >&2
  exit 1
fi
ports=${1:-8080}
[[ "$ports" =~ ^[0-9]+(-[0-9]+)?$ ]] || { echo "invalid port or range: $ports" >&2; exit 1; }

make -f /usr/share/selinux/devel/Makefile backgammon.pp
semodule -i backgammon.pp
if [ "$ports" != 80 ] && [ "$ports" != 443 ]; then
  semanage port -a -t backgammon_port_t -p tcp "$ports" 2>/dev/null ||
    semanage port -m -t backgammon_port_t -p tcp "$ports"
fi

for path in /usr/local/bin/backgammon /etc/backgammon /var/lib/backgammon /var/lib/private/backgammon /var/lib/backgammon-acme; do
  if [ -e "$path" ]; then restorecon -RF "$path"; fi
done
echo "SELinux module installed. Check with:"
echo "  semodule -l | grep backgammon"
echo "  ps -eZ | grep backgammon_t"
echo "  ausearch -m AVC -ts recent | grep backgammon     (denials)"
