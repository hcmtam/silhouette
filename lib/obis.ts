import type { MapFilter } from './filters'
import { MOST, askJson, licenceLabel, wrapLng, type Ask, type Near, type Sighting } from './sightings'

/** OBIS, for sea animals. It cannot filter by month. Nothing else in the project knows its addresses. https://api.obis.org */
const API = 'https://api.obis.org/v3/occurrence'

const query = (name: string, f: MapFilter) =>
  new URLSearchParams({ scientificname: name, startdate: `${f.years[0]}-01-01`, enddate: `${f.years[1]}-12-31` })

export const obisTiles = (name: string, f: MapFilter) => `${API}/tile/{x}/{y}/{z}.mvt?${query(name, f)}`

export async function obisCount(name: string, f: MapFilter, ask: Ask = {}): Promise<number> {
  const p = query(name, f)
  p.set('size', '0')
  return (await askJson<{ total: number }>('OBIS', `${API}?${p}`, ask)).total
}

/** The square around a click, as closed WKT, cut off at the edges of the world. */
function box({ lng, lat, km }: Near): string {
  const x = wrapLng(lng)
  const dy = km / 111.2
  const dx = Math.min(180, dy / Math.max(0.01, Math.cos((lat * Math.PI) / 180)))
  const n = (v: number) => Number(v.toFixed(4))
  const [w, e] = [n(Math.max(-180, x - dx)), n(Math.min(180, x + dx))]
  const [s, t] = [n(Math.max(-90, lat - dy)), n(Math.min(90, lat + dy))]
  return `POLYGON((${w} ${s},${e} ${s},${e} ${t},${w} ${t},${w} ${s}))`
}

type Row = {
  id: string
  dataset_id: string
  occurrenceID?: string | null
  eventDate?: string | null
  country?: string | null
  datasetName?: string | null
  recordedBy?: string | null
  license?: string | null
}

export async function obisNear(name: string, f: MapFilter, near: Near, ask: Ask = {}): Promise<Sighting[]> {
  const p = query(name, f)
  p.set('geometry', box(near))
  p.set('size', String(MOST))
  const { results } = await askJson<{ results: Row[] }>('OBIS', `${API}?${p}`, ask)
  return results.map((r) => ({
    id: `obis-${r.id}`,
    source: 'obis',
    inBoth: false,
    occurrenceId: r.occurrenceID || null,
    date: r.eventDate || null,
    country: r.country || null,
    dataset: r.datasetName || null,
    observer: r.recordedBy || null,
    licence: licenceLabel(r.license),
    photo: null,
    url: `https://obis.org/dataset/${r.dataset_id}`,
  }))
}
