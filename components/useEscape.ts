import { useEffect, useEffectEvent } from 'react'

/** Calls `close` on Escape while `open`, wherever the focus is. */
export function useEscape(open: boolean, close: () => void) {
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === 'Escape') close()
  })
  useEffect(() => {
    if (!open) return
    const listen = (e: KeyboardEvent) => onKey(e)
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  }, [open])
}
