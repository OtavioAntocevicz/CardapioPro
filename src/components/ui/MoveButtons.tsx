import { ArrowDown, ArrowUp } from 'lucide-react'

type MoveButtonsProps = {
  name: string
  isFirst: boolean
  isLast: boolean
  onMove: (step: -1 | 1) => void
}

const className =
  'flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-30 disabled:hover:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800'

export function MoveButtons({ name, isFirst, isLast, onMove }: MoveButtonsProps) {
  return (
    <div className="flex shrink-0">
      <button type="button" className={className} disabled={isFirst} onClick={() => onMove(-1)} aria-label={`Subir ${name}`} title="Subir">
        <ArrowUp className="h-4 w-4" aria-hidden />
      </button>
      <button type="button" className={className} disabled={isLast} onClick={() => onMove(1)} aria-label={`Descer ${name}`} title="Descer">
        <ArrowDown className="h-4 w-4" aria-hidden />
      </button>
    </div>
  )
}
