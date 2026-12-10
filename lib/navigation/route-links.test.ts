import { describe, expect, it } from "vitest"
import {
  EXTERNAL_LINK_PROPS,
  formatDestinationQuery,
  googleMapsUrl,
  wazeUrl,
} from "./route-links"

const SJC = { city: "São José dos Campos", state: "SP" }

describe("route-links (Waze / Google Maps)", () => {
  it("monta o destino como Cidade, UF, Brasil", () => {
    expect(formatDestinationQuery(SJC)).toBe("São José dos Campos, SP, Brasil")
    expect(formatDestinationQuery({ city: "  Santos ", state: " SP " })).toBe("Santos, SP, Brasil")
  })

  it("Waze: deep link oficial com destino URL-encoded (acentos e espaços)", () => {
    expect(wazeUrl(SJC)).toBe(
      "https://waze.com/ul?q=S%C3%A3o%20Jos%C3%A9%20dos%20Campos%2C%20SP%2C%20Brasil&navigate=yes",
    )
  })

  it("Google Maps: URL de rota sem API key", () => {
    const url = googleMapsUrl(SJC)
    expect(url).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=S%C3%A3o%20Jos%C3%A9%20dos%20Campos%2C%20SP%2C%20Brasil",
    )
    expect(url).not.toMatch(/key=/i)
  })

  it("só o destino vai na URL (nenhum outro parâmetro)", () => {
    const waze = new URL(wazeUrl(SJC)!)
    expect([...waze.searchParams.keys()].sort()).toEqual(["navigate", "q"])
    expect(waze.searchParams.get("q")).toBe("São José dos Campos, SP, Brasil")

    const maps = new URL(googleMapsUrl(SJC)!)
    expect([...maps.searchParams.keys()].sort()).toEqual(["api", "destination"])
  })

  it("caracteres que quebrariam a URL ficam encodados", () => {
    const url = new URL(wazeUrl({ city: "A&B=C#D", state: "SP" })!)
    expect(url.searchParams.get("q")).toBe("A&B=C#D, SP, Brasil")
    expect(url.hash).toBe("")
  })

  it("cidade ou UF vazia → não gera link", () => {
    for (const dest of [{ city: "", state: "SP" }, { city: "Santos", state: null }, {}]) {
      expect(formatDestinationQuery(dest)).toBeNull()
      expect(wazeUrl(dest)).toBeNull()
      expect(googleMapsUrl(dest)).toBeNull()
    }
  })

  it("abre em nova aba com rel noopener noreferrer", () => {
    expect(EXTERNAL_LINK_PROPS).toEqual({ target: "_blank", rel: "noopener noreferrer" })
  })
})
