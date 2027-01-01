import type { Species } from './types'

/** What GBIF says now; category is the IUCN code. */
export type Live = { acceptedKey: number; name: string; category: string | null }

/** One line for each way a saved animal no longer matches GBIF. */
export function compareSpecies(saved: Species, live: Live): string[] {
  const line = (what: string, was: string | number, now: string | number | null) =>
    was === now ? [] : [`${saved.commonName}: ${what} is saved as ${was}, GBIF now has ${now ?? 'none'}`]
  return [
    ...line('key', saved.gbifKey, live.acceptedKey),
    ...line('name', saved.gbifName ?? saved.scientificName, live.name),
    ...line('status', saved.status.gbif ?? saved.status.category, live.category),
  ]
}

/** GBIF keeps a dated copy of the Red List. One line when it is newer than every saved status, so all need a new look. */
export function newerRedList(all: Species[], published: string): string[] {
  const day = published.slice(0, 10)
  const copied = all.filter((s) => !s.status.source) // the others follow a newer announcement
  return copied.some((s) => s.status.asOf >= day) ? [] : [`GBIF has a newer Red List, from ${day}: check every status again`]
}

/** One line for each habitat map that iNaturalist keeps under another animal's name. */
export function compareHabitat(s: Species, names: Map<number, string>): string[] {
  const { range, model, name = s.scientificName } = s.habitatMaps
  return [...new Set([range, model])].flatMap((id) =>
    id === null || names.get(id) === name
      ? []
      : [`${s.commonName}: habitat map ${id} should be ${name}, iNaturalist has ${names.get(id) ?? 'none'}`],
  )
}
