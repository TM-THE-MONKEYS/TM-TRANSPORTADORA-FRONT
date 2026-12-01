import { z } from "zod"

export const passwordSchema = z
  .string()
  .min(8, "Mínimo 8 caracteres")
  .regex(/[A-Z]/, "Precisa de uma letra maiúscula")
  .regex(/[0-9]/, "Precisa de um número")

/** Sorteio criptográfico sem viés: descarta a sobra que favoreceria os primeiros índices. */
function randomIndex(size: number): number {
  const limit = 256 - (256 % size)
  const buffer = new Uint8Array(1)
  do crypto.getRandomValues(buffer)
  while (buffer[0] >= limit)
  return buffer[0] % size
}

/** Senha provisória legível — 1 maiúscula, 1 número, 8 aleatórios. */
export function generateProvisionalPassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ"
  const lower = "abcdefghjkmnpqrstuvwxyz"
  const digits = "23456789"
  const pick = (s: string) => s[randomIndex(s.length)]
  const rest = Array.from({ length: 8 }, () => pick(upper + lower + digits)).join("")
  return `${pick(upper)}${pick(digits)}${rest}`
}
