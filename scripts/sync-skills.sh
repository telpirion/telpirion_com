#!/usr/bin/env bash
set -euo pipefail

# Sync portable Agent Skills from a sibling telpirion/skills checkout into
# content/skills/ so telpirion.com serves them with zero runtime GitHub
# dependency, then regenerate llms.txt.
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
SKILLS_SRC="${1:-$(cd "$REPO_ROOT/../skills" && pwd)}"
SKILLS_DST="$REPO_ROOT/content/skills"

if [ ! -f "$SKILLS_SRC/scripts/validate_skills.mjs" ]; then
    echo "ERROR: expected telpirion/skills repo at $SKILLS_SRC" >&2
    exit 1
fi

node "$SKILLS_SRC/scripts/validate_skills.mjs"

rm -rf "$SKILLS_DST"
mkdir -p "$SKILLS_DST"
for dir in "$SKILLS_SRC"/*/; do
    base="$(basename "$dir")"
    case "$base" in
        .git|.github|node_modules|scripts) continue ;;
    esac
    cp -R "$dir" "$SKILLS_DST/$base"
done

(cd "$REPO_ROOT" && go run . -write-llms)
echo "Synced skills from $SKILLS_SRC to $SKILLS_DST and updated llms.txt."
