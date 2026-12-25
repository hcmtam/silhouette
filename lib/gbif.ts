import type { MapFilter } from './filters'
import { MOST, askJson, licenceLabel, observerName, wrapLng, type Ask, type Near, type Sighting } from './sightings'

/** GBIF, the main source of sightings. Nothing else in the project knows its addresses. https://techdocs.gbif.org */
const API = 'https://api.gbif.org'

// everything seen in the wild: no fossils, no zoo animals
const KINDS = ['HUMAN_OBSERVATION', 'MACHINE_OBSERVATION', 'OBSERVATION', 'OCCURRENCE', 'PRESERVED_SPECIMEN', 'MATERIAL_SAMPLE']

// PRESENT leaves out surveys that looked and found none; the all-year tiles never hold those
function query(key: number, f: MapFilter): URLSearchParams {
  const p = new URLSearchParams({ taxonKey: String(key), year: f.years.join(','), occurrenceStatus: 'PRESENT' })
  if (f.month) p.set('month', String(f.month))
  for (const kind of KINDS) p.append('basisOfRecord', kind)
  return p
}

/** Points for all year. A month needs GBIF's ad hoc tiles, which come as squares. */
export function gbifTiles(key: number, f: MapFilter): string {
  const p = query(key, f)
  p.set('srs', 'EPSG:3857') // without it, month tiles come back empty
  if (f.month) {
    p.set('bin', 'square')
    p.set('squareSize', '128')
  }
  return `${API}/v2/map/occurrence/${f.month ? 'adhoc' : 'density'}/{z}/{x}/{y}.mvt?${p}`
}

export async function gbifCount(key: number, f: MapFilter, ask: Ask = {}): Promise<number> {
  const p = query(key, f)
  p.set('hasCoordinate', 'true')
  p.set('limit', '0')
  return (await askJson<{ count: number }>('GBIF', `${API}/v1/occurrence/search?${p}`, ask)).count
}

type Media = { type?: string; identifier?: string; rightsHolder?: string; creator?: string; license?: string }
type Row = {
  key: number
  occurrenceID?: string
  eventDate?: string
  country?: string
  datasetKey?: string
  datasetName?: string
  recordedBy?: string
  license?: string
  media?: Media[]
}

/** iNaturalist's originals are several megabytes; its medium copies are plenty for a card. */
const smaller = (url: string) =>
  url.replace(/^(https:\/\/inaturalist-open-data\.s3\.amazonaws\.com\/.*)\/original\./, '$1/medium.')

/** The titles of the datasets whose records do not name them. The records wait for these, so not for long. */
async function datasetTitles(rows: Row[], ask: Ask): Promise<Map<string, string>> {
  const quick = { ...ask, patience: 2000 }
  const keys = new Set(rows.flatMap((r) => (!r.datasetName && r.datasetKey) || []))
  const titles = new Map<string, string>()
  await Promise.allSettled(
    [...keys].map(async (k) => titles.set(k, (await askJson<{ title: string }>('GBIF', `${API}/v1/dataset/${k}`, quick)).title)),
  )
  return titles
}

export async function gbifNear(key: number, f: MapFilter, near: Near, ask: Ask = {}): Promise<Sighting[]> {
  const p = query(key, f)
  p.set('geoDistance', `${near.lat},${wrapLng(near.lng)},${near.km}km`)
  p.set('limit', String(MOST))
  const { results } = await askJson<{ results: Row[] }>('GBIF', `${API}/v1/occurrence/search?${p}`, ask)
  const titles = await datasetTitles(results, ask)
  return results.map((r) => {
    const image = r.media?.find((m) => m.type === 'StillImage' && m.identifier)
    return {
      id: `gbif-${r.key}`,
      source: 'gbif',
      inBoth: false,
      occurrenceId: r.occurrenceID || null,
      date: r.eventDate || null,
      country: r.country || null,
      dataset: r.datasetName || titles.get(r.datasetKey ?? '') || null,
      observer: observerName(r.recordedBy),
      licence: licenceLabel(r.license),
      photo: image
        ? {
            url: smaller(image.identifier!),
            author: image.rightsHolder || image.creator || null,
            licence: licenceLabel(image.license),
          }
        : null,
      url: `https://www.gbif.org/occurrence/${r.key}`,
    }
  })
}
