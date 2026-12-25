import type { Group, Region, Species } from './types'

export const FIRST_YEAR = 2000
export const LAST_YEAR = 2026

export type SourceChoice = 'both' | 'gbif' | 'obis'
/** month: 1 to 12, or null for all year */
export type MapFilter = { years: [number, number]; month: number | null; source: SourceChoice }
export const DEFAULT_FILTER: MapFilter = { years: [2015, LAST_YEAR], month: null, source: 'both' }

export type ListItem = Pick<Species, 'slug' | 'commonName' | 'scientificName' | 'group' | 'regions' | 'status' | 'silhouette'>
export type Query = { text: string; group: Group | null; region: Region | null }

/** "Galápagos " -> "galapagos" */
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

export function findSpecies(all: ListItem[], q: Query): ListItem[] {
  const text = plain(q.text)
  return all.filter(
    (s) =>
      (!q.group || s.group === q.group) &&
      (!q.region || s.regions.includes(q.region)) &&
      plain(`${s.commonName} ${s.scientificName}`).includes(text),
  )
}

/** The filter in a link. Each value that makes no sense falls back to its default. */
export function readFilter(search: string): MapFilter {
  const p = new URLSearchParams(search)
  const y = p.get('y')?.match(/^(\d{4})-(\d{4})$/)
  const from = Number(y?.[1])
  const to = Number(y?.[2])
  const m = p.get('m') ?? ''
  const src = p.get('src')
  return {
    years: y && from >= FIRST_YEAR && to <= LAST_YEAR && from <= to ? [from, to] : DEFAULT_FILTER.years,
    month: /^([1-9]|1[0-2])$/.test(m) ? Number(m) : null,
    source: src === 'gbif' || src === 'obis' ? src : 'both',
  }
}

/** "?y=2018-2020&m=7", or nothing when all is as it opens. */
export function writeFilter(f: MapFilter): string {
  const p = new URLSearchParams()
  if (f.years.join() !== DEFAULT_FILTER.years.join()) p.set('y', f.years.join('-'))
  if (f.month) p.set('m', String(f.month))
  if (f.source !== 'both') p.set('src', f.source)
  const link = p.toString()
  return link && `?${link}`
}

/** Which services the map asks: OBIS only has sea animals, and cannot filter by month. */
export function sourcesToShow(s: Pick<Species, 'obisName'>, f: MapFilter): { gbif: boolean; obis: boolean } {
  if (!s.obisName || f.month) return { gbif: true, obis: false }
  return { gbif: f.source !== 'obis', obis: f.source !== 'gbif' }
}
