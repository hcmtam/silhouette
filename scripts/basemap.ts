/** Fetches Natural Earth land and borders (public domain) into public/map. Run by hand: bun run basemap */
import { mkdir, writeFile } from 'node:fs/promises'
import type { FeatureCollection, Position } from 'geojson'

const FROM = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson'
const FILES = { land: 'ne_50m_land', borders: 'ne_50m_admin_0_boundary_lines_land' }

const round = (v: unknown): unknown => (Array.isArray(v) ? v.map(round) : typeof v === 'number' ? Math.round(v * 100) / 100 : v)

/** The land's edges as lines. Web map tiles end at 85° south, so an edge beyond that would draw a ring around the pole. */
function coast({ features }: FeatureCollection): Position[][] {
  const lines: Position[][] = []
  for (const { geometry: g } of features) {
    const polygons = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []
    for (const ring of polygons.flat()) {
      let line: Position[] = []
      for (const p of [...ring, null]) {
        if (p && p[1] > -84.5) line.push(p)
        else {
          if (line.length > 1) lines.push(line)
          line = []
        }
      }
    }
  }
  return lines
}

await mkdir('public/map', { recursive: true })
for (const [name, file] of Object.entries(FILES)) {
  const res = await fetch(`${FROM}/${file}.geojson`, { headers: { 'User-Agent': 'silhouette-build/1.0' } })
  if (!res.ok) throw new Error(`${file}: ${res.status}`)
  const all = (await res.json()) as FeatureCollection
  const { features } = all
  if (name === 'land')
    await writeFile('public/map/coast.json', JSON.stringify({ type: 'MultiLineString', coordinates: round(coast(all)) }))
  const small = features.map(({ geometry }) => ({
    type: 'Feature',
    properties: {},
    geometry: 'coordinates' in geometry ? { ...geometry, coordinates: round(geometry.coordinates) } : geometry,
  }))
  const text = JSON.stringify({ type: 'FeatureCollection', features: small })
  await writeFile(`public/map/${name}.json`, text)
  console.log(`${name}: ${features.length} shapes, ${Math.round(text.length / 1024)} KB`)
}
