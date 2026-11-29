import { useEffect, useState } from 'react'
import { readDesktopTime } from '../system/desktopClock'

export function useDesktopTime() {
  const [now, setNow] = useState(readDesktopTime)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(readDesktopTime()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  return now
}
