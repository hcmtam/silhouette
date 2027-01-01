'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { FIRST_YEAR, LAST_YEAR, type ListItem, type MapFilter } from '@/lib/filters'
import { habitatShown } from '@/lib/habitat'
import type { Near } from '@/lib/sightings'
import type { MapSpecies } from '@/lib/types'
import { AtlasContext, type Shown } from './atlasContext'
import { Globe } from './Globe'
import { HabitatControl } from './HabitatControl'
import { MapControls } from './MapControls'
import { MapMessage } from './MapMessage'
import { SightingCard } from './SightingCard'
import { SpeciesList } from './SpeciesList'
import { noRecords, useCounts } from './useCounts'
import { useEscape } from './useEscape'
import { useLinkFilter } from './useLinkFilter'
import { LOADING, type SourceState } from './sourceHealth'
import { useSightings } from './useSightings'

/** Everything around a page's card. It stays while pages change, so the globe can fly from animal to animal. */
export function Atlas({ list, children }: { list: ListItem[]; children: ReactNode }) {
  const path = usePathname()
  const [shown, setShown] = useState<Shown | null>(null)
  const { filter, setFilter, habitat, setHabitat } = useLinkFilter(path)
  const [states, setStates] = useState(LOADING)
  const [habitatState, setHabitatState] = useState<SourceState>('loading')
  const [retry, setRetry] = useState(0)
  const [picked, setPicked] = useState<{ slug: string; near: Near } | null>(null)
  const [listOpen, setListOpen] = useState(false)
  const [tallAt, setTallAt] = useState<string | null>(null) // the page whose card is pulled up, on a phone
  const mapRef = useRef<HTMLDivElement>(null)
  const dockRef = useRef<HTMLDivElement>(null)

  const species = shown?.species ?? null
  const counts = useCounts(species, filter, retry)
  const onPick = useCallback((near: Near) => species && setPicked({ slug: species.slug, near }), [species])
  const show = useCallback((next: Shown) => {
    setShown(next)
    setPicked(null)
  }, [])
  const slug = species?.slug ?? null
  const context = useMemo(() => ({ shown: slug, counts, show }), [slug, counts, show])
  const near = picked && picked.slug === slug ? picked.near : null
  useEscape(listOpen, () => setListOpen(false))

  return (
    <AtlasContext.Provider value={context}>
      <div className="atlas">
        <div ref={mapRef} className="stage" role="region" aria-label="Map">
          {species && filter && (
            <Globe
              species={species}
              filter={filter}
              habitat={habitatShown(species.habitatMaps, habitat)}
              turning={!!shown?.home}
              onPick={onPick}
              onState={setStates}
              onHabitat={setHabitatState}
              retry={retry}
            />
          )}
        </div>
        <nav className={`panel${listOpen ? ' open' : ''}`} aria-label="Animals">
          <div className="brand">
            <Link href="/">Silhouette</Link>
            <button type="button" className="toggle" aria-expanded={listOpen} onClick={toggleList}>
              {listOpen ? 'Close' : 'All animals'}
            </button>
          </div>
          <div className="listing">
            <SpeciesList
              list={list}
              current={path.match(/\/animals\/([^/]+)/)?.[1] ?? slug ?? ''}
              onChoose={() => setListOpen(false)}
            />
          </div>
        </nav>
        <main className={tallAt === path ? 'tall' : undefined}>
          <button type="button" className="pull" onClick={() => setTallAt(tallAt === path ? null : path)}>
            {tallAt === path ? 'Show the map' : 'Read more'}
          </button>
          {children}
        </main>
        {species && filter && (
          <div className="dock" ref={dockRef}>
            <MapMessage
              species={species}
              filter={filter}
              states={states}
              onRetry={loadAgain}
              empty={noRecords(species, filter, counts)}
              onAllYears={() => {
                focusControls()
                setFilter({ ...filter, years: [FIRST_YEAR, LAST_YEAR] })
              }}
            />
            <MapControls filter={filter} hasObis={!!species.obisName} onChange={setFilter}>
              <HabitatControl
                maps={species.habitatMaps}
                choice={habitat}
                state={habitatState}
                onChange={setHabitat}
                onRetry={loadAgain}
              />
            </MapControls>
          </div>
        )}
        {species && filter && <Picked key={slug} species={species} filter={filter} near={near} onClose={close} />}
      </div>
    </AtlasContext.Provider>
  )

  function toggleList() {
    setListOpen(!listOpen)
    setPicked(null) // on a phone it would cover the list
  }

  /** The message's button is about to go, so its focus moves to the map filters below it. */
  function focusControls() {
    dockRef.current?.querySelector('select')?.focus()
  }

  function loadAgain() {
    focusControls()
    setRetry(retry + 1)
  }

  function close() {
    setPicked(null)
    mapRef.current?.querySelector('canvas')?.focus()
  }
}

type PickedProps = { species: MapSpecies; filter: MapFilter; near: Near | null; onClose: () => void }

/** The records around the place that was picked, if one was. */
function Picked({ species, filter, near, onClose }: PickedProps) {
  const [attempt, setAttempt] = useState(0)
  const found = useSightings(species, filter, near, attempt)
  return <SightingCard {...found} onClose={onClose} onRetry={() => setAttempt(attempt + 1)} />
}
