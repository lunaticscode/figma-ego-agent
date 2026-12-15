#!/bin/sh
# figma-ego-agent preflight for macOS. Read-only: it only checks, never installs.
# Usage: sh doctor.sh [FontFamily ...]   (default: Pretendard)
# Note: ego-browser writes its output to stderr, hence the 2>&1 below.
FAMILIES="${*:-Pretendard}"
ok=0; bad=0
pass() { echo "  OK   $1"; ok=$((ok+1)); }
fail() { echo "  FAIL $1"; [ -n "$2" ] && echo "       → $2"; bad=$((bad+1)); }

echo "[1] ego-browser command"
if command -v ego-browser >/dev/null 2>&1; then
  pass "$(command -v ego-browser) ($(ego-browser --version 2>&1 </dev/null | head -1))"
else
  fail "ego-browser not found" "Install Ego Lite from lite.ego.app and finish onboarding; then: export PATH=\"\$HOME/.local/bin:\$PATH\""
fi

echo "[2] ego-browser runtime"
# `nodejs -e` waits on stdin when stdin is an open non-terminal pipe (scripts, agents): close it with </dev/null
R=""; command -v ego-browser >/dev/null 2>&1 && R=$(ego-browser nodejs -e "console.log('ego-browser ready')" 2>&1 </dev/null)
if echo "$R" | grep -q "ego-browser ready"; then
  pass "ego-browser ready"
else
  fail "ego-browser nodejs did not answer" "Open the Ego Lite app, then retry"
fi

echo "[3] ego-browser skill for Claude Code"
if [ -f "$HOME/.claude/skills/ego-browser/SKILL.md" ]; then pass "~/.claude/skills/ego-browser"
else fail "~/.claude/skills/ego-browser/SKILL.md missing" "Finish Ego Lite onboarding (lite.ego.app), then restart Claude Code"; fi

echo "[4] Figma font helper (FigmaAgent) on 127.0.0.1:44950"
V=$(curl -s -m 5 -H "Origin: https://www.figma.com" http://127.0.0.1:44950/figma/version 2>/dev/null)
if echo "$V" | grep -q '"version"'; then pass "font helper $V"
else fail "no answer from the font helper" "Install the Figma font installer from figma.com/downloads (needs admin), or open the Figma desktop app"; fi

echo "[5] fonts visible to the font helper"
if echo "$V" | grep -q '"version"'; then
  LIST=$(curl -s -m 10 -H "Origin: https://www.figma.com" http://127.0.0.1:44950/figma/font-files 2>/dev/null)
  for F in $FAMILIES; do
    if echo "$LIST" | grep -q "\"family\":\"$F\""; then pass "$F"
    else fail "$F not found" "Install the $F font files (e.g. ~/Library/Fonts), then reload the Figma tab"; fi
  done
else echo "  SKIP (font helper not running)"; fi

echo
echo "Result: $ok OK, $bad FAIL"
[ "$bad" -eq 0 ]
