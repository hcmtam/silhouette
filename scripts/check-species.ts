/** Compares every saved animal with GBIF and prints what changed. It edits nothing. Run: bun run check:species */
import { allSpecies } from '../lib/species'
import { compareSpecies, newerRedList } from '../lib/speciesCheck'
import type { Species } from '../lib/types'

const API = 'https://api.gbif.org/v1/species'
const RED_LIST = 'https://api.gbif.org/v1/dataset/19491596-35ae-4a91-9a98-85cf505f1bd3'
const AT_ONCE = 5

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { 'User-Agent': 'silhouette-build/1.0' }, signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  return (await res.json()) as T
}

async function check(s: Species): Promise<string[]> {
  const [taxon, iucn] = await Promise.all([
    get<{ key: number; acceptedKey?: number; canonicalName: string }>(`${API}/${s.gbifKey}`),
    get<{ code?: string }>(`${API}/${s.gbifKey}/iucnRedListCategory`),
  ])
  return compareSpecies(s, {
    acceptedKey: taxon.acceptedKey ?? taxon.key,
    name: taxon.canonicalName,
    category: iucn.code ?? null,
  })
}

const all = allSpecies()
const lines = newerRedList(all, (await get<{ pubDate: string }>(RED_LIST)).pubDate)
for (let i = 0; i < all.length; i += AT_ONCE) lines.push(...(await Promise.all(all.slice(i, i + AT_ONCE).map(check))).flat())
console.log(lines.length ? lines.join('\n') : `All ${all.length} animals match GBIF.`)
process.exit(lines.length ? 1 : 0)
