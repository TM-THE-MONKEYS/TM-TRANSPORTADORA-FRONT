import { Suspense } from "react"
import { Fuel, MapPin, Truck, Wallet } from "lucide-react"
import { ForceLightTheme } from "@/components/auth/force-light-theme"
import { LoginForm } from "@/components/auth/login-form"
import { RedirectIfAuthenticated } from "@/components/auth/redirect-if-authenticated"
import { NoTrechoMark } from "@/components/brand/no-trecho-mark"
import { Skeleton } from "@/components/ui/skeleton"
import { siteConfig } from "@/lib/site-config"

const highlights = [
  { icon: Truck, title: "Fretes e frota", text: "Do pedido à entrega, com caminhão e motorista." },
  { icon: MapPin, title: "Motorista no app", text: "Início de viagem, KM e ocorrências pelo celular." },
  { icon: Fuel, title: "Abastecimento e pedágio", text: "Lançados pelo motorista no trecho, direto no frete." },
  { icon: Wallet, title: "Financeiro", text: "Receitas, despesas e comissões sem planilha." },
]

export default function HomePage() {
  const year = new Date().getFullYear()

  return (
    <div className="flex min-h-dvh bg-background">
      <ForceLightTheme />

      {/* Painel da marca (telas grandes) */}
      <section
        aria-label={siteConfig.name}
        className="relative z-10 m-4 hidden w-[65%] overflow-hidden rounded-[2rem] shadow-[0_20px_50px_rgba(2,6,23,0.25)] lg:flex"
      >
        <div
          className="absolute inset-0 scale-105 bg-cover bg-center"
          style={{ backgroundImage: `url(${siteConfig.branding.loginImage})` }}
          role="img"
          aria-label={siteConfig.branding.loginImageAlt}
        />
        <div
          className="absolute inset-0 bg-[linear-gradient(160deg,rgba(2,6,23,0.92)_0%,rgba(2,6,23,0.78)_45%,rgba(2,6,23,0.55)_100%)]"
          aria-hidden
        />

        <div className="relative z-10 flex h-full w-full flex-col px-12 py-10 text-white xl:px-16">
          <NoTrechoMark tone="light" />

          <div className="mt-auto max-w-2xl space-y-8 pb-2">
            <div className="space-y-4">
              <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-balance xl:text-5xl">
                A operação da sua transportadora,{" "}
                <span className="text-white/60">do pátio à entrega.</span>
              </h1>
              <p className="max-w-lg text-base leading-relaxed text-white/70">
                {siteConfig.description}
              </p>
            </div>

            <ul className="grid auto-rows-fr grid-cols-2 gap-3">
              {highlights.map(({ icon: Icon, title, text }) => (
                <li
                  key={title}
                  className="flex h-full items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur-md"
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15"
                    aria-hidden
                  >
                    <Icon className="h-[18px] w-[18px] text-white" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-5">{title}</span>
                    <span className="mt-1 block text-xs leading-5 text-white/65">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Acesso */}
      <main className="flex flex-1 flex-col px-6 py-8 sm:px-10 lg:px-8 xl:px-10">
        <div className="lg:hidden">
          <NoTrechoMark />
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8">
          <div className="mb-6 space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Entrar
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Equipe do escritório entra com e-mail. Motorista entra com CPF e a senha recebida
              do administrador.
            </p>
          </div>

          <Suspense fallback={<Skeleton className="h-72 w-full" />}>
            <RedirectIfAuthenticated />
            <LoginForm variant="inline" />
          </Suspense>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Problemas para acessar?{" "}
            <a
              href={`mailto:${siteConfig.supportEmail}`}
              className="font-medium text-foreground underline-offset-2 hover:underline"
            >
              Fale com o suporte
            </a>
          </p>
        </div>

        <footer className="flex flex-col items-center gap-1 text-center text-xs text-muted-foreground sm:flex-row sm:justify-between lg:flex-col lg:justify-center">
          <span className="font-medium text-foreground/80">{siteConfig.signature}</span>
          <span>
            © {year}{" "}
            <a
              href={siteConfig.companyWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-2 hover:text-foreground hover:underline"
            >
              {siteConfig.company}
            </a>
          </span>
        </footer>
      </main>
    </div>
  )
}
