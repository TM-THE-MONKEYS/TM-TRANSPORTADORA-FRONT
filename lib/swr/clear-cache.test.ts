import { describe, expect, it } from "vitest"
import { mutate } from "swr"
import { clearSwrCache } from "./clear-cache"

async function read(key: unknown): Promise<unknown> {
  let seen: unknown = "nunca lido"
  await mutate(
    key as string,
    (current: unknown) => {
      seen = current
      return current
    },
    { revalidate: false },
  )
  return seen
}

describe("clearSwrCache", () => {
  it("apaga chaves string e array do cache global", async () => {
    await mutate("monitor-trucks", { items: [{ plate: "AAA1B23" }] }, { revalidate: false })
    await mutate(["home-finance-due", "2026-09-11", "2026-12-17"], { items: [1] }, { revalidate: false })
    expect(await read("monitor-trucks")).toEqual({ items: [{ plate: "AAA1B23" }] })

    await clearSwrCache(mutate)

    expect(await read("monitor-trucks")).toBeUndefined()
    expect(await read(["home-finance-due", "2026-09-11", "2026-12-17"])).toBeUndefined()
  })
})
