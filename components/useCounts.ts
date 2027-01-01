import { useEffect, useMemo, useState } from 'react'
import { sourcesToShow, type MapFilter } from '@/lib/filters'
import { gbifCount } from '@/lib/gbif'
import { obisCount } from '@/lib/obis'
import type { Fetcher } from '@/lib/sightings'
import type { MapSpecies } from '@/lib/types'

/** null while it loads, and for a service that is not asked */
export type Count = number | 'failed' | null
export type Counts = { gbif: Count; obis: Count }
export const NO_COUNTS: Counts = { gbif: null, obis: null }

/** Every service that is asked has answered, and none has a record. */
export function noRecords(species: Pick<MapSpecies, 'obisName'>, filter: MapFilter, counts: Counts): boolean {
  const show = sourcesToShow(species, filter)
  return (!show.gbif || counts.gbif === 0) && (!show.obis || counts.obis === 0)
}

/** How many records each service has. Kept with the question they answer, so a late answer is never shown for another animal.
 * Asks nothing until there is an animal and a filter. Raise `retry` to ask again. */
export function useCounts(species: MapSpecies | null, filter: MapFilter | null, retry = 0, fetcher?: Fetcher): Counts {
  const question = useMemo(() => species && filter && { species, filter }, [species, filter])
  const [held, setHeld] = useState({ question, counts: NO_COUNTS })

  useEffect(() => {
    if (!question) return
    const { species, filter } = question
    const ctrl = new AbortController()
    const ask = { signal: ctrl.signal, fetcher }
    const show = sourcesToShow(species, filter)
    const keep = async (id: keyof Counts, count: Promise<number>) => {
      const n = await count.catch(() => 'failed' as const)
      if (ctrl.signal.aborted) return
      setHeld((h) => ({ question, counts: { ...(h.question === question ? h.counts : NO_COUNTS), [id]: n } }))
    }
    if (show.gbif) void keep('gbif', gbifCount(species.gbifKey, filter, ask))
    if (show.obis && species.obisName) void keep('obis', obisCount(species.obisName, filter, ask))
    return () => ctrl.abort()
  }, [question, retry, fetcher])

  return held.question === question ? held.counts : NO_COUNTS
}
