import { dayText, WEEKDAYS, type OpeningHours, type OpeningInterval } from '@/utils/openingHours'
import { Plus, X } from 'lucide-react'

const MAX_INTERVALS = 2
/** Segunda primeiro, como se lê no Brasil. */
const DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0]

const timeInput =
  'rounded-lg border border-slate-200 bg-white px-2 py-2 text-base tabular-nums focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-slate-600 dark:bg-slate-900/80'
const textButton =
  'inline-flex items-center gap-1 rounded py-1 text-sm font-semibold text-brand-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-brand-300'

export function OpeningHoursEditor({
  value,
  onChange,
}: {
  value: OpeningHours
  onChange: (value: OpeningHours) => void
}) {
  const setDay = (d: number, day: OpeningInterval[]) => onChange(value.map((v, i) => (i === d ? day : v)))
  const setTime = (d: number, index: number, key: keyof OpeningInterval, time: string) =>
    setDay(d, value[d].map((v, i) => (i === index ? { ...v, [key]: time } : v)))

  return (
    <ul className="divide-y divide-slate-200 dark:divide-slate-800">
      {DISPLAY_ORDER.map((d) => {
        const day = value[d]
        return (
          <li key={d} className="grid gap-2 py-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
            <label className="flex h-10 cursor-pointer items-center gap-2.5 font-medium">
              <input
                type="checkbox"
                className="h-4 w-4 accent-brand-600"
                checked={day.length > 0}
                onChange={(e) => setDay(d, e.target.checked ? [{ open: '11:00', close: '22:00' }] : [])}
              />
              {WEEKDAYS[d]}
            </label>
            {day.length === 0 ? (
              <p className="flex h-10 items-center text-slate-600 dark:text-slate-400">Fechado</p>
            ) : (
              <div className="space-y-2">
                {day.map((interval, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      type="time"
                      required
                      className={timeInput}
                      value={interval.open}
                      onChange={(e) => setTime(d, index, 'open', e.target.value)}
                      aria-label={`${WEEKDAYS[d]}, abre às`}
                    />
                    às
                    <input
                      type="time"
                      required
                      className={timeInput}
                      value={interval.close}
                      onChange={(e) => setTime(d, index, 'close', e.target.value)}
                      aria-label={`${WEEKDAYS[d]}, fecha às`}
                    />
                    {day.length > 1 ? (
                      <button
                        type="button"
                        className="rounded-lg p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        onClick={() => setDay(d, day.filter((_, i) => i !== index))}
                        aria-label={`Remover ${dayText([interval])} de ${WEEKDAYS[d]}`}
                      >
                        <X className="h-4 w-4" aria-hidden />
                      </button>
                    ) : null}
                  </div>
                ))}
                <div className="flex flex-wrap gap-x-4">
                  {day.length < MAX_INTERVALS ? (
                    <button
                      type="button"
                      className={textButton}
                      onClick={() => setDay(d, [...day, { open: '18:00', close: '23:00' }])}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden />
                      Outro horário
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className={textButton}
                    onClick={() => onChange(value.map(() => day.map((i) => ({ ...i }))))}
                  >
                    Repetir em todos os dias
                  </button>
                </div>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
