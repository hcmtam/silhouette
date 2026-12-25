import { MONTHS } from './months'

/** "2026-01-02T19:12", "2019-07", "2019" or "a/b" (the first counts) in words; null when it is no date. */
export function sightingDate(v: string | null): string | null {
  const hit = v?.match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?(?=$|[T/ ])/)
  if (!hit) return null
  const [, y, m, d] = hit
  const month = m && MONTHS[Number(m) - 1]
  return [d && month ? Number(d) : '', month, y].filter(Boolean).join(' ')
}
