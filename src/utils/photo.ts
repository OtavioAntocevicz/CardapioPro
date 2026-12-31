/** Fotos de prato sobem em dois tamanhos: `<id>-g.jpg` (grande) e `<id>-p.jpg` (pequena). */
export const LARGE = '-g.jpg'
export const SMALL = '-p.jpg'

/** Versão pequena da foto. As enviadas antes dos dois tamanhos só têm a original. */
export function smallPhoto(url: string): string {
  return url.endsWith(LARGE) ? url.slice(0, -LARGE.length) + SMALL : url
}
