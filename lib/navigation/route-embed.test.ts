import { describe, expect, it } from "vitest"
import {
  ROUTE_EMBED_BASE_URL,
  ROUTE_EMBED_MAX_WAYPOINTS,
  buildRouteEmbedUrl,
  formatRoutePlaceQuery,
  freightRoutePlaces,
  routeMapPlaceholderLabel,
  routeMapTitle,
} from "./route-embed"
import { monitorStateShowsRouteMap, type MonitorState } from "@/lib/fleet/monitor-status"

const CWB = { city: "Curitiba", state: "PR" }
const SJC = { city: "São José dos Campos", state: "SP" }
const POA = { city: "Porto Alegre", state: "RS" }

describe("formatRoutePlaceQuery", () => {
  it("Cidade, UF, Brasil quando não há endereço", () => {
    expect(formatRoutePlaceQuery({ city: " Curitiba ", state: " PR " })).toBe("Curitiba, PR, Brasil")
  })

  it("padrão (city) ignora logradouro e bairro (LGPD)", () => {
    expect(
      formatRoutePlaceQuery({ ...CWB, street: "Rua XV de Novembro, 100", neighborhood: "Centro" }),
    ).toBe("Curitiba, PR, Brasil")
  })

  it("precision address usa logradouro e bairro quando houver", () => {
    expect(
      formatRoutePlaceQuery({ ...CWB, street: "Rua XV de Novembro, 100", neighborhood: "Centro" }, "address"),
    ).toBe("Rua XV de Novembro, 100, Centro, Curitiba, PR, Brasil")
  })

  it("address: bairro sozinho (sem logradouro) não entra", () => {
    expect(formatRoutePlaceQuery({ ...CWB, neighborhood: "Centro" }, "address")).toBe("Curitiba, PR, Brasil")
  })

  it("null sem cidade ou UF", () => {
    expect(formatRoutePlaceQuery({ city: "Curitiba", state: "" })).toBeNull()
    expect(formatRoutePlaceQuery({ city: "  ", state: "PR" })).toBeNull()
    expect(formatRoutePlaceQuery(null)).toBeNull()
  })
})

describe("buildRouteEmbedUrl", () => {
  it("host fixo, directions, mode=driving e lugares URL-encoded", () => {
    const url = buildRouteEmbedUrl({ apiKey: "abc", origin: SJC, destination: POA })
    expect(url).toBe(
      `${ROUTE_EMBED_BASE_URL}?key=abc` +
        "&origin=S%C3%A3o%20Jos%C3%A9%20dos%20Campos%2C%20SP%2C%20Brasil" +
        "&destination=Porto%20Alegre%2C%20RS%2C%20Brasil&mode=driving",
    )
    const parsed = new URL(url!)
    expect(parsed.origin).toBe("https://www.google.com")
    expect(parsed.pathname).toBe("/maps/embed/v1/directions")
    expect(parsed.searchParams.get("mode")).toBe("driving")
    expect(parsed.searchParams.get("origin")).toBe("São José dos Campos, SP, Brasil")
  })

  it("caracteres especiais não escapam do parâmetro nem trocam o host", () => {
    const url = buildRouteEmbedUrl({
      apiKey: "k&x=1",
      origin: { city: "A&key=evil#/", state: "PR" },
      destination: { city: "https://evil.example/?", state: "SC" },
    })!
    const parsed = new URL(url)
    expect(parsed.host).toBe("www.google.com")
    expect(parsed.hash).toBe("")
    expect(parsed.searchParams.getAll("key")).toEqual(["k&x=1"])
    expect(parsed.searchParams.get("origin")).toBe("A&key=evil#/, PR, Brasil")
    expect(parsed.searchParams.get("destination")).toBe("https://evil.example/?, SC, Brasil")
  })

  it("sem chave (vazia, espaços ou ausente) → null, sem chamar o Google", () => {
    expect(buildRouteEmbedUrl({ apiKey: "", origin: CWB, destination: POA })).toBeNull()
    expect(buildRouteEmbedUrl({ apiKey: "   ", origin: CWB, destination: POA })).toBeNull()
    expect(buildRouteEmbedUrl({ apiKey: undefined, origin: CWB, destination: POA })).toBeNull()
  })

  it("sem origem ou destino → null", () => {
    expect(buildRouteEmbedUrl({ apiKey: "abc", origin: { city: "Curitiba" }, destination: POA })).toBeNull()
    expect(buildRouteEmbedUrl({ apiKey: "abc", origin: CWB, destination: null })).toBeNull()
  })

  it("paradas viram waypoints separados por | (no máximo 20), ignorando as incompletas", () => {
    const stops = Array.from({ length: 25 }, (_, i) => ({ city: `Cidade ${i}`, state: "SC" }))
    const url = buildRouteEmbedUrl({
      apiKey: "abc",
      origin: CWB,
      destination: POA,
      waypoints: [{ city: "", state: "SC" }, ...stops],
    })!
    const waypoints = new URL(url).searchParams.get("waypoints")!.split("|")
    expect(waypoints).toHaveLength(ROUTE_EMBED_MAX_WAYPOINTS)
    expect(waypoints[0]).toBe("Cidade 0, SC, Brasil")
  })

  it("LGPD: sem precision (cards e Home) a URL não leva logradouro nem bairro", () => {
    const withAddress = {
      origin: { ...CWB, street: "Rua das Flores, 123", neighborhood: "Batel" },
      destination: { ...POA, street: "Av. Ipiranga, 50", neighborhood: "Azenha" },
      waypoints: [{ city: "Joinville", state: "SC", street: "Rua Parada, 9" }],
    }
    const url = buildRouteEmbedUrl({ apiKey: "abc", ...withAddress })!
    const params = new URL(url).searchParams
    expect(params.get("origin")).toBe("Curitiba, PR, Brasil")
    expect(params.get("destination")).toBe("Porto Alegre, RS, Brasil")
    expect(params.get("waypoints")).toBe("Joinville, SC, Brasil")
    expect(decodeURIComponent(url)).not.toMatch(/Rua|Av\.|Batel|Azenha/)
    expect(buildRouteEmbedUrl({ apiKey: "abc", ...withAddress, precision: "city" })).toBe(url)
  })

  it("precision address (detalhe do frete) inclui logradouro na origem, destino e paradas", () => {
    const url = buildRouteEmbedUrl({
      apiKey: "abc",
      origin: { ...CWB, street: "Rua das Flores, 123", neighborhood: "Batel" },
      destination: POA,
      waypoints: [{ city: "Joinville", state: "SC", street: "Rua Parada, 9" }],
      precision: "address",
    })!
    const params = new URL(url).searchParams
    expect(params.get("origin")).toBe("Rua das Flores, 123, Batel, Curitiba, PR, Brasil")
    expect(params.get("destination")).toBe("Porto Alegre, RS, Brasil")
    expect(params.get("waypoints")).toBe("Rua Parada, 9, Joinville, SC, Brasil")
  })

  it("sem paradas, não envia waypoints", () => {
    const url = buildRouteEmbedUrl({ apiKey: "abc", origin: CWB, destination: POA, waypoints: [] })!
    expect(new URL(url).searchParams.has("waypoints")).toBe(false)
  })
})

