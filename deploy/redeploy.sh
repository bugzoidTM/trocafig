#!/usr/bin/env bash
# Redeploy do TrocaFig na VPS (Docker Swarm + Traefik): frontend + backend.
# Uso: bash deploy/redeploy.sh [front|api|all]   (default: all)
set -euo pipefail

TARGET="${1:-all}"
HOST="root@147.93.116.186"
KEY="$HOME/.ssh/trocafig_deploy"
SSH="ssh -i $KEY -o BatchMode=yes -o ConnectTimeout=30 $HOST"
SCP="scp -i $KEY -o BatchMode=yes -o ConnectTimeout=30"

# raiz do projeto (pasta acima de deploy/)
cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

deploy_front() {
  echo "==> [front] build"
  npm run build
  echo "==> [front] empacotando"
  rm -rf deploy/bundle && mkdir -p deploy/bundle
  cp deploy/Dockerfile deploy/nginx.conf deploy/trocafig-stack.yml deploy/bundle/
  cp -r dist deploy/bundle/dist
  tar -czf deploy/trocafig-bundle.tgz -C deploy/bundle .
  echo "==> [front] enviando + build da imagem + update"
  $SSH "mkdir -p /root/trocafig && rm -rf /root/trocafig/*"
  $SCP deploy/trocafig-bundle.tgz "$HOST:/root/trocafig/"
  $SSH "set -e; cd /root/trocafig; tar -xzf trocafig-bundle.tgz; rm -f trocafig-bundle.tgz; \
    docker build -t trocafig:local . ; \
    if docker service inspect trocafig_trocafig >/dev/null 2>&1; then \
      docker service update --image trocafig:local --force --detach=true trocafig_trocafig >/dev/null && echo 'front atualizado'; \
    else \
      docker stack deploy -c trocafig-stack.yml trocafig && echo 'front criado'; \
    fi"
}

deploy_api() {
  echo "==> [api] empacotando"
  rm -f deploy/trocafig-api-bundle.tgz
  tar -czf deploy/trocafig-api-bundle.tgz -C server --exclude=node_modules --exclude=secrets.env \
    Dockerfile .dockerignore package.json schema.sql src
  echo "==> [api] enviando + build da imagem + update"
  $SSH "mkdir -p /root/trocafig-api"
  $SCP deploy/trocafig-api-bundle.tgz "$HOST:/root/trocafig-api/"
  $SCP deploy/trocafig-api-stack.yml "$HOST:/root/trocafig-api/"
  $SSH "set -e; cd /root/trocafig-api; tar -xzf trocafig-api-bundle.tgz; rm -f trocafig-api-bundle.tgz; \
    docker build -t trocafig-api:local . ; \
    set -a; . ./secrets.env; set +a; \
    if docker service inspect trocafig-api_trocafig-api >/dev/null 2>&1; then \
      docker service update --image trocafig-api:local --force --detach=true trocafig-api_trocafig-api >/dev/null && echo 'api atualizado'; \
    else \
      docker stack deploy -c trocafig-api-stack.yml trocafig-api && echo 'api criado'; \
    fi"
}

case "$TARGET" in
  front) deploy_front ;;
  api)   deploy_api ;;
  all)   deploy_front; deploy_api ;;
  *) echo "alvo inválido: $TARGET (use front|api|all)"; exit 1 ;;
esac

echo "==> Concluído: https://trocafig.nutef.com"
