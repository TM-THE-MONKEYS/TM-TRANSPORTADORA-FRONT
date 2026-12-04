import { siteConfig } from "@/lib/site-config"

type AppFooterProps = {
  year?: number
}

/** Rodapé do painel com a assinatura do produto (ADR 010). */
export function AppFooter({ year = new Date().getFullYear() }: AppFooterProps) {
  return (
    <footer className="border-t border-border/60 bg-chrome px-4 py-3 text-chrome-foreground md:px-6">
      <div className="flex flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-medium text-foreground/80">{siteConfig.signature}</span>
        </p>
        <p>
          © {year}{" "}
          <a
            href={siteConfig.companyWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-2 hover:text-foreground hover:underline"
          >
            {siteConfig.company}
          </a>
          . Todos os direitos reservados.
        </p>
      </div>
    </footer>
  )
}
