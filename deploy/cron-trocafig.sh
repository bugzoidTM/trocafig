#!/bin/sh
# Cron diário do TrocaFig (roda na VPS, independe do PC): relatório do
# "agente CEO" por e-mail, com feedbacks e erros do serviço nas últimas 24h.
# Instalar no crontab (TZ do servidor = America/Sao_Paulo):
#   30 7 * * * /root/trocafig-api/cron-trocafig.sh >> /root/trocafig-api/cron.log 2>&1
set -eu

AID="$(docker ps -q -f name=trocafig-api | head -n1)"
[ -n "$AID" ] || { echo "$(date -Is) container trocafig-api não encontrado"; exit 1; }

# Erros da API nas últimas 24h (console.error sai no stderr do CLI — 2>&1
# mescla em vez de descartar; ignorando ruído comum)
ERR_LINES="$(docker service logs trocafig-api_trocafig-api --since 24h 2>&1 \
  | grep -iE 'error|exception|fatal|unhandled' \
  | grep -viE 'no error' || true)"
ERR_COUNT="$(printf '%s' "$ERR_LINES" | grep -c . || true)"
ERR_SAMPLE="$(printf '%s' "$ERR_LINES" | tail -n 8)"

echo "$(date -Is) ceo-report:"
docker exec \
  -e ERR_COUNT="${ERR_COUNT:-0}" \
  -e ERR_SAMPLE="$ERR_SAMPLE" \
  "$AID" node src/ceo-report.js
