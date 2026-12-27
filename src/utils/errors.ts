/** Erros do Supabase nem sempre são `instanceof Error`; a mensagem vem no objeto. */
export function errorMessage(err: unknown, fallback: string): string {
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const { message } = err as { message: unknown }
    if (typeof message === 'string' && message) return message
  }
  return fallback
}
