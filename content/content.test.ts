import { readFileSync } from 'node:fs'
import path from 'node:path'
import { jpegSize } from '../lib/images'
import { allSpecies } from '../lib/species'
import type { Species } from '../lib/types'

const all = allSpecies()
const file = (src: string) => readFileSync(path.join(process.cwd(), 'public', src))
const sentences = (t: string) => t.split(/[.!?](?:\s|$)/).filter(Boolean).length

describe.each(all.map((s) => [s.slug, s] as const))('%s', (_, s) => {
  it('is short enough to read', () => {
    expect(s.summary.text.length).toBeLessThanOrEqual(320)
    expect([2, 3]).toContain(sentences(s.summary.text))
    for (const f of Object.values(s.facts)) expect(f!.text.length).toBeLessThanOrEqual(160)
  })
  it('has a light photo that is large enough', () => {
    const photo = file(s.photo.src)
    expect(photo.length).toBeLessThanOrEqual(300_000)
    expect(Math.max(...jpegSize(photo))).toBeGreaterThanOrEqual(900)
  })
  it('has a light, safe silhouette', () => {
    const shape = file(s.silhouette.src)
    expect(shape.length).toBeLessThanOrEqual(30_000)
    expect(shape.toString()).toMatch(/<svg/)
    expect(shape.toString()).not.toMatch(/<script|onload=|<image/i)
  })
  it('describes its pictures', () => {
    for (const p of [s.photo, s.silhouette]) expect(p.alt.split(' ').length).toBeGreaterThanOrEqual(3)
  })
  it('uses every source it lists', () => {
    const used = [...s.summary.sources, ...Object.values(s.facts).map((f) => f!.source), s.movement.source, s.status.source]
    expect(s.sources.map((x) => x.id).filter((id) => !used.includes(id))).toEqual([])
  })
})

it.each<[string, (s: Species) => unknown]>([
  ['key', (s) => s.gbifKey],
  ['name', (s) => s.commonName],
  ['summary', (s) => s.summary.text],
  ['photo', (s) => s.photo.page],
  ['habitat map', (s) => s.habitatMaps.range ?? s.habitatMaps.model],
])('no two animals share a %s', (_, of) => expect(new Set(all.map(of)).size).toBe(all.length))
