export type OpeningInterval = { open: string; close: string }
/** Sete posições, domingo = 0. Lista vazia é dia fechado. */
export type OpeningHours = OpeningInterval[][]

export const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

export const TIME_ZONES = [
  { id: 'America/Sao_Paulo', label: 'Brasília' },
  { id: 'America/Manaus', label: 'Amazonas, Mato Grosso, MS, Rondônia e Roraima' },
  { id: 'America/Rio_Branco', label: 'Acre' },
  { id: 'America/Noronha', label: 'Fernando de Noronha' },
]

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const DAY = 1440
const WEEK = 7 * DAY

export function parseOpeningHours(raw: unknown): OpeningHours | null {
  if (!Array.isArray(raw) || raw.length !== 7) return null
  const week = raw.map((day: unknown) =>
    Array.isArray(day)
      ? day.filter(
          (i): i is OpeningInterval =>
            typeof i === 'object' && i !== null && TIME.test(i.open) && TIME.test(i.close),
        )
      : [],
  )
  return week.some((d) => d.length > 0) ? week : null
}

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))

export function clock(now: Date, timeZone: string): { weekday: number; minute: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return {
    weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday')),
    minute: Number(get('hour')) * 60 + Number(get('minute')),
  }
}

const label = (weekMinute: number) => {
  const m = weekMinute % DAY
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export type OpenStatus = { open: boolean; text: string }

/** Fechamento igual ou antes da abertura significa que passa da meia-noite. */
export function openStatus(hours: OpeningHours, now: Date, timeZone: string): OpenStatus {
  const { weekday, minute } = clock(now, timeZone)
  const current = weekday * DAY + minute
  const spans = hours.flatMap((day, d) =>
    day.map((i) => {
      const start = d * DAY + minutes(i.open)
      const length = (minutes(i.close) - minutes(i.open) + DAY) % DAY || DAY
      return { start, end: start + length }
    }),
  )
  // Repete a semana antes e depois para tratar a virada de sábado para domingo.
  const all = [-WEEK, 0, WEEK].flatMap((w) => spans.map((s) => ({ start: s.start + w, end: s.end + w })))

  let end = Math.max(-Infinity, ...all.filter((s) => s.start <= current && current < s.end).map((s) => s.end))
  if (end > current) {
    // Emenda horários encostados, como 18:00–00:00 seguido de 00:00–02:00.
    for (let grew = true; grew; ) {
      const next = Math.max(...all.filter((s) => s.start <= end).map((s) => s.end))
      grew = next > end
      end = Math.max(end, next)
    }
    return {
      open: true,
      text: end - current >= DAY * 2 ? 'Aberto agora' : `Aberto agora, fecha às ${label(end)}`,
    }
  }

  const start = Math.min(...all.filter((s) => s.start > current).map((s) => s.start))
  if (!Number.isFinite(start)) return { open: false, text: 'Fechado' }
  const days = Math.floor(start / DAY) - weekday
  const when =
    days === 0 ? '' : days === 1 ? ' amanhã' : ` ${WEEKDAYS[Math.floor(start / DAY) % 7].toLowerCase()}`
  return { open: false, text: `Fechado agora, abre${when} às ${label(start)}` }
}

export function dayText(day: OpeningInterval[]): string {
  if (day.length === 0) return 'Fechado'
  return day
    .map((i) => (i.open === i.close ? '24 horas' : `${i.open} às ${i.close}`))
    .join(' e ')
}

/** Mensagem do primeiro horário incompleto ou sobreposto, ou `null` se estiver tudo certo. */
export function openingHoursError(hours: OpeningHours): string | null {
  for (const [d, day] of hours.entries()) {
    if (day.some((i) => !TIME.test(i.open) || !TIME.test(i.close))) {
      return `${WEEKDAYS[d]}: preencha a abertura e o fechamento.`
    }
    const sorted = [...day].sort((a, b) => minutes(a.open) - minutes(b.open))
    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1]
      if (minutes(prev.close) <= minutes(prev.open) || minutes(prev.close) > minutes(sorted[i].open)) {
        return `${WEEKDAYS[d]}: os dois horários se sobrepõem.`
      }
    }
  }
  return null
}
