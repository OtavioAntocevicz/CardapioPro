import { Switch } from '@/components/ui/Switch'
import { dayText, WEEKDAYS, type OpeningHours, type OpeningInterval } from '@/utils/openingHours'
import { Plus, X } from 'lucide-react'

const MAX_INTERVALS = 2
/** Segunda primeiro, como se lê no Brasil. */
const DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0]

type OpeningHoursEditorProps = { value: OpeningHours; onChange: (value: OpeningHours) => void }

export function OpeningHoursEditor({ value, onChange }: OpeningHoursEditorProps) {
  const setDay = (d: number, day: OpeningInterval[]) => onChange(value.map((v, i) => (i === d ? day : v)))
  const setTime = (d: number, index: number, key: keyof OpeningInterval, time: string) =>
    setDay(d, value[d].map((v, i) => (i === index ? { ...v, [key]: time } : v)))
  const firstOpen = DISPLAY_ORDER.find((d) => value[d].length > 0)

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>Horário</h2>
        {firstOpen === undefined ? null : (
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => onChange(value.map(() => value[firstOpen].map((i) => ({ ...i }))))}
          >
            Repetir {WEEKDAYS[firstOpen].toLowerCase()} em todos
          </button>
        )}
      </div>
      <ul className="mt-3">
        {DISPLAY_ORDER.map((d) => {
          const day = value[d]
          return (
            <li key={d} className="grid grid-cols-[84px_56px_minmax(0,1fr)] gap-x-2.5 border-t border-line py-2 first:border-t-0">
              <strong className="flex min-h-12 items-center">{WEEKDAYS[d]}</strong>
              <div className="flex h-12 items-center">
                <Switch
                  checked={day.length > 0}
                  label={`${WEEKDAYS[d]}, aberto`}
                  onChange={(open) => setDay(d, open ? [{ open: '11:00', close: '22:00' }] : [])}
                />
              </div>
              {day.length === 0 ? (
                <p className="flex min-h-12 items-center text-muted">Fechado</p>
              ) : (
                <div className="grid min-w-0 grid-cols-1 gap-2 max-sm:col-span-3 sm:pl-2">
                  {day.map((interval, index) => (
                    <div key={index} className="flex items-center gap-2">
                      {(['open', 'close'] as const).map((key) => (
                        <span key={key} className="contents">
                          {key === 'close' ? 'às' : null}
                          <input
                            type="time"
                            required
                            className="control min-h-12 min-w-0 max-w-[132px] flex-1 px-3 max-sm:px-2.5 tabular-nums"
                            value={interval[key]}
                            onChange={(e) => setTime(d, index, key, e.target.value)}
                            aria-label={`${WEEKDAYS[d]}, ${key === 'open' ? 'abre' : 'fecha'} às`}
                          />
                        </span>
                      ))}
                      {index > 0 ? (
                        <button
                          type="button"
                          className="icon-btn shrink-0"
                          onClick={() => setDay(d, day.filter((_, i) => i !== index))}
                          aria-label={`Remover ${dayText([interval])} de ${WEEKDAYS[d]}`}
                        >
                          <X size={18} aria-hidden />
                        </button>
                      ) : day.length < MAX_INTERVALS ? (
                        <button
                          type="button"
                          className="icon-btn shrink-0"
                          onClick={() => setDay(d, [...day, { open: '18:00', close: '23:00' }])}
                          aria-label={`Outro horário em ${WEEKDAYS[d]}`}
                          title="Outro horário no mesmo dia"
                        >
                          <Plus size={18} aria-hidden />
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
