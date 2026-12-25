import { useEffect, useState } from 'react'
import { sourcesToShow, type MapFilter } from '@/lib/filters'
import { gbifNear } from '@/lib/gbif'
import { obisNear } from '@/lib/obis'
import { mergeSightings, type Fetcher, type Near, type Sighting } from '@/lib/sightings'
import type { Species } from '@/lib/types'

export type Found = { state: 'idle' | 'loading' | 'done' | 'failed'; items: Sighting[] }
const IDLE: Found = { state: 'idle', items: [] }
const LOADING: Found = { state: 'loading', items: [] }

/** The records around a picked place, kept with the question they answer so a late answer is dropped. Raise `attempt` to ask again. */
export function useSightings(species: Species, filter: MapFilter, near: Near | null, fetcher?: Fetcher, attempt = 0): Found {
  const key = near ? JSON.stringify([species.gbifKey, filter, near, attempt]) : null
  const [held, setHeld] = useState<{ key: string | null; found: Found }>({ key: null, found: IDLE })

  useEffect(() => {
    if (!near) return
    const ctrl = new AbortController()
    const ask = { signal: ctrl.signal, fetcher }
    const show = sourcesToShow(species, filter)
    const asked = [
      show.gbif ? gbifNear(species.gbifKey, filter, near, ask) : null,
      show.obis && species.obisName ? obisNear(species.obisName, filter, near, ask) : null,
    ]
    void Promise.allSettled(asked).then((answers) => {
      if (ctrl.signal.aborted) return
      const [gbif, obis] = answers.map((a) => (a.status === 'fulfilled' ? a.value : null))
      const found: Found =
        gbif || obis ? { state: 'done', items: mergeSightings(gbif ?? [], obis ?? []) } : { state: 'failed', items: [] }
      setHeld({ key, found })
    })
    return () => ctrl.abort()
  }, [key, fetcher]) // eslint-disable-line react-hooks/exhaustive-deps -- key holds the rest

  if (!key) return IDLE
  return held.key === key ? held.found : LOADING
}
