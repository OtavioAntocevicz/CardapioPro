import { ArrowDown, ArrowUp } from 'lucide-react'

type MoveButtonsProps = {
  name: string
  isFirst: boolean
  isLast: boolean
  onMove: (step: -1 | 1) => void
}

export function MoveButtons({ name, isFirst, isLast, onMove }: MoveButtonsProps) {
  return (
    <div className="flex shrink-0">
      <button type="button" className="icon-btn" disabled={isFirst} onClick={() => onMove(-1)} aria-label={`Subir ${name}`}>
        <ArrowUp size={19} aria-hidden />
      </button>
      <button type="button" className="icon-btn" disabled={isLast} onClick={() => onMove(1)} aria-label={`Descer ${name}`}>
        <ArrowDown size={19} aria-hidden />
      </button>
    </div>
  )
}
