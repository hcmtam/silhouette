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
