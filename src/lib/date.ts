import type { H03Event } from './types'

export const WEEKDAYS = ['MO', 'DI', 'MI', 'DO', 'FR', 'SA', 'SO']

export function dateKey(date: Date): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

export function berlinDateKey(value: string | Date): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const parts = new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Europe/Berlin',
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}

export function eventDateKey(event: H03Event): string {
  return event.allDay ? event.start.slice(0, 10) : berlinDateKey(event.start)
}

export function startOfWeek(date: Date): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12)
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7))
  return result
}

export function addDays(date: Date, amount: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + amount)
  return result
}

export function addMonths(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1, 12)
}

export function daysForMonth(anchor: Date): Date[] {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1, 12)
  const gridStart = addDays(first, -((first.getDay() + 6) % 7))
  return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index))
}

export function daysForWeek(anchor: Date): Date[] {
  const monday = startOfWeek(anchor)
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index))
}

export function eventsByDay(events: H03Event[]): Map<string, H03Event[]> {
  const map = new Map<string, H03Event[]>()
  for (const event of events) {
    const key = eventDateKey(event)
    map.set(key, [...(map.get(key) ?? []), event])
  }
  for (const dayEvents of map.values()) dayEvents.sort((a, b) => a.start.localeCompare(b.start))
  return map
}

export function monthLabel(anchor: Date): string {
  const value = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' }).format(anchor)
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function weekLabel(anchor: Date): string {
  const [monday, , , , , , sunday] = daysForWeek(anchor)
  const formatter = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long' })
  if (monday.getMonth() === sunday.getMonth()) return `${monday.getDate()}. – ${formatter.format(sunday)}`
  return `${formatter.format(monday)} – ${formatter.format(sunday)}`
}

export function longDayLabel(key: string): string {
  const date = new Date(`${key}T12:00:00`)
  const value = new Intl.DateTimeFormat('de-DE', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date)
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function formatEventTime(event: H03Event): string {
  if (event.allDay) return 'Ganztägig'
  const formatter = new Intl.DateTimeFormat('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Berlin',
  })
  const start = formatter.format(new Date(event.start))
  return event.end ? `${start}–${formatter.format(new Date(event.end))} Uhr` : `${start} Uhr`
}

export function shortLocation(location: string): string {
  return location.split(',')[0]
}
