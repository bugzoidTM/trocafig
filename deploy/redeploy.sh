#!/usr/bin/env bash
# Redeploy do TrocaFig na VPS (Docker Swarm + Traefik).
# Uso: bash deploy/redeploy.sh   (a partir de qualquer lugar)
set -euo pipefail

HOST="root@147.93.116.186"
KEY="$HOME/.ssh/trocafig_deploy"
REMOTE_DIR="/root/trocafig"
SSH="ssh -i $KEY -o BatchMode=yes -o ConnectTimeout=30 $HOST"

# raiz do projeto (pasta acima de deploy/)
cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "==> [1/4] Build de produção"
npm run build

echo "==> [2/4] Empacotando bundle"
rm -rf deploy/bundle && mkdir -p deploy/bundle
cp deploy/Dockerfile deploy/nginx.conf deploy/trocafig-stack.yml deploy/bundle/
cp -r dist deploy/bundle/dist
tar -czf deploy/trocafig-bundle.tgz -C deploy/bundle .

echo "==> [3/4] Enviando para a VPS"
$SSH "mkdir -p $REMOTE_DIR && rm -rf $REMOTE_DIR/*"
scp -i "$KEY" -o BatchMode=yes deploy/trocafig-bundle.tgz "$HOST:$REMOTE_DIR/"

echo "==> [4/4] Build da imagem + atualização do serviço no Swarm"
$SSH "set -e; cd $REMOTE_DIR; tar -xzf trocafig-bundle.tgz; rm -f trocafig-bundle.tgz; \
  docker build -t trocafig:local . ; \
  if docker service inspect trocafig_trocafig >/dev/null 2>&1; then \
    docker service update --image trocafig:local --force --detach=true trocafig_trocafig >/dev/null && echo 'serviço atualizado'; \
  else \
    docker stack deploy -c trocafig-stack.yml trocafig && echo 'stack criado'; \
  fi"

echo "==> Concluído: https://trocafig.nutef.com"
