/**
 * Dados do responsável pelo CardápioPro, exibidos nos Termos e na Política de privacidade.
 * PREENCHER antes de divulgar o site: a LGPD exige identificar o responsável e um contato.
 * Enquanto estiverem `null`, as páginas indicam só o Suporte do painel.
 */
export const LEGAL: {
  updatedAt: string
  companyName: string | null
  /** CNPJ ou CPF, como deve aparecer na página. */
  document: string | null
  contactEmail: string | null
} = {
  updatedAt: '27 de dezembro de 2026',
  companyName: null,
  document: null,
  contactEmail: null,
}
