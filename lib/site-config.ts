/**
 * Marca da aplicação (ADR 010): o produto é "No Trecho", da The Monkeys.
 * O nome de cada cliente vem da conta (tenant) no /me — nunca fixo aqui.
 */
export const siteConfig = {
  name: "No Trecho",
  shortName: "No Trecho",
  /** Assinatura do produto no login e no rodapé. */
  signature: "No Trecho · por The Monkeys",
  tagline: "Fretes, frota e motoristas da sua transportadora num lugar só.",
  description:
    "Gestão e operação para transportadoras: fretes, frota, motoristas, abastecimento e financeiro, com o motorista no aplicativo.",
  company: "The Monkeys",
  /** Site institucional — landing oficial da organização */
  companyWebsite: "https://www.themonkeys.com.br/",
  locale: "pt-BR",
  currency: "BRL",
  supportEmail: "suporte@themonkeys.com.br",
  demoTenantSlug: "demo-transportadora",
  branding: {
    /**
     * Hero compartilhado login + home hub (`/dashboard/home`).
     * Arquivo: `public/branding/login.jpg`.
     * Override: NEXT_PUBLIC_LOGIN_IMAGE=/branding/outra-foto.jpg
     */
    loginImage: process.env.NEXT_PUBLIC_LOGIN_IMAGE ?? "/branding/login.jpg",
    loginImageAlt: "Caminhão na estrada",
    /** Navbar: PNG transparente recomendado (tema claro = traços escuros). */
    navbarLogo: process.env.NEXT_PUBLIC_NAVBAR_LOGO ?? "/branding/logo.png",
    /** Navbar tema escuro: traços claros em fundo transparente. */
    navbarLogoDark:
      process.env.NEXT_PUBLIC_NAVBAR_LOGO_DARK ?? "/branding/logo-dark.png",
    navbarLogoAlt: "The Monkeys — ir para o início",
  },
} as const

/** Cabeçalho do painel: "The Monkeys | <nome da conta>" (ADR 010). */
export function accountBrand(tenantName?: string | null): string {
  const name = tenantName?.trim()
  return name ? `${siteConfig.company} | ${name}` : siteConfig.company
}
