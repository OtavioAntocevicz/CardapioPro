import { useEffect, useMemo } from 'react'

/** Endereço temporário para mostrar um arquivo do aparelho antes de enviar. */
export function useObjectUrl(file: File | null): string | null {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  return url
}
