# TM Transportadora — Frontend SaaS

Plataforma de gestão e operação logística para transportadoras de caminhão (The Monkeys).

## Stack

- Next.js 16 · React 19 · TypeScript · Tailwind CSS v4
- shadcn/ui (Radix) · SWR · Zod · React Hook Form · Recharts
- Multi-tenant · JWT + RBAC · Mocks para desenvolvimento

## Início rápido

```bash
npm install
cp .env.example .env.local
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

### Demo (mocks)

Com `NEXT_PUBLIC_USE_MOCKS=true` e `npm run dev` (só em desenvolvimento: build ou `next start` de produção com a flag ligada falham de propósito):

| E-mail | Senha | Perfil |
|--------|-------|--------|
| admin@demo.tm | demo1234 | Admin |
| operacional@demo.tm | demo1234 | Operacional |
| financeiro@demo.tm | demo1234 | Financeiro |

### Backend local (recomendado)

1. Suba `TM-TRANSPORTADORA-BACK` em `http://127.0.0.1:8000`
2. Configure `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
NEXT_PUBLIC_USE_MOCKS=false
```

3. O backend não traz usuário no repositório. No `.env` local do back, defina `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` e rode o seed.

## Variáveis de ambiente

| Variável | Descrição |
|----------|-----------|
| `NEXT_PUBLIC_API_URL` | URL do FastAPI (repo `TM-TRANSPORTADORA-API`) |
| `NEXT_PUBLIC_APP_URL` | URL pública do front |
| `NEXT_PUBLIC_USE_MOCKS` | `true` = dados mock (só em dev; em produção o build recusa `true` e o app ignora a flag) |
| `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY` | Opcional. Chave do Google Maps Embed API (mini mapa da rota nos cards e no detalhe do frete). Pública, já criada e restrita só à "Maps Embed API" e aos referrers `https://tm-transportadora.vercel.app/*`, `https://tm-transportadora-staging.vercel.app/*` e `http://localhost:3000/*`. Previews `*-git-*` da Vercel não mostram o mapa (placeholder ou erro do Google): é esperado. **Nunca** liberar `*.vercel.app` na chave. Vazia = placeholder "Origem → Destino", sem chamar o Google. A CSP libera só `frame-src https://www.google.com/maps/embed/`. |

## Módulos MVP

- Dashboard operacional (KPIs, gráficos, filtros)
- Gestão de fretes (CRUD, timeline, ocorrências, checklist)
- Gestão de frota (caminhões, implementos)
- Gestão de motoristas (CRUD, documentos/uploads UI)

## Documentação

- **[Referência API (backend)](docs/API-FRONTEND.md)** — contrato oficial espelhado de `TM-TRANSPORTADORA-BACK`
- **[Fluxo da aplicação](docs/FLUXO-APLICACAO.md)** — jornada do usuário, auth, fretes, RBAC
- [Contrato legado / planejamento](docs/BACKEND_API.md)
- [Diretrizes UX](docs/UX_GUIDELINES.md)
- [ADR Multi-tenant](docs/ADR-001-multi-tenant.md)

## Deploy Vercel

1. Importe o repositório na Vercel.
2. Configure `NEXT_PUBLIC_API_URL` apontando para o backend em produção.
3. `NEXT_PUBLIC_USE_MOCKS=false` (ou ausente) em produção. Com `true` o build falha com mensagem explicando.
4. Build command: `npm run build`

## Backend

API FastAPI: **TM-THE-MONKEYS/TM-TRANSPORTADORA-BACK**  
Implemente/consulte rotas em [`docs/API-FRONTEND.md`](docs/API-FRONTEND.md).

## Estrutura

```
app/           # App Router
components/    # UI, layout, módulos
lib/api/       # Cliente HTTP + services + adapters
lib/mocks/     # Handlers mock (dev offline)
docs/          # Contratos e ADRs
```

## The Monkeys

Documentação de cofre: `Projetos/Documentacao/TheMonkeys-estruturas.md`  
Regras Cursor: `.cursor/rules/`
