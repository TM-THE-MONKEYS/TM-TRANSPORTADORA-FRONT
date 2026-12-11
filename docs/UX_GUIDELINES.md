# TM Transportadora — Diretrizes de UX/UI

SaaS ERP logístico — The Monkeys.

## Princípios

1. **Operação primeiro** — telas otimizadas para despachantes e gestores, não marketing.
2. **Feedback imediato** — toasts (Sonner), skeletons, estados vazios com CTA.
3. **Consistência** — mesmo padrão de listagem, formulário e detalhe em todos os módulos.
4. **Responsivo** — sidebar fixa em `md+`; drawer (Sheet) no mobile.
5. **Acessível** — labels, foco visível, componentes Radix.

## Tipografia e densidade

| Papel | Classes |
|-------|---------|
| Título de listagem | `PageHeader` `density="default"` → `text-2xl font-bold` |
| Título de detalhe/form | `PageHeader` `density="compact"` → `text-xl font-semibold` |
| Título de card | `text-base` / `text-lg font-semibold` |
| Corpo | `text-sm` |
| Legenda / meta | `text-xs text-muted-foreground` |

Espaçamento de listagem: `ListPage` usa `space-y-6`; cards de item usam `p-4` / `py-4 pl-5`. Tabelas: `px-5 py-3`.

Microinteração de card clicável: `LIST_CARD_INTERACTIVE` / `ClickableListCard` — hover shadow + `-translate-y-px`, foco `ring-2 ring-ring`, teclado Enter/Espaço.

## Design system

- **Tema:** light/dark via `next-themes` (preferência do usuário; tokens em `:root` e `.dark`).
- **Tokens:** `app/globals.css` — primary azul logístico The Monkeys, superfícies frias com leve wash azul, accent verde operacional, destructive, chart-1..5. Chrome (`--chrome` / `bg-chrome`): header, nav strip e footer — greige neutro no light (não branco puro), grafite no dark.
- **Atmosfera:** wash radial sutil no `body` (primary ~5–8%); chrome com borda/sombra em tom primary; item ativo da sidebar com barra primary.
- **Canvas de vidro (app autenticado):** `AppCanvas` (`components/layout/app-canvas.tsx`) / classes `.app-canvas` ≈ `.dashboard-canvas`. `ListPage` envolve canvas por default. O Início também usa `AppCanvas`. Auth fica em `Card` default.
- **Status semânticos:** `--status-neutral|info|warning|progress|success|danger|caution` (nome por função, não por cor). Classes Tailwind: `bg-status-*`, `text-status-*`.
- **Mapa único de status:** `lib/ui/status-colors.ts` — tom por frete/caminhão/motorista/financeiro/manutenção/tracking. Badges, dots, barras e gráficos devem reutilizar este módulo (nunca hardcode `violet-*` / `emerald-*` etc.).
- **Semântica financeira:** `SEMANTIC.positive` / `SEMANTIC.negative` / superfícies `caution*` / `warning*` / `progress*`.
- **Tipografia:** Inter (sans), densidade confortável em tabelas e cards.
- **Ícones:** Lucide React.
- **Vidro (glassmorphism) — painel autenticado:** tokens em `.app-canvas` / `.dashboard-canvas` (alias). `--background`/`--card` globais não mudam; login/auth usam `Card` default.

  | Token | Papel |
  |-------|-------|
  | `--canvas` | Fundo neutro. Light: greige. Dark: grafite quente (nunca branco/preto puro) |
  | `--glass-bg` / `--glass-fill-base` | Base do `glass` (~22% light / ~28% dark) — bem translúcido p/ o blur aparecer (estilo home) |
  | `--glass-tile` | Fundo dos tiles internos (`glass-subtle`) |
  | `--glass-border` / `--glass-border-hover` / `--glass-highlight` / `--glass-shadow` | Borda, hover, brilho inset, sombra curta |
  | `--muted-foreground` (local) + `--ink-mix` | Contraste AA sobre vidro |

  Canvas desenha manchas (`--blob-*`) para o blur ter o que desfocar.

  | Utilitário / API | Quando usar |
  |------------------|-------------|
  | `<AppCanvas>` / `ListPage` (canvas default) | Listagens, detalhes, ops, financeiro, dashboard |
  | `glass` / `<Card variant="glass" size="sm">` | Painéis flutuantes com blur (`blur(18px)`, fill baixo) |
  | `glass-subtle` | Filho **dentro** de um `glass` (sem blur aninhado) |
  | `glass-strong` | Overlay denso (tooltip/popover) |
  | `glass-interactive` | Hover em tiles clicáveis / KPI |
  | `<MetricCard>` | KPI; default `glass-subtle` |
  | `ClickableListCard` / `ListStatTile` | Listagens — `glass` + interactive |
  | `ListFilterBar variant="glass"` | Filtros no canvas |

  `Card` `size`: `default` \| `sm` \| `lg` \| `none` (`--card-pad`). Preferir `sm` no painel.

  Regras:
  - **Nunca aninhar `backdrop-filter`.** Filho de `glass` → `glass-subtle`.
  - Tokens `--glass-*` só no canvas; fora, `glass` sem fundo definido.
  - Sheets/dialogs: `Card` default (sem AppCanvas).
  - Sobre vidro: separadores `bg-foreground/10`, hover `bg-foreground/5`, Skeleton `bg-foreground/10`, ghost `hover:bg-foreground/5`.
