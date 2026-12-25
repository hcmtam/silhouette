import { useEffect, useState } from 'react'
import { sourcesToShow, type MapFilter } from '@/lib/filters'
import { gbifCount } from '@/lib/gbif'
import { obisCount } from '@/lib/obis'
import type { Fetcher } from '@/lib/sightings'
import type { Species } from '@/lib/types'

/** null while it loads */
export type Count = number | 'failed' | null
type Counts = { gbif: Count; obis: Count }
const NONE: Counts = { gbif: null, obis: null }

/** How many records each service has. Kept with the question they answer, so a late answer is never shown for another animal.
 * Raise `retry` to ask again. */
export function useCounts(species: Species, filter: MapFilter, fetcher?: Fetcher, retry = 0): Counts {
  const { gbifKey, obisName } = species
  const { source, month } = filter
  const [first, last] = filter.years
  const key = [gbifKey, first, last, month, source].join()
  const [held, setHeld] = useState({ key, counts: NONE })

  useEffect(() => {
    const ctrl = new AbortController()
    const ask = { signal: ctrl.signal, fetcher }
    const f: MapFilter = { years: [first, last], month, source }
    const show = sourcesToShow({ obisName }, f)
    const keep = (id: keyof Counts, count: Promise<number>) =>
      count
        .catch(() => 'failed' as const)
        .then((n) => {
          if (ctrl.signal.aborted) return
          setHeld((h) => ({ key, counts: { ...(h.key === key ? h.counts : NONE), [id]: n } }))
        })
    if (show.gbif) void keep('gbif', gbifCount(gbifKey, f, ask))
    if (show.obis && obisName) void keep('obis', obisCount(obisName, f, ask))
    return () => ctrl.abort()
  }, [key, gbifKey, obisName, first, last, month, source, fetcher, retry])

  return held.key === key ? held.counts : NONE
}
