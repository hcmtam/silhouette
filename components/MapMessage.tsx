'use client'
import { sourcesToShow, type MapFilter } from '@/lib/filters'
import type { Species } from '@/lib/types'
import type { SourceStates } from './Globe'

type Props = { species: Species; filter: MapFilter; states: SourceStates; onRetry: () => void }

/** Says so when a service does not answer, and what the map still shows. */
export function MapMessage({ species, filter, states, onRetry }: Props) {
  const show = sourcesToShow(species, filter)
  const gbif = show.gbif && states.gbif === 'down'
  const obis = show.obis && states.obis === 'down'
  const text =
    (gbif || !show.gbif) && (obis || !show.obis)
      ? "Sightings can't load right now."
      : gbif
        ? "GBIF isn't answering. Showing OBIS only."
        : obis
          ? "OBIS isn't answering. Showing GBIF only."
          : (show.gbif && states.gbif === 'loading') || (show.obis && states.obis === 'loading')
            ? 'Loading sightings…'
            : null
  return (
    <div className={gbif || obis ? 'message' : 'message quiet'} role="status">
      {text && (
        <>
          <span>{text}</span>{' '}
          {(gbif || obis) && (
            <button type="button" onClick={onRetry}>
              Try again
            </button>
          )}
        </>
      )}
    </div>
  )
}
