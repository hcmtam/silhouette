import type { HabitatMaps } from './types'

/** Estimates of where an animal lives, to compare with its sightings. Nothing else in the project knows these addresses. https://api.inaturalist.org/v1/docs */
const API = 'https://api.inaturalist.org/v1'
const VIOLET = '#8b6ff0'

export type HabitatKind = keyof HabitatMaps
export type HabitatChoice = HabitatKind | 'off'
/** One map, and the id iNaturalist keeps it under. */
export type Habitat = { kind: HabitatKind; id: number }

/** The choice in a link. */
export function readHabitat(search: string): HabitatChoice {
  const h = new URLSearchParams(search).get('h')
  return h === 'model' || h === 'off' ? h : 'range'
}

/** The map to show: the one asked for, or the other when the animal lacks it. */
export function habitatShown(maps: HabitatMaps, choice: HabitatChoice): Habitat | null {
  if (choice === 'off') return null
  const other = choice === 'range' ? 'model' : 'range'
  for (const kind of [choice, other] as const) {
    const id = maps[kind]
    if (id) return { kind, id }
  }
  return null
}

/** The range can be asked for in a colour; the model is always blue. */
export const habitatTiles = ({ kind, id }: Habitat) =>
  kind === 'range'
    ? `${API}/taxon_ranges/${id}/{z}/{x}/{y}.png?color=${encodeURIComponent(VIOLET)}`
    : `${API}/geomodel/${id}/{z}/{x}/{y}.png?thresholded=true`

export const habitatPage = ({ id }: Habitat) => `https://www.inaturalist.org/taxa/${id}`
