/**
 * Fetches the photo and silhouette named in each animal's file, and checks both credits against their own pages.
 * Run: bun run images [slug...]. Shrinking a large photo needs macOS, for its `sips` command.
 */
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { $ } from 'bun'
import { creditProblems, licenceFrom, speciesShown } from '../lib/images'
import { allSpecies } from '../lib/species'
import type { Species } from '../lib/types'

const MOST = 300_000
const headers = { 'User-Agent': 'silhouette-build/1.0' }
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms))
const where = (src: string) => path.join('public', src)

async function get(url: string, tries = 4): Promise<Response> {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(40_000) })
  if (res.ok) return res
  if (res.status !== 429 || tries <= 1) throw new Error(`${url}: ${res.status}`)
  await pause(1000 * (Number(res.headers.get('retry-after')) || 5))
  return get(url, tries - 1)
}

type FileInfo = { thumburl: string; extmetadata: { Artist?: { value: string }; LicenseShortName?: { value: string } } }
const titleOf = (s: Species) => decodeURIComponent(s.photo.page.split('/wiki/')[1]).replaceAll('_', ' ')

/** Commons answers for up to 50 files at once. */
async function fileInfo(all: Species[]): Promise<Map<string, FileInfo>> {
  const found = new Map<string, FileInfo>()
  for (let i = 0; i < all.length; i += 50) {
    const q = new URLSearchParams({
      action: 'query',
      format: 'json',
      formatversion: '2',
      prop: 'imageinfo',
      iiprop: 'url|extmetadata',
      iiurlwidth: '1280',
      iiextmetadatafilter: 'Artist|LicenseShortName',
      titles: all
        .slice(i, i + 50)
        .map(titleOf)
        .join('|'),
    })
    const res = await get(`https://commons.wikimedia.org/w/api.php?${q}`)
    const { query } = (await res.json()) as { query: { pages: { title: string; imageinfo?: FileInfo[] }[] } }
    for (const p of query.pages) if (p.imageinfo) found.set(p.title, p.imageinfo[0])
  }
  return found
}

async function photo(s: Species, info: FileInfo | undefined): Promise<string[]> {
  if (!info) return [`${s.photo.src}: no such file on Commons`]
  const to = where(s.photo.src)
  if (!existsSync(to)) {
    await writeFile(to, Buffer.from(await (await get(info.thumburl)).arrayBuffer()))
    await pause(700)
  }
  for (const [side, quality] of [
    [1280, 72],
    [1280, 60],
    [1100, 60],
    [1000, 50],
  ])
    if (Bun.file(to).size > MOST) await $`sips -Z ${side} -s format jpeg -s formatOptions ${quality} ${to}`.quiet()
  const { Artist, LicenseShortName } = info.extmetadata
  const author = (Artist?.value ?? '').replace(/<[^>]+>/g, ' ')
  return creditProblems(s.photo, { author, licence: licenceFrom(LicenseShortName?.value ?? '') })
}

type Shape = {
  attribution: string | null
  _links: Record<'vectorFile' | 'license' | 'contributor', { href: string; title?: string }> & { nodes: { title: string }[] }
}
async function silhouette(s: Species, build: number): Promise<string[]> {
  const id = s.silhouette.page.split('/images/')[1].split('/')[0]
  const live = (await (await get(`https://api.phylopic.org/images/${id}?build=${build}`)).json()) as Shape
  const to = where(s.silhouette.src)
  if (!existsSync(to)) await writeFile(to, await (await get(live._links.vectorFile.href)).text())
  const author = `${live.attribution ?? ''} ${live._links.contributor.title ?? ''}`
  const other = speciesShown(
    s,
    live._links.nodes.map((n) => n.title),
  )
  return [...creditProblems(s.silhouette, { author, licence: licenceFrom(live._links.license.href) }), ...(other ? [other] : [])]
}

const only = process.argv.slice(2)
const all = allSpecies().filter((s) => !only.length || only.includes(s.slug))
const { build } = (await (await get('https://api.phylopic.org/')).json()) as { build: number }
const info = await fileInfo(all)
const lines: string[] = []
for (let i = 0; i < all.length; i += 3)
  await Promise.all(
    all.slice(i, i + 3).map(async (s) => {
      await mkdir(path.dirname(where(s.photo.src)), { recursive: true })
      for (const job of [photo(s, info.get(titleOf(s))), silhouette(s, build)])
        lines.push(...(await job.catch((e: Error) => [`${s.slug}: ${e.message}`])))
    }),
  )
console.log(lines.length ? lines.join('\n') : `The pictures and credits of all ${all.length} animals are right.`)
process.exit(lines.length ? 1 : 0)
