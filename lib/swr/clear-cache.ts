import type { ScopedMutator } from "swr"

/**
 * Apaga todo o cache SWR sem refazer as requisições. As chaves do app não
 * levam usuário nem tenant: sem isto, depois de sair e entrar com outra conta
 * na mesma aba, as telas mostrariam por um instante os dados da conta anterior.
 */
export function clearSwrCache(mutate: ScopedMutator): Promise<unknown> {
  return mutate(() => true, undefined, { revalidate: false })
}
