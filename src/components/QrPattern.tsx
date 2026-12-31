import { useMemo } from 'react'
import { create } from 'qrcode'

type QrPatternProps = { value: string; label: string; className?: string }

/** QR Code desenhado na tela. O arquivo para imprimir sai de `utils/menuQr`. */
export function QrPattern({ value, label, className }: QrPatternProps) {
  const { size, path } = useMemo(() => {
    const { modules } = create(value, { errorCorrectionLevel: 'M' })
    let d = ''
    for (let y = 0; y < modules.size; y++) {
      for (let x = 0; x < modules.size; x++) {
        if (modules.get(y, x)) d += `M${x} ${y}h1v1h-1z`
      }
    }
    return { size: modules.size, path: d }
  }, [value])

  return (
    <svg className={className} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <path d={path} fill="#181715" />
    </svg>
  )
}
