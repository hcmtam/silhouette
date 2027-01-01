export const GROUPS = {
  'marine-mammals': 'Marine mammals',
  fish: 'Fish',
  reptiles: 'Reptiles',
  birds: 'Birds',
  carnivores: 'Carnivores',
  'large-herbivores': 'Large herbivores',
  'primates-and-others': 'Primates and other mammals',
  'insects-and-amphibians': 'Insects and amphibians',
} as const
export type Group = keyof typeof GROUPS

export const REGIONS = {
  arctic: 'Arctic',
  'north-america': 'North America',
  'central-south-america': 'Central and South America',
  europe: 'Europe',
  africa: 'Africa',
  asia: 'Asia',
  'australia-nz': 'Australia and New Zealand',
  pacific: 'Pacific',
  'atlantic-indian': 'Atlantic and Indian Ocean',
  antarctica: 'Antarctica',
} as const
export type Region = keyof typeof REGIONS

/** IUCN Red List categories. */
export const STATUSES = {
  EX: 'Extinct',
  CR: 'Critically endangered',
  EN: 'Endangered',
  VU: 'Vulnerable',
  NT: 'Near threatened',
  LC: 'Least concern',
  DD: 'Data deficient',
} as const
export type Status = keyof typeof STATUSES

export const MOVEMENTS = {
  migrates: 'Migrates',
  seasonal: 'Moves with the seasons',
  ranges: 'Ranges widely',
  local: 'Stays local',
} as const
export type Movement = keyof typeof MOVEMENTS

export type Licence = 'Public domain' | 'CC0' | `CC BY ${string}` | `CC BY-SA ${string}`
/** The licence's own page; the public domain has none. */
export function licenceUrl(l: Licence): string | null {
  if (l === 'Public domain') return null
  if (l === 'CC0') return 'https://creativecommons.org/publicdomain/zero/1.0/'
  const [, kind, version] = l.split(' ')
  return `https://creativecommons.org/licenses/${kind.toLowerCase()}/${version}/`
}
/** `source` is the id of one of the animal's sources. */
export type Fact = { text: string; source: string }
export type Source = { id: string; publisher: string; title: string; url: string; accessed: string }
export type Picture = { src: string; alt: string; author: string; licence: Licence; page: string }

/** The ids of its habitat maps on iNaturalist, which can differ; null where it has none, or a plainly wrong one. */
export type HabitatMaps = { range: number | null; model: number | null }

export type Species = {
  slug: string
  commonName: string
  scientificName: string
  gbifKey: number
  /** The name GBIF files it under, when that differs. */
  gbifName?: string
  /** The name OBIS knows it by; null for land animals. */
  obisName: string | null
  /** `name` is what iNaturalist calls it, when that differs. */
  habitatMaps: HabitatMaps & { name?: string }
  group: Group
  regions: Region[]
  home: { center: [number, number]; zoom: number }
  movement: { kind: Movement; source: string }
  /** From GBIF, unless it names its own source. `asOf` is the date of the Red List copy or announcement used. `gbif` is what GBIF still says when it lags behind. */
  status: { category: Status; asOf: string; source?: string; gbif?: Status }
  summary: { text: string; sources: string[] }
  facts: { size?: Fact; diet: Fact; habitat: Fact; range: Fact }
  sources: Source[]
  photo: Picture
  /** `of` names the animal drawn when it is a close relative. */
  silhouette: Picture & { of?: string }
  /** Its exact locations may be hidden to protect it. */
  sensitive: boolean
  stories: { label: string; url: string }[]
}

/** The part of an animal the map and its records need. */
export type MapSpecies = Pick<Species, 'slug' | 'gbifKey' | 'obisName' | 'habitatMaps' | 'home'>
