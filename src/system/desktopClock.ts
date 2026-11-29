const clockFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  numberingSystem: 'latn',
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
})

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  calendar: 'gregory',
  numberingSystem: 'latn',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

export function formatDesktopClock(now: Date) {
  return { time: clockFormat.format(now), date: dateFormat.format(now) }
}

export function readDesktopTime() {
  return new Date()
}
