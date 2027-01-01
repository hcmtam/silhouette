'use client'
import { habitatPage, habitatShown, type HabitatChoice, type HabitatKind } from '@/lib/habitat'
import type { HabitatMaps } from '@/lib/types'
import type { SourceState } from './sourceHealth'

const KINDS: [HabitatKind, string, string][] = [
  ['range', 'Expert range', 'where experts say it lives'],
  ['model', 'Modelled habitat', 'a computer estimate made from sightings'],
]

type Props = {
  maps: HabitatMaps
  choice: HabitatChoice
  state: SourceState
  onChange: (c: HabitatChoice) => void
  onRetry: () => void
}

/** Chooses the estimate drawn under the sightings, and says what it is. */
export function HabitatControl({ maps, choice, state, onChange, onRetry }: Props) {
  const shown = habitatShown(maps, choice)
  const option = (id: HabitatChoice, name: string) => (
    <label key={id} className="habitat">
      <input type="radio" name="habitat" checked={(shown?.kind ?? 'off') === id} onChange={() => onChange(id)} />
      <span>{name}</span>
    </label>
  )
  return (
    <>
      <div className="row">
        <fieldset>
          <legend className="hidden">Habitat map</legend>
          {KINDS.map(([kind, name]) => maps[kind] && option(kind, name))}
          {option('off', 'Off')}
        </fieldset>
      </div>
      <div aria-live="polite">
        {shown && state === 'down' && (
          <p>
            This map can&apos;t load right now.{' '}
            <button type="button" onClick={onRetry}>
              Try again
            </button>
          </p>
        )}
        {shown && state !== 'down' && (
          <p>
            <i className="key" aria-hidden="true" /> Violet is {KINDS.find(([kind]) => kind === shown.kind)![2]}, from{' '}
            <a href={habitatPage(shown)} target="_blank" rel="noopener noreferrer">
              iNaturalist
            </a>
            .
          </p>
        )}
      </div>
    </>
  )
}
