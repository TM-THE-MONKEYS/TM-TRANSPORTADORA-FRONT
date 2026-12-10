import { describe, expect, it } from "vitest"
import {
  adminPhrase,
  driverPhrase,
  financePhrase,
  firstName,
  formatHomeDate,
  greetingFor,
  greetingLine,
  opsPhrase,
} from "./greeting"

const at = (h: number, m = 0) => new Date(2026, 11, 10, h, m)

describe("greetingFor", () => {
  it.each([
    [0, "Boa noite"],
    [4, "Boa noite"],
    [5, "Bom dia"],
    [11, "Bom dia"],
    [12, "Boa tarde"],
    [17, "Boa tarde"],
    [18, "Boa noite"],
    [23, "Boa noite"],
  ])("%sh → %s", (h, expected) => {
    expect(greetingFor(at(h))).toBe(expected)
  })

  it("limite 11h59 ainda é bom dia", () => {
    expect(greetingFor(at(11, 59))).toBe("Bom dia")
  })
})

describe("nome e data", () => {
  it("primeiro nome, com espaços extras", () => {
    expect(firstName("  Julio  Hegner ")).toBe("Julio")
    expect(firstName("")).toBeNull()
    expect(firstName(undefined)).toBeNull()
  })

  it("linha de saudação com e sem nome", () => {
    expect(greetingLine(at(9), "Maria Santos")).toBe("Bom dia, Maria")
    expect(greetingLine(at(20), null)).toBe("Boa noite")
  })

  it("data pt-BR com dia da semana", () => {
    expect(formatHomeDate(new Date(2026, 11, 10))).toBe("quinta-feira, 10 de dezembro")
  })
})

describe("frase do dia", () => {
  it("admin: plural, singular e zero", () => {
    expect(adminPhrase({ emViagem: 3, atencao: 2 })).toBe("3 caminhões rodando, 2 pedem atenção.")
    expect(adminPhrase({ emViagem: 1, atencao: 1 })).toBe("1 caminhão rodando, 1 pede atenção.")
    expect(adminPhrase({ emViagem: 2, atencao: 0 })).toBe("2 caminhões rodando, nenhum pede atenção.")
    expect(adminPhrase({ emViagem: 0, atencao: 1 })).toBe("Nenhum caminhão rodando, 1 pede atenção.")
    expect(adminPhrase({ emViagem: 0, atencao: 0 })).toBe("Tudo parado por enquanto.")
  })

  it("operador: entregas hoje quando o prazo é conhecido", () => {
    expect(opsPhrase({ ativos: 5, entregasHoje: 2, naoIniciadas: 1, semMotorista: 0 })).toBe("5 fretes ativos, 2 entregas previstas hoje.")
    expect(opsPhrase({ ativos: 1, entregasHoje: 1, naoIniciadas: 0, semMotorista: 0 })).toBe("1 frete ativo, 1 entrega prevista hoje.")
    expect(opsPhrase({ ativos: 3, entregasHoje: 0, naoIniciadas: 0, semMotorista: 0 })).toBe("3 fretes ativos, nenhuma entrega prevista hoje.")
  })

  it("operador: sem prazo na lista não afirma '0 entregas'", () => {
    expect(opsPhrase({ ativos: 4, entregasHoje: null, naoIniciadas: 2, semMotorista: 0 })).toBe("4 fretes ativos, 2 aguardando início.")
    expect(opsPhrase({ ativos: 4, entregasHoje: null, naoIniciadas: 0, semMotorista: 0 })).toBe("4 fretes ativos, todos em andamento.")
    expect(opsPhrase({ ativos: 0, entregasHoje: null, naoIniciadas: 0, semMotorista: 0 })).toBe("Nenhum frete ativo agora.")
  })

  it("frete sem motorista impede o \"todos em andamento\"", () => {
    expect(opsPhrase({ ativos: 4, entregasHoje: null, naoIniciadas: 0, semMotorista: 1 })).toBe("4 fretes ativos, 1 sem motorista.")
    expect(opsPhrase({ ativos: 4, entregasHoje: null, naoIniciadas: 2, semMotorista: 1 })).toBe(
      "4 fretes ativos, 2 aguardando início, 1 sem motorista.",
    )
  })

  it("financeiro", () => {
    const money = (v: number) => `R$ ${v}`
    expect(financePhrase(1500, money)).toBe("R$ 1500 a receber nos próximos 7 dias.")
    expect(financePhrase(0, money)).toBe("Nada a receber nos próximos 7 dias.")
  })

  it("motorista", () => {
    const trip = { origin_city: "Campinas", origin_state: "SP", destination_city: "Santos", destination_state: "SP", stops: [] }
    expect(driverPhrase({ ...trip, km_inicial: null })).toBe("Sua próxima viagem: Campinas/SP → Santos/SP.")
    expect(driverPhrase({ ...trip, km_inicial: 1200 })).toBe("Em viagem: Campinas/SP → Santos/SP.")
    expect(driverPhrase(null)).toBe("Nenhuma viagem atribuída.")
  })
})