describe("freightRoutePlaces", () => {
  it("só campos de lugar; paradas em ordem de sequência", () => {
    const places = freightRoutePlaces({
      origin_city: "Curitiba",
      origin_state: "PR",
      origin_street: "Rua A, 1",
      origin_neighborhood: "Centro",
      destination_city: "Porto Alegre",
      destination_state: "RS",
      stops: [
        { sequence: 2, city: "Florianópolis", state: "SC" },
        { sequence: 1, city: "Joinville", state: "SC" },
      ],
    })
    expect(places.origin).toEqual({ city: "Curitiba", state: "PR", street: "Rua A, 1", neighborhood: "Centro" })
    expect(places.waypoints.map((w) => w.city)).toEqual(["Joinville", "Florianópolis"])
  })

  it("URL do frete não leva cliente, código nem id", () => {
    const freight = {
      id: "frt-123",
      code: "FRT-0042",
      customer_name: "Cliente Fulano",
      origin_city: "Curitiba",
      origin_state: "PR",
      destination_city: "Porto Alegre",
      destination_state: "RS",
    }
    const url = buildRouteEmbedUrl({ apiKey: "abc", ...freightRoutePlaces(freight) })!
    expect(url).not.toMatch(/frt-123|FRT-0042|Fulano/i)
  })
})

describe("títulos e placeholder", () => {
  it("title acessível do iframe", () => {
    expect(routeMapTitle(CWB, POA)).toBe("Rota de Curitiba/PR a Porto Alegre/RS")
    expect(routeMapTitle(CWB, { city: "Porto Alegre" })).toBe("Rota do frete")
  })

  it("placeholder Origem → Destino", () => {
    expect(routeMapPlaceholderLabel(CWB, POA)).toBe("Curitiba/PR → Porto Alegre/RS")
    expect(routeMapPlaceholderLabel(null, undefined)).toBe("Origem → Destino")
  })
})

describe("monitorStateShowsRouteMap", () => {
  it("mapa só em viagem e viagem atribuída/aguardando início", () => {
    const expected: Record<MonitorState, boolean> = {
      em_viagem: true,
      aguardando_inicio: true,
      parado: false,
      manutencao: false,
      inativo: false,
    }
    for (const [state, shows] of Object.entries(expected)) {
      expect(monitorStateShowsRouteMap(state as MonitorState)).toBe(shows)
    }
  })
})
