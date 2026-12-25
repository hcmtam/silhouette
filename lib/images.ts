import type { Licence, Picture, Species } from './types'

/** What the picture's own page says now; a null licence is one we cannot use. */
export type Credit = { author: string; licence: Licence | null }

/** Reads a licence's name or address; null when it is not public domain, CC0, CC BY or CC BY-SA. */
export function licenceFrom(v: string): Licence | null {
  if (/^public domain|^pd\b|publicdomain\/mark/i.test(v)) return 'Public domain'
  if (/^cc0|publicdomain\/zero/i.test(v)) return 'CC0'
  const m = v.match(/^CC BY(-SA)? (\d\.\d)/i) ?? v.match(/licenses\/by(-sa)?\/(\d\.\d)/i)
  return m ? (`CC BY${m[1] ? '-SA' : ''} ${m[2]}` as Licence) : null
}

const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

/** One line for each way a saved credit differs from the picture's own page. */
export function creditProblems(saved: Picture, live: Credit): string[] {
  const lines: string[] = []
  if (!plain(live.author).includes(plain(saved.author)))
    lines.push(`${saved.src}: author is ${live.author}, saved as ${saved.author}`)
  if (!live.licence) lines.push(`${saved.src}: not an open licence`)
  else if (live.licence !== saved.licence) lines.push(`${saved.src}: licence is ${live.licence}, saved as ${saved.licence}`)
  return lines
}

/** The same animal, under the name PhyloPic files it by. */
const PHYLOPIC_NAMES: Record<string, string> = {
  'Bison bison': 'Bos bison',
  'Eschrichtius robustus': 'Balaenoptera robusta',
  'Megaptera novaeangliae': 'Balaenoptera novaeangliae',
}

/** A line when a silhouette is filed under another animal and its credit does not say so. */
export function speciesShown(s: Species, names: string[]): string | null {
  const ours = [s.scientificName, s.gbifName ?? s.scientificName, PHYLOPIC_NAMES[s.scientificName] ?? s.scientificName]
  if (s.silhouette.of || names.some((n) => ours.some((o) => n === o || n.startsWith(`${o} `)))) return null
  return `${s.silhouette.src}: shows ${names.join(', ')}`
}

/** Width and height, from a JPEG's own header. */
export function jpegSize(b: Uint8Array): [number, number] {
  for (let i = 2; i < b.length;) {
    const kind = b[i + 1]
    if (kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind))
      return [(b[i + 7] << 8) | b[i + 8], (b[i + 5] << 8) | b[i + 6]]
    i += 2 + ((b[i + 2] << 8) | b[i + 3])
  }
  throw new Error('not a JPEG')
}
