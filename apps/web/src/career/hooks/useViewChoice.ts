import { useEffect, useState } from 'react'

export type ViewChoice = 'map' | 'list'
const KEY = 'career.view'

function read(): ViewChoice {
  try { return localStorage.getItem(KEY) === 'list' ? 'list' : 'map' } catch { return 'map' }
}

// The student's choice of map or list is kept on this device. If storage is blocked I fall back to the map
export function useViewChoice(): [ViewChoice, (v: ViewChoice) => void] {
  const [choice, setChoice] = useState<ViewChoice>(read)
  const set = (v: ViewChoice) => {
    setChoice(v)
    try { localStorage.setItem(KEY, v) } catch { /* storage blocked */ }
  }
  return [choice, set]
}

const PHONE = '(max-width: 767px)'

// Below md the map is too wide to use, so phones always get the list
export function useIsPhone(): boolean {
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && window.matchMedia(PHONE).matches)
  useEffect(() => {
    const mq = window.matchMedia(PHONE)
    const on = () => setPhone(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return phone
}
