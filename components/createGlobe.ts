import type * as MapLibre from 'maplibre-gl'
import { asset } from '@/lib/asset'
import { radiusKm, type Near } from '@/lib/sightings'
import type { MapSpecies } from '@/lib/types'
import { baseStyle } from './globeLayers'
import { SourceHealth, isSource, type SourceId, type SourceState, type SourceStates } from './sourceHealth'

const REACH = 16 // pixels around a click

export type GlobeMap = { map: MapLibre.Map; health: SourceHealth; habitat: SourceHealth<'habitat'> }
type Events = { onPick: (near: Near) => void; onState: (states: SourceStates) => void; onHabitat: (state: SourceState) => void }

/** Draws the globe in `container`, and tells what is picked and how the services do. Throws without WebGL. */
export function createGlobe(
  gl: typeof MapLibre,
  container: HTMLElement,
  { center, zoom }: MapSpecies['home'],
  { onPick, onState, onHabitat }: Events,
): GlobeMap {
  gl.setWorkerUrl(asset('/vendor/maplibre-gl-worker.mjs'))
  const map = new gl.Map({
    container,
    style: baseStyle(),
    center,
    zoom,
    minZoom: 0.8,
    maxZoom: 14,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    attributionControl: { compact: false, customAttribution: 'Natural Earth' },
  })
  map.addControl(new gl.NavigationControl({ showCompass: false }), 'top-left')
  const canvas = map.getCanvas()
  canvas.setAttribute('aria-label', 'Globe of sightings. Arrow keys move it, plus and minus zoom, Enter looks up the middle.')

  // measured towards the middle so it never falls off the globe
  const pick = ({ lng, lat }: { lng: number; lat: number }) => {
    const { x, y } = map.project({ lng, lat })
    const side = x > map.project(map.getCenter()).x ? -1 : 1
    onPick({ lng, lat, km: radiusKm({ lng, lat }, map.unproject([x + REACH * side, y])) })
  }
  map.on('click', (e) => pick(e.lngLat))
  canvas.addEventListener('keydown', (e) => e.key === 'Enter' && pick(map.getCenter()))

  const settled = (id: string) => !!map.getSource(id) && map.isSourceLoaded(id)
  const health = new SourceHealth<SourceId>(onState, settled)
  const habitat = new SourceHealth<'habitat'>((s) => onHabitat(s.habitat), settled, { habitat: 'loading' })
  map.on('sourcedata', (e) => {
    if (e.tile?.state !== 'loaded') return
    if (isSource(e.sourceId)) health.loaded(e.sourceId)
    else if (e.sourceId === 'habitat') habitat.loaded('habitat')
  })
  map.on('error', (e) => {
    const { sourceId, error } = e as { sourceId?: string; error?: { status?: number } }
    if (isSource(sourceId)) health.failed(sourceId, error?.status)
    else if (sourceId === 'habitat') habitat.failed('habitat')
  })
  return { map, health, habitat }
}
