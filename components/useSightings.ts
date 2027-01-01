import { useEffect, useMemo, useState } from 'react'
import { sourcesToShow, type MapFilter } from '@/lib/filters'
import { gbifNear } from '@/lib/gbif'
import { obisNear } from '@/lib/obis'
import { mergeSightings, type Fetcher, type Near, type Sighting } from '@/lib/sightings'
import type { MapSpecies } from '@/lib/types'

export type Found = { state: 'idle' | 'loading' | 'done' | 'failed'; items: Sighting[] }
const IDLE: Found = { state: 'idle', items: [] }
const LOADING: Found = { state: 'loading', items: [] }

/** The records around a picked place, kept with the question they answer so a late answer is dropped. Raise `attempt` to ask again. */
export function useSightings(species: MapSpecies, filter: MapFilter, near: Near | null, attempt = 0, fetcher?: Fetcher): Found {
  const question = useMemo(() => near && { species, filter, near, attempt }, [species, filter, near, attempt])
  const [held, setHeld] = useState<{ question: typeof question; found: Found }>({ question: null, found: LOADING })

  useEffect(() => {
    if (!question) return
    const { species, filter, near } = question
    const ctrl = new AbortController()
    const ask = { signal: ctrl.signal, fetcher }
    const show = sourcesToShow(species, filter)
    void Promise.allSettled([
      show.gbif ? gbifNear(species.gbifKey, filter, near, ask) : null,
      show.obis && species.obisName ? obisNear(species.obisName, filter, near, ask) : null,
    ]).then((answers) => {
      if (ctrl.signal.aborted) return
      const [gbif, obis] = answers.map((a) => (a.status === 'fulfilled' ? a.value : null))
      const found: Found =
        gbif || obis ? { state: 'done', items: mergeSightings(gbif ?? [], obis ?? []) } : { state: 'failed', items: [] }
      setHeld({ question, found })
    })
    return () => ctrl.abort()
  }, [question, fetcher])

  if (!question) return IDLE
  return held.question === question ? held.found : LOADING
}
