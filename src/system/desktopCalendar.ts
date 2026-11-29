export interface CalendarMonth {
  year: number
  month: number
}

const monthFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC', calendar: 'gregory', numberingSystem: 'latn', month: 'long', year: 'numeric',
})

export function monthOf(date: Date): CalendarMonth {
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() }
}

export function utcDate({ year, month }: CalendarMonth, day = 1) {
  const date = new Date(0)
  date.setUTCFullYear(year, month, day)
  return date
}

export function moveMonth(month: CalendarMonth, delta: number) {
  return monthOf(utcDate({ ...month, month: month.month + delta }))
}

export function calendarMonthLabel(month: CalendarMonth) {
  return monthFormat.format(utcDate(month))
}

export function calendarGrid(month: CalendarMonth) {
  const offset = (utcDate(month).getUTCDay() + 6) % 7
  const days = utcDate(moveMonth(month, 1), 0).getUTCDate()
  return Array.from({ length: Math.ceil((offset + days) / 7) }, (_, week) => (
    Array.from({ length: 7 }, (_, index) => {
      const day = week * 7 + index - offset + 1
      return day > 0 && day <= days ? day : null
    })
  ))
}
