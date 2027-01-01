import { sample } from './fixtures/species'
import { speciesSchema } from './schema'

const ok = (v: unknown) => speciesSchema.safeParse(v).success

describe('speciesSchema', () => {
  it('takes a complete animal', () => expect(ok(sample)).toBe(true))
  it.each([
    ['a fact with an unknown source', { ...sample, facts: { ...sample.facts, diet: { text: 'Deer', source: 'missing' } } }],
    ['a summary with no source', { ...sample, summary: { text: 'x', sources: [] } }],
    ['a summary with an unknown source', { ...sample, summary: { text: 'x', sources: ['missing'] } }],
    ['a movement with no source', { ...sample, movement: { kind: 'local' } }],
    ['a movement with an unknown source', { ...sample, movement: { kind: 'local', source: 'missing' } }],
    ['a status with an unknown source', { ...sample, status: { ...sample.status, source: 'missing' } }],
    ['a status with no date', { ...sample, status: { category: 'EN' } }],
    ['an animal with no habitat map', { ...sample, habitatMaps: { range: null, model: null } }],
    ['an unknown region', { ...sample, regions: ['moon'] }],
    ['a non-commercial photo', { ...sample, photo: { ...sample.photo, licence: 'CC BY-NC 4.0' } }],
    ['a no-derivatives photo', { ...sample, photo: { ...sample.photo, licence: 'CC BY-ND 4.0' } }],
    ['a photo with no author', { ...sample, photo: { ...sample.photo, author: '' } }],
    ['a field it does not know', { ...sample, extra: 1 }],
  ])('refuses %s', (_, v) => expect(ok(v)).toBe(false))
})
