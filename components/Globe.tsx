'use client'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { MapFilter } from '@/lib/filters'
import type { Habitat } from '@/lib/habitat'
import type { Near } from '@/lib/sightings'
import type { MapSpecies } from '@/lib/types'
import { createGlobe, type GlobeMap } from './createGlobe'
import { habitatLayer, sightingLayers } from './globeLayers'
import { isSource, type SourceState, type SourceStates } from './sourceHealth'

type Props = {
  species: MapSpecies
  filter: MapFilter
  /** The estimate of where it lives to draw under the sightings. */
  habitat: Habitat | null
  /** Turns slowly until touched. */
  turning: boolean
  onPick: (near: Near) => void
  onState: (states: SourceStates) => void
  onHabitat: (state: SourceState) => void
  /** Raise it to load the sightings and the habitat map again. */
  retry: number
}

const FLIGHT = 2200
const DEGREES_PER_SECOND = 2
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const wide = () => window.matchMedia('(min-width: 1000px)').matches

/** Where the globe sits: between the panels, or above the card on a phone. */
const padding = () => (wide() ? { left: 300, right: 380, top: 0, bottom: 60 } : { left: 0, right: 0, top: 60, bottom: 230 })

export function Globe({ species, filter, habitat, turning, onPick, onState, onHabitat, retry }: Props) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [globe, setGlobe] = useState<GlobeMap | null>(null)
  const [failed, setFailed] = useState(false)
  const start = useEffectEvent(() => species.home)
  const picked = useEffectEvent(onPick)
  const changed = useEffectEvent(onState)
  const habitatChanged = useEffectEvent(onHabitat)

  // the map itself, once
  useEffect(() => {
    let gone = false
    let made: GlobeMap | null = null
    const make = async () => {
      const gl = await import('maplibre-gl')
      if (gone || !boxRef.current) return
      const events = {
        onPick: (near: Near) => picked(near),
        onState: (states: SourceStates) => changed(states),
        onHabitat: (state: SourceState) => habitatChanged(state),
      }
      const globe = (made = createGlobe(gl, boxRef.current, start(), events))
      globe.map.on('load', () => !gone && setGlobe(globe))
    }
    make().catch(() => !gone && setFailed(true)) // no WebGL, or no connection: the cards still work
    return () => {
      gone = true
      made?.health.stop()
      made?.habitat.stop()
      made?.map.remove()
      setGlobe(null)
    }
  }, [])

  // this animal's sightings
  useEffect(() => {
    if (!globe) return
    const { map, health } = globe
    const { sources, layers } = sightingLayers(species, filter)
    health.start(Object.keys(sources).filter(isSource), !!filter.month)
    for (const [id, source] of Object.entries(sources)) map.addSource(id, source)
    for (const layer of layers) map.addLayer(layer)
    return () => {
      health.stop()
      for (const { id } of layers) if (map.getLayer(id)) map.removeLayer(id)
      for (const id of Object.keys(sources)) if (map.getSource(id)) map.removeSource(id)
    }
  }, [globe, species, filter, retry])

  // the estimate of where it lives
  const { kind, id } = habitat ?? {}
  useEffect(() => {
    if (!globe || !kind || !id) return
    const { map, habitat: health } = globe
    const { source, layer } = habitatLayer({ kind, id })
    health.start(['habitat'], false)
    map.addSource('habitat', source)
    map.addLayer(layer, 'coast')
    return () => {
      health.stop()
      if (map.getLayer('habitat')) map.removeLayer('habitat')
      if (map.getSource('habitat')) map.removeSource('habitat')
    }
  }, [globe, kind, id, retry])

  // go to where it lives
  useEffect(() => {
    if (!globe) return
    const { center, zoom } = species.home
    const to = { center, zoom: zoom - (wide() ? 0 : 0.9), padding: padding() }
    if (still()) globe.map.jumpTo(to)
    else globe.map.flyTo({ ...to, duration: FLIGHT, essential: true })
  }, [globe, species])

  // turn until touched
  useEffect(() => {
    const box = boxRef.current
    if (!globe || !box || !turning || still()) return
    const { map } = globe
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
    const wait = setTimeout(() => (frame = requestAnimationFrame(step)), FLIGHT + 400)
    const stop = () => {
      clearTimeout(wait)
      cancelAnimationFrame(frame)
    }
    const kinds = ['pointerdown', 'wheel', 'touchstart', 'keydown'] as const
    for (const k of kinds) box.addEventListener(k, stop, { passive: true })
    return () => {
      stop()
      for (const k of kinds) box.removeEventListener(k, stop)
    }
  }, [globe, turning, species])

  return (
    <div className="globe">
      <div ref={boxRef} className="globe-map" />
      {failed && <p className="globe-failed">The globe can’t be drawn here. The animals’ details still work.</p>}
    </div>
  )
}
