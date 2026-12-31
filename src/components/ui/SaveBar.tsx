import { Button } from './Button'

type SaveBarProps = { onSave: () => void; onDiscard: () => void; saving: boolean }

export function SaveBar({ onSave, onDiscard, saving }: SaveBarProps) {
  return (
    <div className="toast" role="status">
      <span className="py-0">Alterações não salvas</span>
      <button type="button" className="btn text-white" disabled={saving} onClick={onDiscard}>
        Descartar
      </button>
      <Button variant="flame" loading={saving} onClick={onSave}>
        Salvar
      </Button>
    </div>
  )
}
