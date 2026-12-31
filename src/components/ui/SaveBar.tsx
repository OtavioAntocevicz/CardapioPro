import { Button } from './Button'

type SaveBarProps = { dirty: boolean; onSave: () => void; onDiscard: () => void; saving: boolean }

/** Última linha da página, sempre no mesmo lugar. Não flutua, para não cobrir os campos. */
export function SaveBar({ dirty, onSave, onDiscard, saving }: SaveBarProps) {
  return (
    <div className="card mt-3 flex flex-wrap items-center justify-between gap-3 py-5">
      <p role="status" className={dirty ? 'font-bold' : 'text-muted'}>
        {dirty ? 'Alterações não salvas' : 'Tudo salvo'}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="quiet" disabled={!dirty || saving} onClick={onDiscard}>
          Descartar
        </Button>
        <Button variant="flame" disabled={!dirty} loading={saving} onClick={onSave}>
          Salvar
        </Button>
      </div>
    </div>
  )
}
