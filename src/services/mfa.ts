import { getSupabase } from './supabase'

export type AdminAccess = {
  /** `false` quando falta o código do autenticador ou o último tem mais de 48 horas. */
  ok: boolean
  /** Aplicativo já ativado. `null` se a conta ainda usa só a senha. */
  factorId: string | null
}

export async function fetchAdminAccess(): Promise<AdminAccess> {
  const [session, factors] = await Promise.all([
    getSupabase().rpc('admin_session_ok'),
    getSupabase().auth.mfa.listFactors(),
  ])
  if (session.error) throw session.error
  if (factors.error) throw factors.error
  return { ok: session.data === true, factorId: factors.data.totp[0]?.id ?? null }
}

export type NewAuthenticator = { factorId: string; qrCode: string; secret: string; uri: string }

export async function startAuthenticator(): Promise<NewAuthenticator> {
  const { mfa } = getSupabase().auth
  // Uma tentativa abandonada deixa um cadastro pela metade, que impede o próximo.
  const { data: factors, error: listError } = await mfa.listFactors()
  if (listError) throw listError
  for (const f of factors.all.filter((x) => x.status === 'unverified')) await mfa.unenroll({ factorId: f.id })

  const { data, error } = await mfa.enroll({ factorType: 'totp', friendlyName: 'Administração', issuer: 'CardápioPro' })
  if (error) throw error
  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret, uri: data.totp.uri }
}

export async function verifyAuthenticator(factorId: string, code: string): Promise<void> {
  const { error } = await getSupabase().auth.mfa.challengeAndVerify({ factorId, code })
  if (!error) return
  if (error.code === 'mfa_verification_failed') {
    throw new Error('Código errado ou vencido. Use o que aparece agora no aplicativo.')
  }
  throw error
}

/** Confere o código no autenticador já ativado, sem precisar saber qual é. */
export async function verifyActiveAuthenticator(code: string): Promise<void> {
  const { data, error } = await getSupabase().auth.mfa.listFactors()
  if (error) throw error
  await verifyAuthenticator(data.totp[0].id, code)
}
