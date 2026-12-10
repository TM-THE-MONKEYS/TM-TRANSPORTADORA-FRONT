/**
 * Saudação e "frase do dia" do Início. Puro: recebe números já contados.
 */
import { formatFreightRouteShort } from "@/lib/freight/route-label"
import type { FreightOrder } from "@/types"

export type Greeting = "Bom dia" | "Boa tarde" | "Boa noite"

/** 5h–11h59 bom dia, 12h–17h59 boa tarde, resto boa noite. */
export function greetingFor(now: Date): Greeting {
  const h = now.getHours()
  if (h >= 5 && h < 12) return "Bom dia"
  if (h >= 12 && h < 18) return "Boa tarde"
  return "Boa noite"
}

/** "quarta-feira, 10 de dezembro" (pt-BR, minúsculo como no calendário). */
export function formatHomeDate(now: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(now)
}

export function firstName(fullName: string | null | undefined): string | null {
  const name = fullName?.trim()
  if (!name) return null
  return name.split(/\s+/)[0]
}

/** "Boa tarde, Julio" ou só "Boa tarde". */
export function greetingLine(now: Date, fullName?: string | null): string {
  const name = firstName(fullName)
  return name ? `${greetingFor(now)}, ${name}` : greetingFor(now)
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

export function adminPhrase({ emViagem, atencao }: { emViagem: number; atencao: number }): string {
  if (emViagem === 0 && atencao === 0) return "Tudo parado por enquanto."
  const rodando =
    emViagem === 0 ? "Nenhum caminhão rodando" : plural(emViagem, "caminhão rodando", "caminhões rodando")
  const pedem =
    atencao === 0
      ? "nenhum pede atenção"
      : `${atencao} ${atencao === 1 ? "pede" : "pedem"} atenção`
  return `${rodando}, ${pedem}.`
}

/**
 * Operador. `entregasHoje = null` quando a lista de fretes não traz o prazo
 * (back antigo, sem a chave `deadline_at` no ListItem): a frase usa as
 * viagens não iniciadas e sem motorista no lugar, em vez de afirmar "0 entregas".
 */
export function opsPhrase({
  ativos,
  entregasHoje,
  naoIniciadas,
  semMotorista,
}: {
  ativos: number
  entregasHoje: number | null
  naoIniciadas: number
  semMotorista: number
}): string {
  if (ativos === 0) return "Nenhum frete ativo agora."
  const base = plural(ativos, "frete ativo", "fretes ativos")
  if (entregasHoje != null) {
    if (entregasHoje === 0) return `${base}, nenhuma entrega prevista hoje.`
    return `${base}, ${plural(entregasHoje, "entrega prevista", "entregas previstas")} hoje.`
  }
  // "Todos em andamento" só sem frete parado: sem motorista também não anda.
  const parados = [
    naoIniciadas > 0 ? `${naoIniciadas} aguardando início` : null,
    semMotorista > 0 ? `${semMotorista} sem motorista` : null,
  ].filter(Boolean)
  if (parados.length === 0) return `${base}, todos em andamento.`
  return `${base}, ${parados.join(", ")}.`
}

export function financePhrase(aReceber7d: number, formatMoney: (v: number) => string): string {
  if (aReceber7d <= 0) return "Nada a receber nos próximos 7 dias."
  return `${formatMoney(aReceber7d)} a receber nos próximos 7 dias.`
}

/** Em curso (KM inicial registrado) → "Em viagem: A → B"; senão, a próxima. */
export function driverPhrase(
  trip:
    | Pick<FreightOrder, "origin_city" | "origin_state" | "destination_city" | "destination_state" | "stops" | "km_inicial">
    | null
    | undefined,
): string {
  if (!trip) return "Nenhuma viagem atribuída."
  const route = formatFreightRouteShort({ ...trip, stops: [] })
  return trip.km_inicial != null ? `Em viagem: ${route}.` : `Sua próxima viagem: ${route}.`
}
