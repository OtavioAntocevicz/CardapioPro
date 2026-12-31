import { compressImage } from '@/utils/compressImage'
import { LARGE, SMALL, smallPhoto } from '@/utils/photo'
import { getSupabase } from './supabase'

const BUCKET = 'product-images'
const EXTENSION: Record<string, string> = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' }

/** Comprime e envia. Cada envio tem endereço próprio, então a troca aparece na hora. */
export async function uploadImage(
  folder: string,
  file: File,
  options: { maxSize: number; transparent?: boolean },
): Promise<string> {
  const blob = await compressImage(file, options)
  return upload(`${folder}/${crypto.randomUUID()}.${EXTENSION[blob.type] ?? 'png'}`, blob)
}

/** Foto de prato em dois tamanhos. Devolve o endereço da grande; a pequena sai de `smallPhoto`. */
export async function uploadPhoto(folder: string, file: File): Promise<string> {
  const base = `${folder}/${crypto.randomUUID()}`
  const [large, small] = await Promise.all([
    compressImage(file, { maxSize: 1200 }),
    compressImage(file, { maxSize: 400 }),
  ])
  const [url] = await Promise.all([upload(base + LARGE, large), upload(base + SMALL, small)])
  return url
}

async function upload(path: string, blob: Blob): Promise<string> {
  const bucket = getSupabase().storage.from(BUCKET)
  const { error } = await bucket.upload(path, blob, {
    cacheControl: '31536000',
    contentType: blob.type,
  })
  if (error) throw error
  return bucket.getPublicUrl(path).data.publicUrl
}

export function storagePath(url: string | null | undefined): string | null {
  const path = url?.split(`/object/public/${BUCKET}/`)[1]?.split('?')[0]
  return path ? decodeURIComponent(path) : null
}

/**
 * Apaga fotos que deixaram de ser usadas. O dado principal já foi salvo, então uma falha aqui
 * só deixa um arquivo sobrando e não deve virar erro na tela.
 */
export async function removeImages(urls: (string | null | undefined)[]): Promise<void> {
  const files = new Set(urls.flatMap((url) => (url ? [url, smallPhoto(url)] : [])))
  const paths = [...files].map(storagePath).filter((p) => p !== null)
  if (paths.length === 0) return
  const { error } = await getSupabase().storage.from(BUCKET).remove(paths)
  if (error) console.warn('[CardápioPro] Foto antiga não removida:', error.message)
}

/** Apaga pelo caminho e devolve quantos saíram. O Storage aceita até mil por pedido. */
export async function removeFiles(paths: string[]): Promise<number> {
  let removed = 0
  for (let i = 0; i < paths.length; i += 1000) {
    const { data, error } = await getSupabase()
      .storage.from(BUCKET)
      .remove(paths.slice(i, i + 1000))
    if (error) throw error
    removed += data.length
  }
  return removed
}
