import type { Species } from '../types'

const picture = { alt: 'A sample', author: 'A. Person', licence: 'CC0' as const, page: 'https://example.org/p' }

/** A small, valid animal for tests; not real content. */
export const sample: Species = {
  slug: 'sample',
  commonName: 'Sample cat',
  scientificName: 'Exemplum felis',
  gbifKey: 1,
  obisName: null,
  habitatMaps: { range: 101, model: 102 },
  group: 'carnivores',
  regions: ['asia'],
  home: { center: [80, 22], zoom: 3 },
  movement: { kind: 'local', source: 'one' },
  status: { category: 'EN', asOf: '2026-07-28' },
  summary: { text: 'A cat used in tests.', sources: ['one'] },
  facts: {
    diet: { text: 'Deer', source: 'one' },
    habitat: { text: 'Forest', source: 'one' },
    range: { text: 'South Asia', source: 'one' },
  },
  sources: [{ id: 'one', publisher: 'Example', title: 'A page', url: 'https://example.org/one', accessed: '2026-12-24' }],
  photo: { ...picture, src: '/animals/sample/photo.jpg' },
  silhouette: { ...picture, src: '/animals/sample/silhouette.svg' },
  sensitive: false,
  stories: [],
}

export const tiger: Species = {
  ...sample,
  slug: 'tiger',
  commonName: 'Tiger',
  scientificName: 'Panthera tigris',
  gbifKey: 5219416,
  sensitive: true,
}
export const orca: Species = {
  ...sample,
  slug: 'orca',
  commonName: 'Orca',
  scientificName: 'Orcinus orca',
  gbifKey: 2440483,
  obisName: 'Orcinus orca',
  group: 'marine-mammals',
  regions: ['pacific', 'arctic'],
  home: { center: [-124, 49], zoom: 3 },
  movement: { kind: 'seasonal', source: 'one' },
  status: { category: 'DD', asOf: '2026-07-28' },
  stories: [{ label: 'Follow orcas in Fin', url: 'https://hcmtam.github.io/fin/' }],
}
export const tortoise: Species = {
  ...sample,
  slug: 'galapagos-tortoise',
  commonName: 'Galápagos tortoise',
  scientificName: 'Chelonoidis porteri',
  gbifKey: 8305340,
  group: 'reptiles',
  regions: ['central-south-america', 'pacific'],
}
