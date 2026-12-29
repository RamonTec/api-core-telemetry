#!/usr/bin/env bash
# Copies the canonical SDD commands and skills (docs/sdd/) to each agent's folders.
#   docs/sdd/commands -> .claude/commands, .agents/workflows
#   docs/sdd/skills   -> .claude/skills,   .agents/skills
# Non-destructive since the Spec Kit pilot (2026-12-29): destinations can hold
# files this script does not own (e.g. .agents/skills/speckit-* installed by
# `specify`). Sync refreshes only the entries present in the source, and --check
# verifies only those. Removing an entry from the source no longer deletes its
# copy — clean it from the destinations manually if that ever happens.
# Usage: scripts/sync-agent-commands.sh [--check]
set -euo pipefail
cd "$(dirname "$0")/.."

PAIRS=(
  "docs/sdd/commands:.claude/commands"
  "docs/sdd/commands:.agents/workflows"
  "docs/sdd/skills:.claude/skills"
  "docs/sdd/skills:.agents/skills"
)

if [[ "${1:-}" == "--check" ]]; then
  status=0
  for p in "${PAIRS[@]}"; do
    src=${p%%:*} dst=${p#*:}
    for entry in "$src"/*; do
      [[ -e "$entry" ]] || continue
      name=$(basename "$entry")
      if [[ ! -e "$dst/$name" ]] || ! diff -r "$entry" "$dst/$name" >/dev/null 2>&1; then
        echo "SDD out of sync: $dst/$name — run pnpm sdd:sync" >&2
        status=1
      fi
    done
  done
  exit $status
fi

for p in "${PAIRS[@]}"; do
  src=${p%%:*} dst=${p#*:}
  mkdir -p "$dst"
  for entry in "$src"/*; do
    [[ -e "$entry" ]] || continue
    rm -rf "$dst/$(basename "$entry")"
    cp -R "$entry" "$dst/"
  done
done
echo "Synced SDD commands and skills (foreign files in destinations preserved)"
