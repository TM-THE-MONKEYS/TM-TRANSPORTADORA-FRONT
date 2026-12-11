/**
 * Mocks trazem usuários demo com senha conhecida: nunca em produção.
 * Sem imports para poder ser usado pelo `next.config.ts`.
 */
export function mockFlagErrorForProduction(env: {
  NODE_ENV?: string
  NEXT_PUBLIC_USE_MOCKS?: string
}): string | null {
  if (env.NODE_ENV !== "production" || env.NEXT_PUBLIC_USE_MOCKS !== "true") return null
  return (
    "NEXT_PUBLIC_USE_MOCKS=true não é aceito em build/execução de produção: " +
    "os mocks têm usuários demo com senha conhecida. Use NEXT_PUBLIC_USE_MOCKS=false " +
    "(ou remova a variável) e configure NEXT_PUBLIC_API_URL. Para dados mock, use `npm run dev`."
  )
}
