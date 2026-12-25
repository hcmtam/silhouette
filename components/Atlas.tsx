'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { DEFAULT_FILTER, FIRST_YEAR, LAST_YEAR, readFilter, writeFilter, type ListItem } from '@/lib/filters'
import type { Near } from '@/lib/sightings'
import { AtlasContext, type Shown } from './atlasContext'
import { Globe, type SourceStates } from './Globe'
import { MapControls } from './MapControls'
import { MapMessage } from './MapMessage'
import { SightingCard } from './SightingCard'
import { SpeciesList } from './SpeciesList'
import { useEscape } from './useEscape'
import { useSightings } from './useSightings'

/** Everything around a page's card. It stays while pages change, so the globe can fly from animal to animal. */
export function Atlas({ list, children }: { list: ListItem[]; children: ReactNode }) {
  const path = usePathname()
  const [shown, setShown] = useState<Shown | null>(null)
  const [filter, setFilter] = useState(DEFAULT_FILTER)
  const [linkRead, setLinkRead] = useState(false)
  const [states, setStates] = useState<SourceStates>({ gbif: 'loading', obis: 'loading' })
  const [retry, setRetry] = useState(0)
  const [empty, setEmpty] = useState(false) // no records for this animal and filter
  const [picked, setPicked] = useState<{ slug: string; near: Near } | null>(null)
  const [listOpen, setListOpen] = useState(false)
  const [tallAt, setTallAt] = useState<string | null>(null) // the page whose card is pulled up, on a phone
  const mapRef = useRef<HTMLDivElement>(null)
  const dockRef = useRef<HTMLDivElement>(null)

  // the page is built without a link's filter, so read it once here, then keep the link up to date
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the link is only known in the browser
    setFilter(readFilter(window.location.search))
    setLinkRead(true)
  }, [])
  useEffect(() => {
    if (linkRead)
      window.history.replaceState(window.history.state, '', window.location.pathname + writeFilter(filter) + window.location.hash)
  }, [linkRead, filter, path])

  const species = shown?.species
  const onPick = useCallback((near: Near) => species && setPicked({ slug: species.slug, near }), [species])
  const show = useCallback((next: Shown) => {
    setShown(next)
    setPicked(null)
  }, [])
  const context = useMemo(() => ({ filter, retry, show, setEmpty }), [filter, retry, show])
  const near = picked && picked.slug === species?.slug ? picked.near : null
  useEscape(listOpen, () => setListOpen(false))

  return (
    <AtlasContext.Provider value={context}>
      <div className="atlas">
        <div ref={mapRef} className="stage" role="region" aria-label="Map">
          {species && linkRead && (
            <Globe species={species} filter={filter} turning={shown.home} onPick={onPick} onState={setStates} retry={retry} />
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
              current={path.match(/\/animals\/([^/]+)/)?.[1] ?? species?.slug ?? ''}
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
        {species && (
          <div className="dock" ref={dockRef}>
            <MapMessage
              species={species}
              filter={filter}
              states={states}
              onRetry={() => {
                focusControls()
                setRetry(retry + 1)
              }}
              empty={empty}
              onAllYears={() => {
                focusControls()
                setFilter({ ...filter, years: [FIRST_YEAR, LAST_YEAR] })
              }}
            />
            <MapControls filter={filter} hasObis={!!species.obisName} onChange={setFilter} />
          </div>
        )}
        {species && <Picked key={species.slug} shown={shown} filter={filter} near={near} onClose={close} />}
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

  function close() {
    setPicked(null)
    mapRef.current?.querySelector('canvas')?.focus()
  }
}

function Picked({
  shown,
  filter,
  near,
  onClose,
}: {
  shown: Shown
  filter: typeof DEFAULT_FILTER
  near: Near | null
  onClose: () => void
}) {
  const [attempt, setAttempt] = useState(0)
  const found = useSightings(shown.species, filter, near, undefined, attempt)
  return <SightingCard {...found} onClose={onClose} onRetry={() => setAttempt(attempt + 1)} />
}
