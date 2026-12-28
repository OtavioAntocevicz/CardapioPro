import { getSupabasePublic, isSupabaseConfigured } from './supabase'

const MAX_PER_PAGE_LOAD = 5
const sent = new Set<string>()

/** Falhas de conexão do visitante, avisos do navegador e scripts de extensões. */
const IGNORED = /failed to fetch|networkerror|load failed|network request failed|resizeobserver|script error|aborterror/i

/** Registra o erro para o admin. Não envia usuário nem parâmetros do endereço. */
export function logError(error: unknown): void {
  const { message, stack } =
    typeof error === 'object' && error !== null ? (error as { message?: unknown; stack?: unknown }) : { message: error, stack: null }
  const text = String(message ?? '')
  if (import.meta.env.DEV || !isSupabaseConfigured || !text || IGNORED.test(text)) return
  if (sent.has(text) || sent.size >= MAX_PER_PAGE_LOAD) return
  sent.add(text)
  void getSupabasePublic()
    .rpc('log_client_error', {
      p_message: text,
      p_stack: typeof stack === 'string' ? stack : null,
      p_path: window.location.pathname,
      p_browser: navigator.userAgent,
    })
    .then(
      () => {},
      () => {},
    )
}

export function installErrorLog(): void {
  window.addEventListener('error', (e) => logError(e.error ?? e.message))
  window.addEventListener('unhandledrejection', (e) => logError(e.reason))
}