- **Loading:** sempre `<Skeleton />` de `components/ui/skeleton.tsx` — inclusive linhas em `components/dados/data-table.tsx`. Não reimplementar com `animate-pulse` manual.

## Navegação

| Superfície | Componente | Comportamento |
|------------|------------|---------------|
| Desktop (`md+`) | `AppSidebar` em `DashboardShell` | Sidebar colapsável (hambúrguer no header + fechar na sidebar); preferência em `localStorage` |
| Mobile (`< md`) | `Sheet` + `AppSidebar` | Hambúrguer no header abre/fecha o drawer |
| Header | `AppHeader` | Hambúrguer (toggle), logo The Monkeys + `navbarBrand`, `CommandPalette`, menu do usuário |
| Command palette | `CommandPalette` | Ctrl/Cmd+K e botão “Buscar…” no header |
| Pós-login | `getDefaultHomeRoute()` | Todos os papéis (inclusive desconhecido) → `/dashboard/home` (Início). Também é o destino do logo e do guard quando a rota é bloqueada |
| Início | `/dashboard/home` | 1º item do menu para todos; sempre abre. Monitoramento continua em `/dashboard` (só admin) |

Rotas de menu vêm de `getAllowedNavRoutes` (RBAC). Ordem: Início, Monitoramento (só admin), Fretes, Frota, Motoristas, Manutenção, Abastecimento, Financeiro. RBAC de UI não é fronteira de segurança; o back continua validando cada endpoint.

## Início (`/dashboard/home`, todos)

"O que está acontecendo hoje e o que precisa de mim". Resume e aponta; ver tudo da frota é no Monitoramento.

| Bloco | Admin | Operador | Financeiro | Motorista |
|---|---|---|---|---|
| Saudação + data + papel + frase do dia (`aria-live`) | sim | sim | sim | sim |
| Hoje (4 números clicáveis) | Em viagem, Parados, Atenção (abrem `/dashboard?estado=`), Entregas hoje | Em andamento, Entregas hoje, Atrasados, Sem motorista | A receber 7 dias, A pagar 7 dias, Vencidos, Saldo do mês | não ("Sua viagem") |
| Precisa de você (até 5 + "Ver todas (N)", que expande a lista na própria Home) | não iniciada, CNH vencida, manutenção ≤ 7 d, sem motorista, CNH vencendo, manutenção ≤ 30 d | sem motorista, atrasado, não iniciada, manutenção | vencidos, a vencer em 7 dias | ação da própria viagem no card |
| Ações rápidas (máx. 4) | Novo frete, Abastecimento, Manutenção, Novo caminhão | Novo frete, Abastecimento, Manutenção | Novo lançamento, Fluxo de caixa | Abastecimento, Meus fretes |
| Frota agora (até 8 caminhões) | sim | não (D4) | não | não |

