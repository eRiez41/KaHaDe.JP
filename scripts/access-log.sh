#!/usr/bin/env bash
# Pantau kunjungan app lewat ngrok secara realtime di terminal.
# Pemakaian: scripts/access-log.sh [/path/ke/backend.log]
set -euo pipefail

LOG_FILE="${1:-${TTS_BACKEND_LOG:-/tmp/tts-jpn-backend.log}}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [[ ! -f "$LOG_FILE" ]]; then
  echo "Log backend tidak ditemukan: $LOG_FILE" >&2
  echo "Pakai: $0 /path/ke/backend.log" >&2
  echo "Atau set TTS_BACKEND_LOG ke lokasi log backend." >&2
  exit 1
fi

echo "Memantau kunjungan realtime dari $LOG_FILE"
echo "Tekan Ctrl+C untuk berhenti."
echo

tail -n 0 -F "$LOG_FILE" | python3 -u "$SCRIPT_DIR/access-log.py"
