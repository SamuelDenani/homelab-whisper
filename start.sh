#!/usr/bin/env bash
# Starts the Whisper (or runs the smoke) with the API key read from Bitwarden Secrets Manager.
# The access token is typed at every start and only lives in this process's memory.
#
#   ./start.sh          docker compose up -d
#   ./start.sh smoke    npm run smoke against the running server
set -euo pipefail
cd "$(dirname "$0")"

case "${1:-up}" in
  up) command='docker compose up -d' ;;
  smoke) command='npm run smoke' ;;
  *) echo "uso: ./start.sh [up|smoke]" >&2; exit 2 ;;
esac

# A value left in the terminal cannot pass for the key that came from Bitwarden.
unset WHISPER_API_KEY

read -rsp 'Token de acesso da conta de máquina "whisper": ' BWS_ACCESS_TOKEN
echo
export BWS_ACCESS_TOKEN

# bws drops BWS_ACCESS_TOKEN from the command's environment. Without the check, a missing secret
# would start the server with the old key from .env, or none.
exec bws run -- ": \"\${WHISPER_API_KEY:?falta no projeto do Bitwarden}\" && $command"
