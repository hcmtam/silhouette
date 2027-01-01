import type { ExpressionSpecification, LayerSpecification, SourceSpecification, StyleSpecification } from 'maplibre-gl'
import { asset } from '@/lib/asset'
import { sourcesToShow, type MapFilter } from '@/lib/filters'
import { gbifTiles } from '@/lib/gbif'
import { habitatTiles, type Habitat } from '@/lib/habitat'
import { obisTiles } from '@/lib/obis'
import type { MapSpecies } from '@/lib/types'

export const COLORS = { sea: '#07090c', land: '#161b22', borders: '#2a323d', gbif: '#ffb454', obis: '#4fd1c5' }

export const baseStyle = (): StyleSpecification => ({
  version: 8,
  projection: { type: 'globe' },
  sources: {
    land: { type: 'geojson', data: asset('/map/land.json') },
    coast: { type: 'geojson', data: asset('/map/coast.json') },
    borders: { type: 'geojson', data: asset('/map/borders.json') },
  },
  layers: [
    { id: 'sea', type: 'background', paint: { 'background-color': COLORS.sea } },
    { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': COLORS.land } },
    { id: 'coast', type: 'line', source: 'coast', paint: { 'line-color': '#3a4553', 'line-width': 0.6 } },
    { id: 'borders', type: 'line', source: 'borders', paint: { 'line-color': COLORS.borders, 'line-width': 0.6 } },
  ],
})

/** Soft cells: the more records, the brighter. */
const cells = (id: string, sourceLayer: string, count: string, color: string, low: number): LayerSpecification => ({
  id: `${id}-cells`,
  type: 'fill',
  source: id,
  'source-layer': sourceLayer,
  paint: {
    'fill-color': color,
    'fill-antialias': false,
    'fill-opacity': ['interpolate', ['linear'], ['ln', ['max', 1, ['get', count]]], 0, low, 4, 0.6, 9, 0.92],
  },
})

const records: ExpressionSpecification = ['ln', ['max', 1, ['get', 'total']]]
const radius = (scale: number): ExpressionSpecification => [
  'interpolate',
  ['linear'],
  records,
  0,
  1.1 * scale,
  5,
  1.8 * scale,
  10,
  3.4 * scale,
]

/** A circle that grows and brightens with the number of records in it. Close in there are fewer, so each can be bigger. */
const dots = (id: string, scale: number, blur: number, [few, many]: [number, number]): LayerSpecification => ({
  id: `gbif-${id}`,
  type: 'circle',
  source: 'gbif',
  'source-layer': 'occurrence',
  paint: {
    'circle-color': COLORS.gbif,
    'circle-blur': blur,
    'circle-opacity': ['interpolate', ['linear'], records, 0, few, 6, many],
    'circle-radius': [
      'interpolate',
      ['linear'],
      ['zoom'],
      1.5,
      radius(scale * 0.75),
      3.2,
      radius(scale),
      5,
      radius(scale * 2),
      9,
      radius(scale * 2.8),
    ],
  },
})

/** The estimate of where it lives. Its layer goes under the coast, so the sightings stay on top. */
export function habitatLayer(habitat: Habitat): { source: SourceSpecification; layer: LayerSpecification } {
  // the model only comes in a faint blue: turn it to the range's violet
  const violet = { 'raster-opacity': 0.85, 'raster-hue-rotate': 40, 'raster-brightness-min': 0.32 }
  return {
    source: { type: 'raster', tiles: [habitatTiles(habitat)], tileSize: 512, maxzoom: 8, attribution: 'iNaturalist' },
    layer: {
      id: 'habitat',
      type: 'raster',
      source: 'habitat',
      paint: { 'raster-opacity': 0.55, ...(habitat.kind === 'model' ? violet : {}) },
    },
  }
}

/** What to draw for this animal, bottom first: OBIS, then GBIF over it. */
export function sightingLayers(species: Pick<MapSpecies, 'gbifKey' | 'obisName'>, filter: MapFilter) {
  const show = sourcesToShow(species, filter)
  const sources: Record<string, SourceSpecification> = {}
  const layers: LayerSpecification[] = []
  if (show.obis && species.obisName) {
    sources.obis = { type: 'vector', tiles: [obisTiles(species.obisName, filter)], maxzoom: 10, attribution: 'OBIS' }
    layers.push(cells('obis', 'grid', 'doc_count', COLORS.obis, 0.28))
  }
  if (show.gbif) {
    sources.gbif = { type: 'vector', tiles: [gbifTiles(species.gbifKey, filter)], maxzoom: 12, attribution: 'GBIF.org' }
    if (filter.month) layers.push(cells('gbif', 'occurrence', 'total', COLORS.gbif, 0.45))
    else layers.push(dots('glow', 3.4, 1, [0.16, 0.34]), dots('core', 1, 0.15, [0.5, 1]))
  }
  return { sources, layers }
}
