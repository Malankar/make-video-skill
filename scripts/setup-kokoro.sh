#!/bin/bash
# One-time setup for the Kokoro voice. Needs internet. Safe to run again.
# Builds a Python environment from the locked package list in ../kokoro/uv.lock (every package pinned, with
# hashes), downloads the Kokoro-82M model once, and checks that no pickle (.pt) model files arrived.
# Usage: bash ~/.claude/skills/make-video/scripts/setup-kokoro.sh
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)"
VENV="${KOKORO_VENV:-$HOME/.cache/make-video/kokoro-venv}"
MODEL="mlx-community/Kokoro-82M-bf16"
HUB="${HF_HOME:-$HOME/.cache/huggingface}/hub"

UV_PROJECT_ENVIRONMENT="$VENV" uv sync --locked --project "$DIR/kokoro"

TMP="$(mktemp -d)"
"$VENV/bin/mlx_audio.tts.generate" --model "$MODEL" --voice af_heart --lang_code a --text "Setup check." \
	--output_path "$TMP" --file_prefix check --audio_format wav --join_audio >/dev/null 2>&1
test -s "$TMP/check.wav" || { echo "Kokoro did not write a clip. Run the command above by hand to see why."; exit 1; }
rm -r "$TMP"

PT=$(find -L "$HUB/models--mlx-community--Kokoro-82M-bf16" -name '*.pt' | wc -l | tr -d ' ')
if [ "$PT" != "0" ]; then
	echo "Warning: $PT pickle (.pt) files were downloaded. Expected only .safetensors. Do not use until checked."
	exit 1
fi
echo "Kokoro is ready. Environment: $VENV"
