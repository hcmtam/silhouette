import { findSpecies } from '@/lib/filters'
import { allSpecies } from '@/lib/species'
import { GROUPS, REGIONS } from '@/lib/types'

const all = allSpecies()
const none = { text: '', group: null, region: null }

it('finds every animal by either name, and by its group and region', () => {
  for (const s of all) {
    for (const text of [s.commonName, s.scientificName]) expect(findSpecies(all, { ...none, text })).toContain(s)
    for (const region of s.regions) expect(findSpecies(all, { text: '', group: s.group, region })).toContain(s)
  }
})
it('has animals in every group and every region', () => {
  for (const group of Object.keys(GROUPS) as (keyof typeof GROUPS)[])
    expect(findSpecies(all, { ...none, group }), group).not.toEqual([])
  for (const region of Object.keys(REGIONS) as (keyof typeof REGIONS)[])
    expect(findSpecies(all, { ...none, region }), region).not.toEqual([])
})
