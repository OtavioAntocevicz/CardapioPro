/** Só os dígitos com DDD, sem o 55. `null` se não for um telefone brasileiro. */
export function parsePhone(input: string): string | null {
  let digits = input.replace(/\D/g, '')
  if (digits.length > 11 && digits.startsWith('55')) digits = digits.slice(2)
  digits = digits.replace(/^0/, '')
  return /^[1-9]\d{9,10}$/.test(digits) ? digits : null
}

export function formatPhone(digits: string): string {
  return digits.replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3')
}

export function whatsappUrl(digits: string, text?: string): string {
  return `https://wa.me/55${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}
