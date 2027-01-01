import { DEFAULT_FILTER } from '@/lib/filters'
import { orca, tiger } from '@/lib/fixtures/species'
import { habitatLayer, sightingLayers } from './globeLayers'

const july = { ...DEFAULT_FILTER, month: 7 }

describe('sightingLayers', () => {
  it('asks only GBIF for a land animal', () =>
    expect(Object.keys(sightingLayers(tiger, DEFAULT_FILTER).sources)).toEqual(['gbif']))
  it('draws OBIS under GBIF for a sea animal', () => {
    const { sources, layers } = sightingLayers(orca, DEFAULT_FILTER)
    expect(Object.keys(sources).sort()).toEqual(['gbif', 'obis'])
    const from = layers.map((l) => ('source' in l ? l.source : ''))
    expect(from.lastIndexOf('obis')).toBeLessThan(from.indexOf('gbif'))
  })
  it('draws all-year GBIF as circles that grow with the total', () => {
    const { layers } = sightingLayers(tiger, DEFAULT_FILTER)
    expect(layers.every((l) => l.type === 'circle' && l['source-layer'] === 'occurrence')).toBe(true)
    expect(JSON.stringify(layers)).toContain('"total"')
  })
  it('draws a month as cells', () => {
    const { layers } = sightingLayers(orca, july)
    expect(layers.every((l) => l.type === 'fill' && l.source === 'gbif')).toBe(true)
  })
  it('draws OBIS as cells shaded by its count', () => {
    const { layers } = sightingLayers(orca, { ...DEFAULT_FILTER, source: 'obis' })
    expect(layers.every((l) => l.type === 'fill' && l['source-layer'] === 'grid')).toBe(true)
    expect(JSON.stringify(layers)).toContain('"doc_count"')
  })
})

it('draws a habitat map as pictures, credited to iNaturalist', () => {
  for (const kind of ['range', 'model'] as const) {
    const { source, layer } = habitatLayer({ kind, id: 5 })
    expect(source).toMatchObject({ type: 'raster', attribution: 'iNaturalist' })
    expect(layer).toMatchObject({ id: 'habitat', type: 'raster', source: 'habitat' })
  }
})
