/**
 * Dados do responsável pelo CardápioPro, exibidos nos Termos e na Política de privacidade.
 * Campo `null` não aparece na página.
 */
export const LEGAL: {
  updatedAt: string
  companyName: string | null
  /** CNPJ ou CPF, como deve aparecer na página. */
  document: string | null
  contactEmail: string | null
} = {
  updatedAt: '27 de dezembro de 2026',
  companyName: 'Otavio Antocevicz',
  document: null,
  contactEmail: 'otavioantocevicz@gmail.com',
}
