'use client'
import { FIRST_YEAR, LAST_YEAR, sourcesToShow, type MapFilter } from '@/lib/filters'
import type { MapSpecies } from '@/lib/types'
import type { SourceStates } from './sourceHealth'

type Props = {
  species: Pick<MapSpecies, 'obisName'>
  filter: MapFilter
  states: SourceStates
  onRetry: () => void
  empty?: boolean
  onAllYears?: () => void
}

/** Says so when a service does not answer, or has nothing to show. */
export function MapMessage({ species, filter, states, onRetry, empty, onAllYears }: Props) {
  const show = sourcesToShow(species, filter)
  const gbif = show.gbif && states.gbif === 'down'
  const obis = show.obis && states.obis === 'down'
  const loading = (show.gbif && states.gbif === 'loading') || (show.obis && states.obis === 'loading')
  const nothing = !!empty && !gbif && !obis && !loading
  const text =
    (gbif || !show.gbif) && (obis || !show.obis)
      ? "Sightings can't load right now."
      : gbif
        ? "GBIF isn't answering. Showing OBIS only."
        : obis
          ? "OBIS isn't answering. Showing GBIF only."
          : loading
            ? 'Loading sightings…'
            : nothing
              ? 'No sightings for these dates.'
              : null
  const allYears = filter.years[0] === FIRST_YEAR && filter.years[1] === LAST_YEAR
  return (
    <div className={gbif || obis || nothing ? 'message' : 'message quiet'} role="status">
      {text && (
        <>
          <span>{text}</span>{' '}
          {(gbif || obis) && (
            <button type="button" onClick={onRetry}>
              Try again
            </button>
          )}
          {nothing && !allYears && (
            <button type="button" onClick={onAllYears}>
              Show all years
            </button>
          )}
        </>
      )}
    </div>
  )
}
