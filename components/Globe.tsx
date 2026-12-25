'use client'
import type { Map as MLMap, MapSourceDataEvent } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import { asset } from '@/lib/asset'
import type { MapFilter } from '@/lib/filters'
import { PATIENCE, radiusKm, type Near } from '@/lib/sightings'
import type { Species } from '@/lib/types'
import { baseStyle, sightingLayers } from './globeLayers'

export type SourceState = 'loading' | 'ready' | 'down'
export type SourceStates = { gbif: SourceState; obis: SourceState }

type Props = {
  species: Species
  filter: MapFilter
  /** Turns slowly until touched. */
  turning: boolean
  onPick: (near: Near) => void
  onState: (states: SourceStates) => void
  /** Raise it to load the sightings again. */
  retry: number
}

const FAILURES = 3
const DEGREES_PER_SECOND = 2
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const wide = () => window.matchMedia('(min-width: 1000px)').matches
const isSighting = (id: unknown): id is keyof SourceStates => id === 'gbif' || id === 'obis'

/** Where the globe sits: between the panels, or above the card on a phone. */
const padding = () => (wide() ? { left: 300, right: 380, top: 0, bottom: 60 } : { left: 0, right: 0, top: 60, bottom: 230 })

export function Globe(props: Props) {
  const { species, filter, turning, retry } = props
  const boxRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<MLMap | null>(null)
  const latest = useRef(props)
  useEffect(() => {
    latest.current = props
  })
  const [failed, setFailed] = useState(false)
  const health = useRef({ states: { gbif: 'loading', obis: 'loading' } as SourceStates, bad: { gbif: 0, obis: 0 } })

  const set = useCallback((id: keyof SourceStates, state: SourceState) => {
    const h = health.current
    if (h.states[id] === state) return
    h.states = { ...h.states, [id]: state }
    latest.current.onState(h.states)
  }, [])

  // the map itself, once
  useEffect(() => {
    let gone = false
    let made: MLMap | null = null
    const timers: Partial<Record<keyof SourceStates, ReturnType<typeof setTimeout>>> = {}

    void (async () => {
      const gl = await import('maplibre-gl')
      if (gone || !boxRef.current) return
      gl.setWorkerUrl(asset('/vendor/maplibre-gl-worker.mjs'))
      const { home } = latest.current.species
      let m: MLMap
      try {
        m = new gl.Map({
          container: boxRef.current,
          style: baseStyle(),
          center: home.center,
          zoom: home.zoom,
          minZoom: 0.8,
          maxZoom: 14,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          attributionControl: { compact: false, customAttribution: 'Natural Earth' },
        })
      } catch {
        return setFailed(true) // no WebGL: the cards still work
      }
      made = m
      m.addControl(new gl.NavigationControl({ showCompass: false }), 'top-left')
      m.getCanvas().setAttribute(
        'aria-label',
        'Globe of sightings. Arrow keys move it, plus and minus zoom, Enter looks up the middle.',
      )

      // reaches 16 pixels, measured towards the middle so it never falls off the globe
      const pick = ({ lng, lat }: { lng: number; lat: number }) => {
        const { x, y } = m.project({ lng, lat })
        const side = x > m.project(m.getCenter()).x ? -1 : 1
        latest.current.onPick({ lng, lat, km: radiusKm({ lng, lat }, m.unproject([x + 16 * side, y])) })
      }
      m.on('click', (e) => pick(e.lngLat))
      m.getCanvas().addEventListener('keydown', (e) => e.key === 'Enter' && pick(m.getCenter()))

      m.on('sourcedata', (e: MapSourceDataEvent) => {
        if (!isSighting(e.sourceId) || e.tile?.state !== 'loaded') return
        health.current.bad[e.sourceId] = 0
        set(e.sourceId, 'ready')
      })
      m.on('error', (e) => {
        const { sourceId: id, error } = e as { sourceId?: string; error?: { status?: number } }
        if (!isSighting(id)) return
        if (id === 'gbif' && latest.current.filter.month && error?.status === 400) {
          // how GBIF says a month tile has no records
          health.current.bad.gbif = 0
          return set('gbif', 'ready')
        }
        if (++health.current.bad[id] >= FAILURES) return set(id, 'down')
        // far out there may be only one tile to fail
        clearTimeout(timers[id])
        timers[id] = setTimeout(() => {
          if (!gone && health.current.states[id] === 'loading' && m.getSource(id) && m.isSourceLoaded(id)) set(id, 'down')
        }, 50)
      })
      m.on('load', () => !gone && setMap(m))
    })()

    return () => {
      gone = true
      Object.values(timers).forEach(clearTimeout)
      made?.remove()
      setMap(null)
    }
  }, [set])

  // this animal's sightings
  useEffect(() => {
    if (!map) return
    const { sources, layers } = sightingLayers(species, filter)
    health.current = { states: { gbif: 'loading', obis: 'loading' }, bad: { gbif: 0, obis: 0 } }
    latest.current.onState(health.current.states)
    for (const [id, source] of Object.entries(sources)) map.addSource(id, source)
    for (const layer of layers) map.addLayer(layer)
    const waited = setTimeout(() => {
      for (const id of Object.keys(sources)) if (isSighting(id) && health.current.states[id] === 'loading') set(id, 'down')
    }, PATIENCE)
    return () => {
      clearTimeout(waited)
      for (const { id } of layers) if (map.getLayer(id)) map.removeLayer(id)
      for (const id of Object.keys(sources)) if (map.getSource(id)) map.removeSource(id)
    }
  }, [map, species, filter, retry, set])

  // go to where it lives
  useEffect(() => {
    if (!map) return
    const to = { center: species.home.center, zoom: species.home.zoom - (wide() ? 0 : 0.9), padding: padding() }
    if (still()) map.jumpTo(to)
    else map.flyTo({ ...to, duration: 2200, essential: true })
  }, [map, species])

  // turn until touched
  useEffect(() => {
    if (!map || !turning || still()) return
    const box = boxRef.current
    let frame = 0
    let last = 0
    const step = (now: number) => {
      if (last) {
        const { lng, lat } = map.getCenter()
        map.jumpTo({ center: [lng - ((now - last) / 1000) * DEGREES_PER_SECOND, lat] })
      }
      last = now
      frame = requestAnimationFrame(step)
    }
    const start = setTimeout(() => (frame = requestAnimationFrame(step)), 2600) // after the flight
    const stop = () => {
      clearTimeout(start)
      cancelAnimationFrame(frame)
    }
    const kinds = ['pointerdown', 'wheel', 'touchstart', 'keydown'] as const
    for (const k of kinds) box?.addEventListener(k, stop, { passive: true })
    return () => {
      stop()
      for (const k of kinds) box?.removeEventListener(k, stop)
    }
  }, [map, turning, species])

  return (
    <div className="globe">
      <div ref={boxRef} className="globe-map" />
      {failed && <p className="globe-failed">This browser can’t draw the globe. The animals’ details still work.</p>}
    </div>
  )
}
