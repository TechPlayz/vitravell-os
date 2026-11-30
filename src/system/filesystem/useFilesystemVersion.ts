import { useEffect, useState } from 'react'
import { subscribeFilesystem } from './filesystem'

export function useFilesystemVersion() {
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const refresh = () => setVersion((value) => value + 1)
    const unsubscribe = subscribeFilesystem(refresh)
    window.addEventListener('focus', refresh)
    return () => {
      unsubscribe()
      window.removeEventListener('focus', refresh)
    }
  }, [])
  return version
}
