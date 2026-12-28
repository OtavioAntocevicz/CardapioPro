const MAX_INPUT_BYTES = 20 * 1024 * 1024

/**
 * Reduz a foto antes do envio. Pratos e banner viram JPEG; com `transparent` (logo) a
 * transparência é mantida, em WebP ou, onde o navegador não gera WebP, em PNG.
 */
export async function compressImage(
  file: File,
  { maxSize, transparent = false }: { maxSize: number; transparent?: boolean },
): Promise<Blob> {
  if (file.size > MAX_INPUT_BYTES) throw new Error('A imagem passa de 20 MB. Escolha uma menor.')

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('Não foi possível ler a imagem. Use um arquivo JPG, PNG ou WebP.')
  }

  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const ctx = canvas.getContext('2d')!
  if (!transparent) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, transparent ? 'image/webp' : 'image/jpeg', 0.82),
  )
  if (!blob) throw new Error('Não foi possível preparar a imagem. Tente outra.')
  return blob
}