- Regras puras em `lib/home/*` (com teste); componentes em `components/home/*`.
- Admin reusa `useFleetMonitor` (mesmas chaves SWR do Monitoramento: Home → Monitoramento sem nova requisição); operador usa as mesmas chaves de fretes/alertas.
- Cor só quando há algo a ver: número zero fica neutro. Toda cor vem com ícone e texto.
- Sem `deadline_at` na lista de fretes (ListItem do back), "Entregas hoje"/"Atrasados" viram "Fretes ativos"/"Não iniciadas"/"Manutenção" em vez de mostrar 0.
- Skeleton por bloco; erro de um bloco não derruba os outros. Entrada escalonada `home-enter` (desliga com `prefers-reduced-motion`).
- Cliente e papel desconhecido: saudação + atalhos do menu, sem dados (D3).
- `?novo=1` em Abastecimento/Manutenção rola até o formulário e foca o 1º campo; no Financeiro abre "Novo lançamento".

## Monitoramento (`/dashboard`, só admin)

Tela de "olhar a operação agora": cabeçalho → contadores → filtros → grade de cards por caminhão. Sem KPIs financeiros (link "Ver financeiro" para quem tem `finance:read`).

| Estado | Regra (`lib/fleet/monitor-status.ts`) | Tom | Ícone | Texto |
|---|---|---|---|---|
| Em viagem | `truck.status === "em_viagem"` (back); frete em curso com KM inicial, se veio na lista | verde (`success`) | `Truck` | "Em viagem" |
| Aguardando início | frete confirmado/em coleta/em transporte com o caminhão e sem KM inicial | amarelo (`warning`) | `Clock` | "Viagem atribuída, não iniciada" |
| Parado | disponível e sem frete | vermelho (`danger`) | `CirclePause` | "Parado" |
| Manutenção | `em_manutencao` | amarelo (`warning`) | `Wrench` | "Em manutenção" |
| Inativo | `inativo` (só no filtro "Todos") | cinza (`neutral`) | `CircleOff` | "Inativo" |

- **Cor nunca é o único sinal:** todo estado tem bolinha + ícone + texto, e a borda esquerda do card repete o tom.
- Mapa próprio `MONITOR_STATE_TONE`. Na Frota, `TRUCK_STATUS_TONE` continua (disponível = verde), porque lá a pergunta é "disponível para frete?".
- Selos amarelos (aviso dentro do card, não mudam o estado nem os contadores): manutenção prevista em ≤ 30 dias e CNH do motorista do frete vencida ou vencendo em ≤ 30 dias.
- Contadores batem com a cor dos cards: Em viagem (verde) + Parados (vermelho) + Atenção (amarelo) + inativos (cinza, citados no Total) = Total.
- "Atualizado há X" no card usa `updated_at` do frete (a lista ainda não traz a hora de início da viagem).
- Waze / Google Maps: só cidade/UF do destino, URL-encoded, nova aba com `rel="noopener noreferrer"`, sem API key (`lib/navigation/route-links.ts`).
- Mini mapa da rota (140 px) só em "Em viagem" e "Viagem atribuída, não iniciada" (`monitorStateShowsRouteMap`); parado, manutenção e inativo sem mapa. Clique no mapa abre o frete (não o caminhão). Ver "Mini mapa da rota" abaixo.
- Atualiza a cada 60 s, ao voltar o foco e no botão "Atualizar agora"; filtro na URL (`?estado=em_viagem|parados|atencao`).

## Mini mapa da rota (`RouteMapPreview`)

Visualização rápida da rota, não navegação (para navegar: botões Waze / Google Maps).

