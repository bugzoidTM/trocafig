# TrocaFig

> Complete seu álbum trocando, não comprando.

TrocaFig é um **web app mobile-first** para colecionadores de figurinhas trocarem com pessoas próximas durante a temporada da Copa de 2026. A ideia é simples e focada: você marca as figurinhas que tem **repetidas** e as que você **precisa**, o app encontra pessoas com quem vale a pena trocar e a conversa para combinar a troca acontece **por mensagens internas, dentro do próprio app**.

O produto não é um gerenciador de álbum completo. Ele resolve **uma dor específica**: encontrar matches de troca perto de você e conectar as pessoas certas.

---

## Sumário

- [Visão geral](#visão-geral)
- [Stack e arquitetura](#stack-e-arquitetura)
- [Como rodar](#como-rodar)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Como o sistema funciona](#como-o-sistema-funciona)
  - [1. Fluxo do usuário](#1-fluxo-do-usuário)
  - [2. Banco de dados](#2-banco-de-dados)
  - [3. Autenticação](#3-autenticação)
  - [4. Cidades pela base oficial (IBGE)](#4-cidades-pela-base-oficial-ibge)
  - [5. Estrutura do álbum (980 figurinhas)](#5-estrutura-do-álbum-980-figurinhas)
  - [6. Estados de uma figurinha](#6-estados-de-uma-figurinha)
  - [7. O motor de matches](#7-o-motor-de-matches)
  - [8. Mensagens internas](#8-mensagens-internas)
  - [9. Segurança do chat](#9-segurança-do-chat)
- [Design system](#design-system)
- [PWA](#pwa)
- [Deploy](#deploy)

---

## Visão geral

| Área | O que faz |
|------|-----------|
| **Landing** | Página de entrada com a proposta de valor e prévia de um "cupom de troca". |
| **Cadastro / Login** | Conta com nome, e-mail, senha, UF, cidade (lista oficial) e seleção do coração. |
| **Onboarding** | 3 passos curtos explicando a mecânica de toques. |
| **Meu Álbum** | Tela principal: marca repetidas/precisa e acompanha progresso. |
| **Matches** | Lista de pessoas reais compatíveis, ordenada pelo melhor match. |
| **Detalhe da troca** | O que cada um tem para o outro + botão **Abrir conversa**. |
| **Conversas** | Lista de conversas e o chat interno para combinar a troca. |
| **Perfil** | Resumo de números, conquistas e acesso aos **Ajustes**. |
| **Ajustes** | Editar dados, sair, excluir conta. |

---

## Stack e arquitetura

O TrocaFig é dividido em **frontend estático** + **backend (API)** + **banco de dados**.

```
Navegador (PWA)  ──HTTPS──►  trocafig.nutef.com/      → frontend estático (nginx)
                             trocafig.nutef.com/api   → backend Node/Express
                                                            │
                                                            ▼
                                                       Postgres (dados reais)
```

**Frontend** (`/src`)
- **React 18 + TypeScript**, **Vite**, **Tailwind CSS** (design system por tokens).
- **React Router**, **lucide-react**, **vite-plugin-pwa** (instalável e offline).
- Fala com o backend pela API (`src/lib/api.ts`); `localStorage` guarda **apenas cache leve** (token de sessão e flag de onboarding) — **nunca** senha nem dados reais de usuários.

**Backend** (`/server`)
- **Node + Express**, **Postgres** (driver `pg`), **JWT** + **bcrypt** para autenticação.
- Expõe REST sob `/api` (auth, perfil, coleção, matches, conversas, mensagens, segurança).
- A lógica de match (incluindo "mesma cidade") roda no servidor.

> **Por que não Supabase?** Antes o MVP era 100% client-side (localStorage). Como agora há **matches reais e mensagens internas entre usuários**, os dados precisam de um banco de verdade. Optamos por **Postgres + um backend Node próprio** em vez de Supabase.

---

## Como rodar

Pré-requisito: **Node.js 18+** e um **Postgres** acessível.

```bash
# --- Frontend ---
npm install
npm run dev          # http://localhost:5173
npm run build        # build de produção
npm run preview

# --- Backend (pasta server/) ---
cd server
npm install
DATABASE_URL=postgres://user:pass@host:5432/trocafig \
JWT_SECRET=$(openssl rand -hex 32) \
npm start            # sobe a API na porta 8080 e roda a migration (schema.sql)
```

Em desenvolvimento, aponte o frontend para a API com `VITE_API_BASE` (por padrão usa `/api`, mesmo domínio).

---

## Estrutura de pastas

```
src/                          # frontend
├── App.tsx                   # Rotas da aplicação
├── context/AppContext.tsx    # Estado global (auth, coleção, stats) via API
├── lib/
│   ├── types.ts              # Tipos: User, Collection, StickerState, Achievement
│   ├── api.ts                # Client da API (fetch + token JWT)
│   ├── ibge.ts               # Municípios por UF (API do IBGE, com cache)
│   └── match.ts              # Utilidades de apresentação (ordenação)
├── data/
│   ├── album.ts              # Estrutura do álbum (grupos, seleções, figurinhas)
│   └── brazil.ts             # Lista de UFs
├── components/
│   ├── AppLayout.tsx         # Casca das telas internas + proteção de rota
│   ├── BottomNav.tsx         # Navegação inferior (Álbum · Matches · Conversas · Perfil)
│   └── ui/                   # Stamp, Perforation, Flag, CitySelect, Field, Button, Toast…
└── pages/
    ├── Landing.tsx  Auth.tsx  Onboarding.tsx  Album.tsx
    ├── Matches.tsx  MatchDetail.tsx
    ├── Conversations.tsx  Conversation.tsx
    └── Profile.tsx  Settings.tsx

server/                       # backend
├── src/
│   ├── index.js              # App Express + rotas
│   ├── db.js                 # Pool Postgres + migration
│   ├── auth.js               # JWT + bcrypt + middleware
│   └── match.js              # Cruzamento de matches (mesma-cidade por city_id)
├── schema.sql                # Tabelas (idempotente)
└── Dockerfile

deploy/                       # infraestrutura (ver deploy/README.md)
```

---

## Como o sistema funciona

### 1. Fluxo do usuário

```
Landing ──► Cadastro/Login ──► Onboarding ──► Meu Álbum ──► Matches ──► Conversa
                                  (1x)          ▲   │
                                               └───┘ (marca figurinhas)
```

| Rota | Tela |
|------|------|
| `/` | Landing |
| `/entrar` | Cadastro / Login (`?modo=cadastro` abre direto no cadastro) |
| `/onboarding` | Onboarding |
| `/app/album` | Meu Álbum |
| `/app/matches` · `/app/matches/:id` | Matches e detalhe da troca |
| `/app/conversas` · `/app/conversas/:id` | Lista de conversas e chat |
| `/app/perfil` | Perfil (com acesso aos Ajustes) |
| `/app/ajustes` | Ajustes |

### 2. Banco de dados

O backend usa Postgres com as tabelas (ver `server/schema.sql`):

| Tabela | Conteúdo |
|--------|----------|
| `users` | autenticação: `id`, `email`, `password_hash` |
| `profiles` | `user_id`, `name`, `uf`, `city_id`, `city_name`, `heart_team`, timestamps |
| `collections` | `user_id`, `sticker_id`, `state` (`have`/`need`) — **1 registro por figurinha** |
| `conversations` | `user_a_id`, `user_b_id`, `last_message_at` — criada só com match real |
| `messages` | `conversation_id`, `sender_id`, `body`, `created_at`, `read_at` |
| `blocks` / `reports` | segurança do chat (bloquear / denunciar) |

O tipo `User` no frontend (`src/lib/types.ts`) carrega `uf`, `cityId`, `cityName`, `heartTeam` e a `collection` — **sem senha** e **sem WhatsApp**.

### 3. Autenticação

Login e cadastro são feitos contra o backend: a senha é **hasheada com bcrypt** e nunca trafega nem é guardada em texto puro. O servidor devolve um **JWT**, que o frontend guarda no `localStorage` apenas como token de sessão (cache leve) e envia em `Authorization: Bearer`.

### 4. Cidades pela base oficial (IBGE)

No cadastro e nos ajustes, a cidade é **controlada**, nunca digitada livremente:

1. o usuário escolhe primeiro a **UF**;
2. o app carrega os municípios daquela UF pela API do IBGE
   (`/localidades/estados/{UF}/municipios`), com cache local;
3. a cidade é escolhida **na lista oficial** (com busca/autocomplete);
4. trocar a UF limpa a cidade selecionada;
5. o cadastro é bloqueado se a cidade não for uma opção válida.

São salvos `uf`, `cityId` e `cityName`.

### 5. Estrutura do álbum (980 figurinhas)

Gerada em `src/data/album.ts`:

| Seção | Conteúdo | Qtd |
|-------|----------|-----|
| **Abertura** | figurinha `00` + `FWC 1` a `FWC 19` | 20 |
| **48 seleções** | 12 grupos (A–L) × 4 seleções × 20 figurinhas | 960 |
| **Total** | | **980** |

As bandeiras vêm de **flagcdn.com** (`src/components/ui/Flag.tsx`).

### 6. Estados de uma figurinha

A célula (`StickerCell.tsx`) funciona por toques cíclicos:

| Toques | Estado | Visual |
|--------|--------|--------|
| 1º | **tenho repetida** (`have`) | verde-lima |
| 2º | **preciso** (`need`) | coral |
| 3º | **limpar** (neutro) | cinza |

Cada toque atualiza otimisticamente a tela e persiste no banco via API (`PUT /collection/:stickerId`).

### 7. O motor de matches

A lógica vive no backend (`server/src/match.js`) e usa o cruzamento recíproco:

> **Ele tem para você** = (minhas `need`) ∩ (as `have` dele)
> **Você tem para ele** = (minhas `have`) ∩ (as `need` dele)

```
mutual = min(theyHaveForMe, iHaveForThem)
score  = total + (mutual × 2) + (mesma cidade ? 3 : 0)
```

**Mesma cidade** é comparada por **`city_id`** (fallback: `uf` + nome normalizado) — nunca apenas pelo texto da cidade.

Os candidatos são **somente usuários reais** cadastrados no banco (sem mocks). Quem te bloqueou, ou quem você bloqueou, fica de fora. Se ainda não há ninguém compatível, a tela mostra um estado vazio com a opção **Convidar colecionador** (copia um link de convite).

### 8. Mensagens internas

A troca é combinada **dentro do app**, sem WhatsApp. No detalhe de um match, **Abrir conversa**:

1. cria a conversa entre os dois usuários (apenas se houver match real);
2. abre `/app/conversas/:id`;
3. mostra o histórico em layout mobile-first, com uma **mensagem inicial sugerida** já pronta no campo;
4. cada envio atualiza a última mensagem da conversa.

A conversa só é permitida quando há match real: o outro tem ao menos uma figurinha que você precisa, ou você tem ao menos uma que ele precisa.

### 9. Segurança do chat

Dentro da conversa há **Bloquear usuário** e **Denunciar conversa**, além de um aviso discreto:

> Combine trocas em locais públicos e evite compartilhar dados pessoais.

Bloqueios e denúncias são persistidos (tabelas `blocks` e `reports`). A moderação avançada não está implementada, mas a estrutura está pronta.

---

## Design system

Tokens em `tailwind.config.js` e estilos especiais em `src/index.css`.

| Token | Valor | Uso |
|-------|-------|-----|
| `base` | `#0A0A0A` | fundo |
| `surface` | `#141414` | superfícies elevadas |
| `line` | `#262626` | bordas |
| `lime` | `#9AE600` | ações principais, "tenho repetida" |
| `coral` | `#FF6A3D` | "preciso", badges de match |

**Identidade própria:** grain/noise sutil no fundo, **carimbos** (`.stamp`), **picote** (`.perforation`), cards de figurinha e números display em Space Grotesk. Mobile-first, sem cara de dashboard corporativo.

---

## PWA

Configurado em `vite.config.ts` via `vite-plugin-pwa`: instalável, tema escuro, orientação retrato e service worker com cache offline (as chamadas a `/api` ficam de fora do fallback).

---

## Deploy

Em produção em **https://trocafig.nutef.com** (VPS com Docker Swarm + Traefik). O backend roda como serviço separado atrás do mesmo domínio em `/api`, e os dados ficam num Postgres dedicado. Detalhes, variáveis e o passo a passo de atualização estão em [`deploy/README.md`](deploy/README.md).

---

> TrocaFig é um projeto inspirado na cultura de troca de figurinhas. **Não é afiliado a nenhuma entidade oficial** e não utiliza escudos, logos ou marcas protegidas — apenas códigos de seleções, nomes de países, bandeiras nacionais e numeração genérica de álbum.
