# TrocaFig

> Complete seu álbum trocando, não comprando.

TrocaFig é um **web app mobile-first** para colecionadores de figurinhas trocarem com pessoas próximas durante a temporada da Copa de 2026. A ideia é simples e focada: você marca as figurinhas que tem **repetidas** e as que você **precisa**, e o app encontra pessoas com quem vale a pena trocar — depois é só combinar a troca pelo WhatsApp.

O produto não é um gerenciador de álbum completo. Ele resolve **uma dor específica**: encontrar matches de troca perto de você.

---

## Sumário

- [Visão geral](#visão-geral)
- [Stack e decisões técnicas](#stack-e-decisões-técnicas)
- [Como rodar](#como-rodar)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Como o sistema funciona](#como-o-sistema-funciona)
  - [1. Fluxo do usuário](#1-fluxo-do-usuário)
  - [2. Modelo de dados](#2-modelo-de-dados)
  - [3. Estrutura do álbum (980 figurinhas)](#3-estrutura-do-álbum-980-figurinhas)
  - [4. Estados de uma figurinha](#4-estados-de-uma-figurinha)
  - [5. Persistência e autenticação](#5-persistência-e-autenticação)
  - [6. O motor de matches](#6-o-motor-de-matches)
  - [7. Integração com WhatsApp](#7-integração-com-whatsapp)
  - [8. Conquistas (gamificação leve)](#8-conquistas-gamificação-leve)
- [Design system](#design-system)
- [PWA](#pwa)
- [Caminho para produção (Supabase)](#caminho-para-produção-supabase)

---

## Visão geral

| Área | O que faz |
|------|-----------|
| **Landing** | Página de entrada com a proposta de valor e prévia de um "cupom de troca". |
| **Cadastro / Login** | Conta com nome, e-mail, senha, cidade, UF e seleção do coração. |
| **Onboarding** | 3 passos curtos explicando a mecânica de toques. |
| **Meu Álbum** | Tela principal: marca repetidas/precisa e acompanha progresso. |
| **Matches** | Lista de pessoas compatíveis, ordenada pelo melhor match. |
| **Detalhe da troca** | O que cada um tem para o outro + botão de WhatsApp. |
| **Perfil** | Resumo de números e conquistas. |
| **Ajustes** | Editar dados, WhatsApp, sair, excluir conta. |

---

## Stack e decisões técnicas

- **React 18 + TypeScript** — componentes tipados e reutilizáveis.
- **Vite** — dev server e build rápidos.
- **Tailwind CSS** — design system aplicado via tokens customizados (cores, raios, animações).
- **React Router** — navegação entre telas.
- **lucide-react** — ícones de traço fino.
- **vite-plugin-pwa** — app instalável e com cache offline.
- **localStorage** — persistência client-side (sem backend no MVP).

**Por que localStorage e não Supabase no MVP?**
O app é 100% funcional sem nenhuma configuração externa: você clona, instala e roda. A camada de dados é isolada em `src/lib/storage.ts` e `src/context/AppContext.tsx`, de forma que trocar por Supabase depois é direto, sem reescrever as telas.

> ⚠️ **Importante:** no MVP a senha é guardada em texto puro no `localStorage`. Isso é aceitável apenas para demonstração local. Veja [Caminho para produção](#caminho-para-produção-supabase).

---

## Como rodar

Pré-requisito: **Node.js 18+**.

```bash
# instalar dependências
npm install

# ambiente de desenvolvimento (http://localhost:5173)
npm run dev

# build de produção
npm run build

# pré-visualizar o build
npm run preview
```

---

## Estrutura de pastas

```
src/
├── App.tsx                 # Rotas da aplicação
├── main.tsx                # Ponto de entrada do React
├── index.css               # Estilos globais + design system (grain, carimbos, picote)
│
├── context/
│   └── AppContext.tsx      # Estado global: auth, coleção, estatísticas, conquistas
│
├── lib/
│   ├── types.ts            # Tipos: User, Collection, StickerState, Achievement
│   ├── storage.ts          # Leitura/escrita no localStorage
│   └── match.ts            # Lógica de cruzamento e ranking de matches
│
├── data/
│   ├── album.ts            # Estrutura do álbum: grupos, seleções, figurinhas
│   ├── mockUsers.ts        # Colecionadores fictícios para gerar matches
│   └── brazil.ts           # Lista de UFs e cidades para autocomplete
│
├── components/
│   ├── AppLayout.tsx       # Casca das telas internas + proteção de rota
│   ├── BottomNav.tsx       # Navegação inferior fixa (4 itens)
│   └── ui/                 # Componentes reutilizáveis
│       ├── Stamp.tsx       #   carimbo de borracha
│       ├── Perforation.tsx #   divisor picotado
│       ├── Flag.tsx        #   bandeira nacional (flagcdn)
│       ├── ProgressRing.tsx#   anel e barra de progresso
│       ├── StickerCell.tsx #   célula de figurinha (o coração do álbum)
│       ├── TeamPicker.tsx  #   seletor de seleção do coração
│       ├── Field.tsx       #   label + input padronizados
│       ├── Button.tsx      #   botão com variantes
│       ├── Toast.tsx       #   notificações discretas
│       └── Skeleton.tsx    #   estados de carregamento
│
└── pages/
    ├── Landing.tsx
    ├── Auth.tsx
    ├── Onboarding.tsx
    ├── Album.tsx
    ├── Matches.tsx
    ├── MatchDetail.tsx
    ├── Profile.tsx
    └── Settings.tsx
```

---

## Como o sistema funciona

### 1. Fluxo do usuário

```
Landing ──► Cadastro/Login ──► Onboarding ──► Meu Álbum ──► Matches ──► WhatsApp
                                   (1x)         ▲   │
                                                └───┘ (marca figurinhas)
```

As rotas estão definidas em `src/App.tsx`:

| Rota | Tela |
|------|------|
| `/` | Landing |
| `/entrar` | Cadastro / Login (`?modo=cadastro` abre direto no cadastro) |
| `/onboarding` | Onboarding |
| `/app/album` | Meu Álbum |
| `/app/matches` | Matches |
| `/app/matches/:id` | Detalhe da troca |
| `/app/perfil` | Perfil |
| `/app/ajustes` | Ajustes |

As rotas dentro de `/app` são protegidas pelo `AppLayout`, que:
1. redireciona para `/entrar` se não houver usuário logado;
2. redireciona para `/onboarding` se o usuário ainda não concluiu o onboarding;
3. renderiza a tela + a navegação inferior fixa.

### 2. Modelo de dados

Definido em `src/lib/types.ts`:

```ts
type StickerState = "have" | "need";          // tenho repetida | preciso
type Collection = Record<string, StickerState>; // { "BRA 10": "have", "ARG 4": "need" }

type User = {
  id: string;
  name: string;
  email: string;
  password: string;      // mock — não fazer isso em produção
  city: string;
  uf: string;
  heartTeam: string;     // código da seleção do coração (ex.: "BRA")
  whatsapp?: string;
  collection: Collection;
  achievements?: Achievement[];
};
```

O ponto central é a `Collection`: um mapa `id da figurinha → estado`. Se a chave **não existe**, a figurinha está neutra. Esse formato é compacto (só guarda o que foi marcado) e simples de cruzar entre usuários.

### 3. Estrutura do álbum (980 figurinhas)

Gerada em `src/data/album.ts`. A contagem é exata:

| Seção | Conteúdo | Qtd |
|-------|----------|-----|
| **Abertura** | figurinha `00` + `FWC 1` a `FWC 19` | 20 |
| **48 seleções** | 12 grupos (A–L) × 4 seleções × 20 figurinhas | 960 |
| **Total** | | **980** |

Dentro de cada seleção (20 figurinhas):
- `#1` = escudo/insígnia genérica (tratada como **metalizada**);
- `#13` = foto da equipe (bloco visual estilizado);
- demais = jogadores/slots.

**Identificadores** seguem o padrão `00`, `FWC 5`, `BRA 10`, `ARG 3`.

**Metalizadas (68 no total):** a `00`, as 19 `FWC` e a `#1` de cada uma das 48 seleções → `1 + 19 + 48 = 68`.

**Ordem dos grupos** (fielmente reproduzida no código):

```
A: MEX RSA KOR CZE      G: BEL EGY IRN NZL
B: CAN BIH QAT SUI      H: ESP CPV KSA URU
C: BRA MAR HAI SCO      I: FRA SEN IRQ NOR
D: USA PAR AUS TUR      J: ARG ALG AUT JOR
E: GER CUW CIV ECU      K: POR COD UZB COL
F: NED JPN SWE TUN      L: ENG CRO GHA PAN
```

As bandeiras vêm de **flagcdn.com** (`src/components/ui/Flag.tsx`), com leve dessaturação e borda fina para um visual discreto.

### 4. Estados de uma figurinha

A célula (`StickerCell.tsx`) funciona por toques cíclicos:

| Toques | Estado | Visual |
|--------|--------|--------|
| 1º toque | **tenho repetida** (`have`) | verde-lima, etiqueta de canto "descolada" |
| 2º toque | **preciso** (`need`) | coral, contorno vazado |
| 3º toque | **limpar** (neutro) | volta ao cinza |

Cada mudança dispara uma micro-animação de escala (`animate-pop`, 1.05× por ~150ms). A lógica do ciclo está em `cycleSticker` no `AppContext`:

```ts
undefined → "have" → "need" → undefined → ...
```

### 5. Persistência e autenticação

`src/lib/storage.ts` guarda tudo em três chaves do `localStorage`:

| Chave | Conteúdo |
|-------|----------|
| `trocafig:users` | array com todos os usuários cadastrados |
| `trocafig:session` | id do usuário logado |
| `trocafig:onboarded` | mapa `userId → boolean` de quem já viu o onboarding |

O `AppContext` (`src/context/AppContext.tsx`) é o cérebro do app. Ele:
- carrega usuários e sessão na inicialização;
- expõe `login`, `signup`, `logout`, `updateUser`, `deleteAccount`;
- expõe `cycleSticker` / `setStickerState` para marcar figurinhas;
- recalcula `stats` (repetidas, precisa, total) e `achievements` a cada alteração;
- persiste automaticamente toda mudança de volta no `localStorage`.

Qualquer escrita no usuário passa por `mutateUser`, que aplica a alteração, recomputa as conquistas e salva — garantindo que o estado em memória e o disco fiquem sempre sincronizados.

### 6. O motor de matches

A lógica vive em `src/lib/match.ts`. A regra é o cruzamento recíproco:

> **Ele tem para você** = interseção entre o que **você precisa** e o que **ele tem repetido**.
> **Você tem para ele** = interseção entre o que **você tem repetido** e o que **ele precisa**.

```ts
theyHaveForMe = (minhas "need") ∩ (as "have" dele)
iHaveForThem  = (minhas "have") ∩ (as "need" dele)
```

**Score de compatibilidade** favorece a troca mútua e dá um empurrão para quem é da mesma cidade:

```
mutual = min(theyHaveForMe, iHaveForThem)
total  = theyHaveForMe + iHaveForThem
score  = total + (mutual × 2) + (mesma cidade ? 3 : 0)
```

`rankMatches` aplica esse cálculo a todos os candidatos, **filtra** quem não tem nenhuma troca possível e **ordena** por score (desempate: mesma cidade primeiro, depois quem tem mais figurinhas para você).

**De onde vêm os candidatos?**
A tela `Matches` junta dois grupos:
1. **outros usuários reais** já cadastrados no `localStorage`;
2. **12 colecionadores fictícios** de `src/data/mockUsers.ts`.

Os mocks usam um gerador pseudoaleatório com semente fixa (`mulberry32`), então as coleções deles são **estáveis entre recarregamentos** — os matches não mudam a cada refresh. Vários moram em São Paulo para você ver o selo **SUA CIDADE** em ação.

O melhor match aparece levemente rotacionado e com o carimbo **MELHOR MATCH**.

### 7. Integração com WhatsApp

Na tela de detalhe (`MatchDetail.tsx`), o botão monta um link `https://wa.me/<numero>?text=<mensagem>` com uma mensagem pré-formatada:

```
Oi! Vi no TrocaFig que a gente tem figurinhas para trocar.

Você tem que eu preciso: BRA 10, ARG 4, FWC 2
Eu tenho que você precisa: ESP 7, POR 3

Bora combinar?
```

Se a pessoa não tiver WhatsApp cadastrado, o link abre o app sem destinatário, com a mensagem pronta. A troca em si é combinada fora do app — o TrocaFig só conecta as pessoas certas.

### 8. Conquistas (gamificação leve)

Recalculadas em `computeAchievements` a cada mudança na coleção. São discretas, só para complementar:

| Conquista | Critério |
|-----------|----------|
| Primeira marca | marcou ≥ 1 figurinha |
| Pegando o jeito | ≥ 10 figurinhas marcadas |
| Rei da abertura | seção Abertura 100% completa (todas como `have`) |
| Quase completo | faltam ≤ 30 figurinhas para o álbum |

---

## Design system

Tokens definidos em `tailwind.config.js` e estilos especiais em `src/index.css`.

**Cores**

| Token | Valor | Uso |
|-------|-------|-----|
| `base` | `#0A0A0A` | fundo |
| `surface` | `#141414` | superfícies elevadas |
| `line` | `#262626` | bordas |
| `lime` | `#9AE600` | ações principais, "tenho repetida" |
| `coral` | `#FF6A3D` | "preciso", badges de match |
| `title` / `muted` / `faint` | `#FAFAFA` / `#A3A3A3` / `#737373` | hierarquia de texto |

**Tipografia:** Space Grotesk (títulos e números, com `tabular-nums`) + Inter (corpo).

**Raios:** cards 12px · botões 8px · inputs 10px.

**Movimento:** transições de 150–200ms com easing `cubic-bezier(0.2, 0.8, 0.2, 1)`.

**Elementos de identidade própria:**
- **Grain/noise** — textura SVG sutil (~2,5%) fixa sobre todo o fundo (`body::before`).
- **Carimbos** (`.stamp`) — borda 1.5px, caixa alta, tracking amplo, leve rotação, cara de carimbo de borracha (não pílula perfeita).
- **Picote** (`.perforation`) — divisor serrilhado com círculos vazados nas pontas.
- **Metalizado** (`.metallic`) — brilho sutil em diagonal, sem foil exagerado.
- **Números display** — contadores grandes (até 48–72px) em Space Grotesk.

A profundidade vem de **borda + contraste de superfícies + espaçamento**, nunca de sombra cinza difusa.

---

## PWA

Configurado em `vite.config.ts` via `vite-plugin-pwa`:
- instalável (tela inicial do celular);
- `theme_color` e `background_color` no preto base;
- orientação retrato, `display: standalone`;
- service worker com cache para uso offline (gerado no build).

---

## Caminho para produção (Supabase)

O MVP é client-side. Para produção, a troca recomendada:

1. **Auth** — substituir o login mock por **Supabase Auth** (e remover senha em texto puro).
2. **Banco** — tabelas `users` e `collections` no Postgres do Supabase.
3. **Camada de dados** — reimplementar `src/lib/storage.ts` e os métodos do `AppContext` para chamar o Supabase no lugar do `localStorage`. As telas **não precisam mudar**, pois consomem tudo pelo `useApp()`.
4. **Matches** — mover o cruzamento para uma função no servidor (RPC/Edge Function) quando a base de usuários crescer, mantendo a mesma assinatura de `rankMatches`.

A separação entre **dados** (`lib/`, `context/`) e **apresentação** (`pages/`, `components/`) foi pensada justamente para essa evolução.

---

> TrocaFig é um projeto inspirado na cultura de troca de figurinhas. **Não é afiliado a nenhuma entidade oficial** e não utiliza escudos, logos ou marcas protegidas — apenas códigos de seleções, nomes de países, bandeiras nacionais e numeração genérica de álbum.