- **Fonte:** Google Maps Embed API, modo `directions` (`lib/navigation/route-embed.ts`). Grátis e sem cota, segundo o Google. Chave em `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY` (pública, restrita só à Maps Embed API e aos referrers `https://tm-transportadora.vercel.app/*`, `https://tm-transportadora-staging.vercel.app/*` e `http://localhost:3000/*`). Previews `*-git-*` da Vercel ficam sem mapa (placeholder ou erro do Google); **nunca** liberar `*.vercel.app`.
- **Onde:** card do Monitoramento em viagem / viagem atribuída (140 px), card "Sua viagem" na Home do motorista (180 px), detalhe do frete (260 px).
- **URL:** host fixo `https://www.google.com/maps/embed/v1/directions`, `mode=driving`, cada lugar com `encodeURIComponent`. LGPD: cards do Monitoramento e "Sua viagem" usam `precision: "city"` (padrão) e mandam só "Cidade, UF, Brasil"; logradouro + bairro só no detalhe do frete (`precision: "address"`). Paradas viram `waypoints` (máx. 20) com a mesma precisão. Nunca cliente, motorista, placa, código ou id.
- **Carga:** o iframe só é montado quando o bloco chega a 200 px da tela (IntersectionObserver) e ainda usa `loading="lazy"`; skeleton até o `onLoad`. 30 caminhões não abrem 30 mapas de uma vez.
- **Interação:** uma camada por cima bloqueia arrastar/zoom; com `href`, ela é o link para o frete (com `aria-label` "Abrir frete X") e não ativa o card em volta. No detalhe a camada só bloqueia. iframe fora da ordem de Tab, sem `allowfullscreen`, `title` "Rota de Curitiba/PR a Porto Alegre/RS".
- **Referrer:** `referrerPolicy="strict-origin-when-cross-origin"` (recomendado pela doc do Embed; manda só o domínio, o que a restrição por domínio exige). Não usar `no-referrer`.
- **Sem chave ou sem origem/destino:** placeholder discreto com ícone `Route` e "Curitiba/PR → Porto Alegre/RS" (ou "Origem → Destino"), sem chamar o Google.
- **CSP:** `frame-src https://www.google.com/maps/embed/` em `next.config.ts` (só o caminho do Embed). Sem `sandbox` no iframe.
- **Tamanho:** a doc do Embed diz que mapas com menos de 200 px em qualquer dimensão não são suportados; o card usa 140 px por decisão de produto. Se o Google renderizar mal, subir para 200 px no card.

## Padrões por tipo de tela

### Listagens

Template compartilhado (`components/shared/`):

| Peça | Arquivo |
|------|---------|
| Shell | `list-page.tsx` |
| Busca | `list-search-field.tsx` |
| Chips de status | `status-filter-chips.tsx` |
| Stat tiles | `list-stat-tile.tsx` |
| Card clicável | `clickable-list-card.tsx` (+ `LIST_CARD_INTERACTIVE`) |

Padrão:

- `PageHeader` com título, descrição e ação primária.
- Busca + chips de status quando fizer sentido.
- Stat tiles opcionais.
- `EmptyState` para lista vazia **e** para “sem resultado de filtro”.
- `Skeleton` durante loading (SWR).
- Cards com hover/foco unificado (`ClickableListCard`).
- Paginação: `ListPagination` (mesmo padrão de `DataTable`) com `page`/`pageSize` server-side em Fretes, Frota e Motoristas.

Módulos alinhados: Fretes, Frota, Motoristas, Financeiro (paginação + EmptyState + ListSearchField), Abastecimento (ListSearchField + EmptyState), Manutenção (ListSearchField + chips de status + EmptyState).

### Formulários

- React Hook Form + Zod.
- Erros inline abaixo do campo.
- Botão submit `disabled` durante `isSubmitting`.
- Toast sucesso/erro após mutação.

### Detalhe

- Tabs: Dados | Documentação | Timeline | etc.
- Ações destrutivas com confirmação (AlertDialog).
- Timeline vertical com borda primária à esquerda.

## Componentes reutilizáveis

| Componente | Uso |
|------------|-----|
| `PageHeader` | Título de página |
| `EmptyState` | Lista vazia |
| `FreightStatusBadge` | Status de frete |
| `Skeleton` | Loading genérico |
| `AppSidebar` | Navegação de módulos |
| `CommandPalette` | Atalho Ctrl+K entre módulos |
| `DeliveryChecklist` | Checklist entrega |

## Atalhos

| Atalho | Ação |
|--------|------|
| `Ctrl+K` / `Cmd+K` | Abrir command palette |

## LGPD

Páginas `/termos` e `/privacidade` linkadas no rodapé da landing.

## Checklist de nova tela

- [ ] Permissão RBAC verificada
- [ ] Loading via `<Skeleton />`
- [ ] Empty state
- [ ] Cores de status via `lib/ui/status-colors.ts` / tokens `--status-*`
- [ ] Toast em mutações
- [ ] Responsivo testado (sidebar + drawer)
- [ ] Rota documentada em `BACKEND_API.md`
