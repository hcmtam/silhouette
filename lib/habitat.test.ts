import { habitatShown, habitatTiles, readHabitat } from './habitat'

const both = { range: 1, model: 2 }

it('reads the choice in a link, and falls back to the range', () => {
  expect(readHabitat('?h=model')).toBe('model')
  expect(readHabitat('?h=off')).toBe('off')
  expect(readHabitat('?h=x')).toBe('range')
  expect(readHabitat('')).toBe('range')
})
it('shows the map that was asked for', () => {
  expect(habitatShown(both, 'range')).toEqual({ kind: 'range', id: 1 })
  expect(habitatShown(both, 'model')).toEqual({ kind: 'model', id: 2 })
  expect(habitatShown(both, 'off')).toBeNull()
})
it('shows the other map when an animal lacks one', () => {
  expect(habitatShown({ range: null, model: 2 }, 'range')).toEqual({ kind: 'model', id: 2 })
  expect(habitatShown({ range: 1, model: null }, 'model')).toEqual({ kind: 'range', id: 1 })
})
it('asks for the area the model is sure of, not every maybe', () => {
  expect(habitatTiles({ kind: 'range', id: 1 })).toContain('/taxon_ranges/1/{z}/{x}/{y}.png')
  expect(habitatTiles({ kind: 'model', id: 2 })).toMatch(/\/geomodel\/2\/\{z\}\/\{x\}\/\{y\}\.png\?thresholded=true$/)
})
