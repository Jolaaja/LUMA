export type WeekStart = 0 | 1

export function calendarDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function moveCalendarMonth(dateKey: string, amount: number): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  const targetMonth = new Date(year, month - 1 + amount, 1, 12)
  const lastDay = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0, 12).getDate()
  targetMonth.setDate(Math.min(day, lastDay))
  return calendarDateKey(targetMonth)
}

export function calendarMonthGrid(dateKey: string, weekStartsOn: WeekStart): string[] {
  const [year, month] = dateKey.split('-').map(Number)
  const first = new Date(year, month - 1, 1, 12)
  const firstOffset = (first.getDay() - weekStartsOn + 7) % 7
  const start = new Date(year, month - 1, 1 - firstOffset, 12)
  const last = new Date(year, month, 0, 12)
  const lastOffset = (weekStartsOn + 6 - last.getDay() + 7) % 7
  const end = new Date(year, month - 1, last.getDate() + lastOffset, 12)
  const result: string[] = []
  for (const date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
    result.push(calendarDateKey(date))
  }
  return result
}
