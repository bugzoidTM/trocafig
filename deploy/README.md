# Deploy — TrocaFig

Publicado em **https://trocafig.nutef.com** (VPS com Docker Swarm + Traefik).
Dois serviços atrás do mesmo domínio: **frontend** estático e **backend** (API) em `/api`.

## Infra

| Item | Valor |
|------|-------|
| VPS | `147.93.116.186` (Hostinger, Ubuntu 24.04) |
| Orquestração | Docker **Swarm** (nó único, manager) |
| Proxy/TLS | **Traefik v2.11** (rede overlay `Nutef`, certresolver `letsencryptresolver`) |
| DNS | Cloudflare — `trocafig.nutef.com` → `147.93.116.186` (DNS only) |
| Frontend | serviço `trocafig_trocafig` — `trocafig:local` (nginx:alpine servindo `/dist`) |
| Backend | serviço `trocafig-api_trocafig-api` — `trocafig-api:local` (Node/Express, porta 8080) |
| Banco | Postgres pg16 `postgres2_postgres2` (rede `Nutef`), database **`trocafig`** + role próprio |
| Pastas na VPS | `/root/trocafig` (front) e `/root/trocafig-api` (api + `secrets.env`) |
| Chave SSH | `~/.ssh/trocafig_deploy` |

### Roteamento (Traefik)
- `Host(trocafig.nutef.com)` → frontend (nginx, fallback SPA + cache PWA, ver [nginx.conf](nginx.conf)).
- `Host(trocafig.nutef.com) && PathPrefix(/api)` → backend, com middleware `stripprefix /api`
  e `priority` maior (ver [trocafig-api-stack.yml](trocafig-api-stack.yml)). Mesmo domínio = sem CORS.

TLS Let's Encrypt é emitido automaticamente pelo Traefik (HTTP-01).

### Segredos
`DATABASE_URL` e `JWT_SECRET` ficam **só na VPS** em `/root/trocafig-api/secrets.env`
(nunca versionados). O stack do backend os recebe por substituição de variáveis no deploy.
Modelo em [trocafig-api.env.example](trocafig-api.env.example).

## Atualizar (redeploy)

A partir da raiz do projeto:

```bash
bash deploy/redeploy.sh         # front + api
bash deploy/redeploy.sh front   # só o frontend
bash deploy/redeploy.sh api     # só o backend
```

Builda, envia para a VPS, reconstrói a imagem e atualiza o serviço no Swarm — sem reemitir
certificado. A migration do banco (`server/schema.sql`) é idempotente e roda no startup da API.

## Operação manual na VPS

```bash
ssh -i ~/.ssh/trocafig_deploy root@147.93.116.186

docker service ps   trocafig-api_trocafig-api      # status do backend
docker service logs trocafig-api_trocafig-api      # logs do backend
docker service ps   trocafig_trocafig              # status do frontend

# acesso ao banco (superusuário do pg16):
CID=$(docker ps -q -f name=postgres2_postgres2)
docker exec -it "$CID" psql -U usernutef -d trocafig
```
