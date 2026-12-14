#!/bin/bash
# Creates a video project folder from the templates.
# Usage: bash ~/.claude/skills/make-video/scripts/new-project.sh <folder> <name> [brief.md]
#   <folder>  e.g. ~/Desktop/spanish-cache-video   (must not exist yet, or be empty)
#   <name>    file name base for the output, e.g. spanish-translation-cache
set -euo pipefail
DIR="$1"; NAME="$2"; BRIEF="${3:-}"
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
if [ -d "$DIR" ] && [ -n "$(ls -A "$DIR")" ]; then echo "Folder $DIR is not empty; pick another." >&2; exit 1; fi
mkdir -p "$DIR/voice-capture"
cp "$SKILL/templates/slides.cjs" "$SKILL/templates/narration.json" "$DIR/"
printf '{\n "name": "%s"\n}\n' "$NAME" > "$DIR/video.json"
[ -n "$BRIEF" ] && cp "$BRIEF" "$DIR/brief.md"
echo "Created $DIR"; ls "$DIR"
