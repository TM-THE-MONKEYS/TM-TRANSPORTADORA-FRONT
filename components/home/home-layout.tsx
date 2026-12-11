import { AppCanvas } from "@/components/layout/app-canvas"

/** Moldura do Início: largura de leitura, respiro e as 2 colunas no `lg`. */
export function HomeLayout({
  greeting,
  today,
  main,
  side,
  footer,
}: {
  greeting: React.ReactNode
  today?: React.ReactNode
  main?: React.ReactNode
  side?: React.ReactNode
  footer?: React.ReactNode
}) {
  return (
    <AppCanvas>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-4 pt-1 md:gap-8 md:pt-3">
        {greeting}
        {today}
        {main || side ? (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
            {main ? <div className="flex min-w-0 flex-col gap-6">{main}</div> : null}
            {side ? <div className="flex min-w-0 flex-col gap-6">{side}</div> : null}
          </div>
        ) : null}
        {footer}
      </div>
    </AppCanvas>
  )
}
