# App Shell — Guia de Reuso

Layout padrão da The Monkeys: dois componentes de header empilhados, faixa de navegação horizontal, conteúdo principal e footer.

## Estrutura de arquivos

```
components/layout/
  app-header.tsx       # Row 1 — logo + marca + ações do usuário
  app-nav-strip.tsx    # Row 2 — faixa de módulos (scroll horizontal no mobile)
  app-footer.tsx       # Footer — copyright dinâmico
  dashboard-shell.tsx  # Wrapper: empilha os 4 blocos acima

components/home/
  home-view.tsx        # Início (pós-login): escolhe a versão pelo papel
  home-ui.tsx          # HomeSection, erro por bloco, foco e entrada

hooks/
  use-active-route.ts  # Comparação de rota ativa (href exato ou prefixo)
```

## O que MUDA ao portar para outra aplicação

| Arquivo | O que trocar |
|---|---|
| `lib/site-config.ts` | `name`, `company`, `navbarBrand`, `supportEmail`, logos |
| `lib/rbac/permissions.ts` | `DASHBOARD_MODULE_ROUTES` (adicionar/remover módulos) |
| `lib/navigation/nav-icons.ts` | Mapear ícones para as novas rotas |
| `app/globals.css` | Tokens de cor (`--primary`, `--chart-*`, `--status-*`) |

## O que NÃO muda

- `AppHeader`, `AppNavStrip`, `AppFooter`, `DashboardShell` — nenhuma string de marca ou rota hardcoded
- Blocos do Início (`HomeSection`, `TodayStats`, `NeedsYouList`, `QuickActions`) — recebem tudo via props; os dados vêm de `lib/home/*` e dos hooks `use-home-*`

## Checklist de customização para um novo app

- [ ] Atualizar `lib/site-config.ts` (nome, empresa, logos)
- [ ] Definir `DASHBOARD_MODULE_ROUTES` com as rotas do novo domínio
- [ ] Mapear ícones em `lib/navigation/nav-icons.ts`
- [ ] Ajustar tokens de cor em `app/globals.css` se a identidade visual mudar
- [ ] Revisar as ações rápidas e pendências em `lib/home/` para o novo domínio

## Fluxo de dados

```
siteConfig (lib/site-config.ts)
  └─► AppHeader (logo, marca, homeRoute)
  └─► AppFooter (companyName)

DASHBOARD_MODULE_ROUTES → getAllowedNavRoutes(role, permissions)
  └─► AppNavStrip (faixa horizontal, estado ativo via useActiveRoute)
  └─► Início → atalhos do menu para papel sem dados próprios
```
