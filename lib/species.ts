import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { speciesSchema } from './schema'
import type { Species } from './types'

const DIR = path.join(process.cwd(), 'content/species')
let loaded: Species[] | undefined

/** Every animal, by common name. Read once at build time; a file with a mistake stops the build. */
export function allSpecies(): Species[] {
  loaded ??= readdirSync(DIR)
    .filter((f) => f.endsWith('.json'))
    .map((file) => {
      const result = speciesSchema.safeParse(JSON.parse(readFileSync(path.join(DIR, file), 'utf8')))
      if (!result.success)
        throw new Error(`${file}: ${result.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`)
      if (`${result.data.slug}.json` !== file) throw new Error(`${file}: its slug is "${result.data.slug}"`)
      return result.data
    })
    .sort((a, b) => a.commonName.localeCompare(b.commonName, 'en'))
  return loaded
}

export const speciesBySlug = (slug: string) => allSpecies().find((s) => s.slug === slug)
