#!/usr/bin/env bash
# verify-vps.sh — Validates VPS configuration after Hostinger setup
# Usage: ssh root@<vps-ip> 'bash -s' < verify-vps.sh

set -euo pipefail

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

pass() { echo -e "${GREEN}[PASS]${NC} $1"; }
fail() { echo -e "${RED}[FAIL]${NC} $1"; FAILURES=$((FAILURES + 1)); }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }

FAILURES=0

echo "============================================"
echo "  Hostinger VPS Configuration Review"
echo "============================================"
echo ""

# ── System Info ──────────────────────────────────────────────────────
echo "--- System Information ---"
echo "Hostname : $(hostname)"
echo "OS       : $(cat /etc/os-release 2>/dev/null | grep PRETTY_NAME | cut -d= -f2 | tr -d '"')"
echo "Kernel   : $(uname -r)"
echo "Uptime   : $(uptime -p 2>/dev/null || uptime)"
echo ""

# ── Resources ────────────────────────────────────────────────────────
echo "--- Resources ---"
echo "CPU cores: $(nproc)"
echo "RAM total: $(free -h | awk '/Mem:/ {print $2}')"
echo "Disk     : $(df -h / | awk 'NR==2 {print $2 " total, " $4 " available"}')"
echo ""

# ── Network ──────────────────────────────────────────────────────────
echo "--- Network ---"
PUBLIC_IP=$(curl -s --connect-timeout 5 ifconfig.me 2>/dev/null || echo "unavailable")
echo "Public IP: ${PUBLIC_IP}"

if [ "$PUBLIC_IP" != "unavailable" ]; then
  pass "External network connectivity"
else
  fail "Cannot reach external network"
fi
echo ""

# ── SSH Configuration ────────────────────────────────────────────────
echo "--- SSH Security ---"
SSHD_CONFIG="/etc/ssh/sshd_config"
if [ -f "$SSHD_CONFIG" ]; then
  ROOT_LOGIN=$(grep -i "^PermitRootLogin" "$SSHD_CONFIG" 2>/dev/null | awk '{print $2}')
  PASS_AUTH=$(grep -i "^PasswordAuthentication" "$SSHD_CONFIG" 2>/dev/null | awk '{print $2}')

  if [ "$ROOT_LOGIN" = "no" ] || [ "$ROOT_LOGIN" = "prohibit-password" ]; then
    pass "Root login restricted ($ROOT_LOGIN)"
  else
    warn "Root login is: ${ROOT_LOGIN:-not explicitly set (default: yes)}"
  fi

  if [ "$PASS_AUTH" = "no" ]; then
    pass "Password authentication disabled (key-only)"
  else
    warn "Password authentication: ${PASS_AUTH:-not explicitly set}"
  fi
else
  fail "SSH config not found at $SSHD_CONFIG"
fi
echo ""

# ── Firewall ─────────────────────────────────────────────────────────
echo "--- Firewall ---"
if command -v ufw &>/dev/null; then
  UFW_STATUS=$(ufw status 2>/dev/null | head -1)
  echo "UFW: $UFW_STATUS"
  if echo "$UFW_STATUS" | grep -q "active"; then
    pass "UFW firewall is active"
  else
    warn "UFW is installed but not active"
  fi
elif command -v iptables &>/dev/null; then
  RULES=$(iptables -L -n 2>/dev/null | wc -l)
  if [ "$RULES" -gt 8 ]; then
    pass "iptables has custom rules ($RULES lines)"
  else
    warn "iptables has minimal rules — may need configuration"
  fi
else
  fail "No firewall tool found (ufw or iptables)"
fi
echo ""

# ── Docker ───────────────────────────────────────────────────────────
echo "--- Docker ---"
if command -v docker &>/dev/null; then
  pass "Docker installed: $(docker --version 2>/dev/null)"
  if systemctl is-active --quiet docker 2>/dev/null; then
    pass "Docker service is running"
  else
    fail "Docker service is not running"
  fi
else
  warn "Docker is not installed"
fi
echo ""

# ── Node.js ──────────────────────────────────────────────────────────
echo "--- Node.js ---"
if command -v node &>/dev/null; then
  NODE_VER=$(node --version)
  pass "Node.js installed: $NODE_VER"
  MAJOR_VER=$(echo "$NODE_VER" | sed 's/v//' | cut -d. -f1)
  if [ "$MAJOR_VER" -ge 22 ]; then
    pass "Node.js version >= 22 (required for OpenClaw)"
  else
    warn "Node.js $NODE_VER — OpenClaw requires >= 22"
  fi
else
  warn "Node.js is not installed"
fi
echo ""

# ── OpenClaw ─────────────────────────────────────────────────────────
echo "--- OpenClaw ---"
if command -v openclaw &>/dev/null; then
  pass "OpenClaw is installed"
  openclaw --version 2>/dev/null && true
  if openclaw status 2>/dev/null | grep -qi "running"; then
    pass "OpenClaw gateway is running"
  else
    warn "OpenClaw gateway is not running"
  fi
else
  warn "OpenClaw is not installed yet"
fi
echo ""

# ── Listening Ports ──────────────────────────────────────────────────
echo "--- Listening Ports ---"
if command -v ss &>/dev/null; then
  ss -tlnp 2>/dev/null | head -20
else
  netstat -tlnp 2>/dev/null | head -20
fi
echo ""

# ── Summary ──────────────────────────────────────────────────────────
echo "============================================"
if [ "$FAILURES" -eq 0 ]; then
  echo -e "${GREEN}All checks passed!${NC}"
else
  echo -e "${RED}${FAILURES} check(s) failed.${NC} Review the output above."
fi
echo "============================================"
exit $FAILURES
