const variants = {
  primary: '',
  light: 'btn-light',
  quiet: 'btn-quiet',
  flame: 'btn-flame',
  danger: 'btn-danger',
} as const

export type ButtonVariant = keyof typeof variants
export type ButtonSize = 'md' | 'xl'

/** Classes do botão, para usar em `<Link>` e `<a>` sem aninhar um `<button>` dentro do link. */
export function buttonClass(variant: ButtonVariant = 'primary', className = '', size: ButtonSize = 'md'): string {
  return ['btn', variants[variant], size === 'xl' && 'btn-xl', className].filter(Boolean).join(' ')
}
