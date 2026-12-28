import { compressImage } from '@/utils/compressImage'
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
  const path = `${folder}/${crypto.randomUUID()}.${EXTENSION[blob.type] ?? 'png'}`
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
  const paths = urls.map(storagePath).filter((p) => p !== null)
  if (paths.length === 0) return
  const { error } = await getSupabase().storage.from(BUCKET).remove(paths)
  if (error) console.warn('[CardápioPro] Foto antiga não removida:', error.message)
}
