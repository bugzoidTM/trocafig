# Deploy — TrocaFig

App estático (Vite/React/PWA) publicado em **https://trocafig.nutef.com**.

## Infra

| Item | Valor |
|------|-------|
| VPS | `147.93.116.186` (Hostinger, Ubuntu 24.04) |
| Orquestração | Docker **Swarm** (nó único, manager) |
| Proxy/TLS | **Traefik v2.11** (rede overlay `Nutef`, certresolver `letsencryptresolver`) |
| DNS | Cloudflare — registro de `trocafig.nutef.com` → `147.93.116.186` (DNS only) |
| Serviço | `trocafig_trocafig` (imagem local `trocafig:local`, nginx:alpine servindo `/dist`) |
| Pasta na VPS | `/root/trocafig` |
| Chave SSH | `~/.ssh/trocafig_deploy` (gerada para o deploy) |

O app é servido por um nginx (ver [nginx.conf](nginx.conf)) com:
- fallback SPA para `index.html` (React Router);
- cache imutável para `/assets/*` e `workbox-*.js`;
- `no-cache` para `index.html`, `sw.js` e `registerSW.js` (garante atualização do PWA).

O TLS (Let's Encrypt) é emitido automaticamente pelo Traefik via desafio HTTP-01,
configurado pelos labels em [trocafig-stack.yml](trocafig-stack.yml).

## Atualizar (redeploy)

A partir da raiz do projeto:

```bash
bash deploy/redeploy.sh
```

Isso builda localmente, envia o `dist/` para a VPS, reconstrói a imagem e atualiza
o serviço no Swarm — sem reemitir certificado (já persistido no `acme.json` do Traefik).

## Operação manual na VPS

```bash
ssh -i ~/.ssh/trocafig_deploy root@147.93.116.186

docker service ps trocafig_trocafig          # status
docker service logs trocafig_trocafig         # logs do nginx
docker service update --force trocafig_trocafig   # recriar tarefa
docker stack rm trocafig                       # remover tudo
```
