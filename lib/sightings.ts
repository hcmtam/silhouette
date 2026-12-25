export type Sighting = {
  id: string
  source: 'gbif' | 'obis'
  /** The same record was found in GBIF and in OBIS. */
  inBoth: boolean
  occurrenceId: string | null
  date: string | null
  country: string | null
  dataset: string | null
  observer: string | null
  licence: string | null
  photo: { url: string; author: string | null; licence: string | null } | null
  url: string
}
export type Near = { lng: number; lat: number; km: number }
/** The part of fetch used here, so tests can stand in for it. */
export type Fetcher = (url: string, init?: { signal?: AbortSignal }) => Promise<Response>
export type Ask = { signal?: AbortSignal; fetcher?: Fetcher; patience?: number }

export const MOST = 5
/** How long to wait for a service before calling it down, in milliseconds. */
export const PATIENCE = 20_000

/** A globe can spin past the date line: 190 is -170. */
export const wrapLng = (lng: number) => ((((lng + 180) % 360) + 360) % 360) - 180

type Place = { lng: number; lat: number }
/** The distance between two places, kept between 1 and 300 km. */
export function radiusKm(a: Place, b: Place): number {
  const rad = Math.PI / 180
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2
  return Math.min(300, Math.max(1, 2 * 6371 * Math.asin(Math.sqrt(h))))
}

/** "http://creativecommons.org/licenses/by-nc/4.0/legalcode" -> "CC BY-NC 4.0"; other text stays as it is. */
export function licenceLabel(v: string | null | undefined): string | null {
  if (!v) return null
  if (/publicdomain\/zero/i.test(v)) return 'CC0'
  const cc = v.match(/creativecommons\.org\/licenses\/([a-z-]+)\/(\d\.\d)/i)
  return cc ? `CC ${cc[1].toUpperCase()} ${cc[2]}` : v
}

/** Some records give a long code in place of a name. */
export const observerName = (v: string | null | undefined) => (v && !/^[0-9a-f]{32,}$/i.test(v) ? v : null)

export async function askJson<T>(
  service: string,
  url: string,
  { signal, fetcher = fetch, patience = PATIENCE }: Ask,
): Promise<T> {
  const ctrl = new AbortController()
  const stop = () => ctrl.abort()
  if (signal?.aborted) stop()
  signal?.addEventListener('abort', stop)
  const timer = setTimeout(stop, patience)
  try {
    const res = await fetcher(url, { signal: ctrl.signal })
    if (!res.ok) throw new Error(`${service} answered ${res.status}`)
    return (await res.json()) as T
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', stop)
  }
}

/** Both lists as one, five at most: shared records once, then the two services in turn. */
export function mergeSightings(gbif: Sighting[], obis: Sighting[]): Sighting[] {
  const inObis = new Set(obis.flatMap((s) => s.occurrenceId ?? []))
  const inGbif = new Set(gbif.flatMap((s) => s.occurrenceId ?? []))
  const a = gbif.map((s) => (s.occurrenceId && inObis.has(s.occurrenceId) ? { ...s, inBoth: true } : s))
  const b = obis.filter((s) => !s.occurrenceId || !inGbif.has(s.occurrenceId))
  const merged: Sighting[] = []
  for (let i = 0; i < Math.max(a.length, b.length); i++) merged.push(...a.slice(i, i + 1), ...b.slice(i, i + 1))
  return merged.slice(0, MOST)
}
