import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useState } from 'react'
import { GlassTintOptions } from '../design/GlassTintOptions'
import { useAppearance } from '../state/useAppearance'
import { useNotifications } from '../state/useNotifications'
import { calendarGrid, calendarMonthLabel, monthOf, moveMonth } from '../system/desktopCalendar'
import { formatDesktopClock } from '../system/desktopClock'
import { useDesktopTime } from './useDesktopTime'

export function QuickSettings() {
  const { transparency, animations, setTransparency, setAnimations, reset } = useAppearance()

  return (
    <>
      <header className="flyout-heading"><h2>Virtual system controls</h2></header>
      <div className="flyout-content material-content quick-settings">
        <fieldset>
          <legend>Glass tint</legend>
          <GlassTintOptions initialFocus />
        </fieldset>
        <label className="quick-settings__slider">
          <span>Glass transparency</span>
          <output>{transparency}%</output>
          <input type="range" min={0} max={100} value={transparency}
            onChange={(event) => setTransparency(event.currentTarget.valueAsNumber)} />
        </label>
        <label className="quick-settings__check">
          <input type="checkbox" checked={animations} onChange={(event) => setAnimations(event.currentTarget.checked)} />
          <span>Enable animations</span>
        </label>
        <div className="flyout-actions"><button type="button" className="control-tactile" onClick={reset}>Reset appearance</button></div>
      </div>
    </>
  )
}

const weekdays = [
  ['Mon', 'Monday'], ['Tue', 'Tuesday'], ['Wed', 'Wednesday'], ['Thu', 'Thursday'],
  ['Fri', 'Friday'], ['Sat', 'Saturday'], ['Sun', 'Sunday'],
]

export function CalendarFlyout() {
  const now = useDesktopTime()
  const [view, setView] = useState<ReturnType<typeof monthOf> | null>(null)
  const today = monthOf(now)
  const month = view ?? today
  const onCurrentMonth = month.year === today.year && month.month === today.month
  const date = formatDesktopClock(now)
  const label = calendarMonthLabel(month)

  return (
    <>
      <header className="flyout-heading calendar-clock">
        <time dateTime={now.toISOString()}>{date.time} UTC <span>{date.date}</span></time>
      </header>
      <div className="flyout-content material-content">
        <div className="calendar-nav">
          <button className="control-tactile" type="button" aria-label="Previous month" data-overlay-focus="" onClick={() => setView(moveMonth(month, -1))}>
            <ChevronLeft size={15} aria-hidden="true" />
          </button>
          <h2 aria-live="polite">{label}</h2>
          <button className="control-tactile" type="button" aria-label="Next month" onClick={() => setView(moveMonth(month, 1))}>
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>
        <table className="calendar" aria-label={label}>
          <thead><tr>{weekdays.map(([short, full]) => <th key={short} scope="col" abbr={full}>{short}</th>)}</tr></thead>
          <tbody>
            {calendarGrid(month).map((week, index) => (
              <tr key={index}>
                {week.map((day, weekday) => (
                  <td key={weekday} aria-current={onCurrentMonth && day === now.getUTCDate() ? 'date' : undefined}>{day}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flyout-actions"><button className="control-tactile" type="button" onClick={() => setView(null)}>Today</button></div>
      </div>
    </>
  )
}

export function NotificationFlyout() {
  const { notices, markRead, dismiss, clear } = useNotifications()

  return (
    <>
      <header className="flyout-heading">
        <h2>Notifications</h2>
        <button className="overlay-tool" type="button" disabled={!notices.length} onClick={clear}>Clear all</button>
      </header>
      <div className="flyout-content material-content notices">
        {!notices.length && <p role="status">No notifications.</p>}
        {notices.map((notice) => {
          const timestamp = new Date(notice.timestamp)
          const { time, date } = formatDesktopClock(timestamp)
          return (
            <article key={notice.id} className="notice" data-unread={!notice.read} data-severity={notice.severity}>
              <div>
                <h3>{notice.title}</h3>
                <p>{notice.message}</p>
                <small>{notice.source} · <time dateTime={timestamp.toISOString()}>{date}, {time} UTC</time></small>
              </div>
              <div className="notice__actions">
                <button className="control-tactile" type="button" disabled={notice.read} aria-label={`Mark ${notice.title} as read`} title="Mark as read" onClick={() => markRead(notice.id)}>
                  <Check size={13} aria-hidden="true" />
                </button>
                <button className="control-tactile" type="button" aria-label={`Dismiss ${notice.title}`} title="Dismiss" onClick={() => dismiss(notice.id)}>
                  <X size={13} aria-hidden="true" />
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}
