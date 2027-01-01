import { z } from 'zod'
import { GROUPS, MOVEMENTS, REGIONS, STATUSES, type Licence, type Species } from './types'

/** Checks the files in content/species. Used by the build, scripts and tests, never sent to the browser. */
const keys = <K extends string>(o: Record<K, string>) => z.enum(Object.keys(o) as [K, ...K[]])
const text = z.string().trim().min(1)
const licence = z.custom<Licence>(
  (v) => typeof v === 'string' && /^(Public domain|CC0|CC BY(-SA)? \d\.\d)$/.test(v),
  'needs an open licence',
)
const fact = z.strictObject({ text, source: text })
const picture = z.strictObject({ src: z.string().startsWith('/animals/'), alt: text, author: text, licence, page: z.url() })

export const speciesSchema: z.ZodType<Species> = z
  .strictObject({
    slug: z.string().regex(/^[a-z]+(-[a-z]+)*$/),
    commonName: text,
    scientificName: text,
    gbifKey: z.number().int().positive(),
    gbifName: text.optional(),
    obisName: text.nullable(),
    habitatMaps: z
      .strictObject({
        range: z.number().int().positive().nullable(),
        model: z.number().int().positive().nullable(),
        name: text.optional(),
      })
      .refine((m) => m.range || m.model, 'needs a habitat map'),
    group: keys(GROUPS),
    regions: z.array(keys(REGIONS)).min(1),
    home: z.strictObject({
      center: z.tuple([z.number().min(-180).max(180), z.number().min(-85).max(85)]),
      zoom: z.number().min(0).max(12),
    }),
    movement: z.strictObject({ kind: keys(MOVEMENTS), source: text }),
    status: z.strictObject({
      category: keys(STATUSES),
      asOf: z.iso.date(),
      source: text.optional(),
      gbif: keys(STATUSES).optional(),
    }),
    summary: z.strictObject({ text, sources: z.array(text).min(1) }),
    facts: z.strictObject({ size: fact.optional(), diet: fact, habitat: fact, range: fact }),
    sources: z.array(z.strictObject({ id: text, publisher: text, title: text, url: z.url(), accessed: z.iso.date() })).min(1),
    photo: picture,
    silhouette: picture.extend({ of: text.optional() }),
    sensitive: z.boolean(),
    stories: z.array(z.strictObject({ label: text, url: z.url() })),
  })
  .superRefine((s, ctx) => {
    const known = new Set(s.sources.map((x) => x.id))
    const used = [
      s.movement.source,
      ...(s.status.source ? [s.status.source] : []),
      ...s.summary.sources,
      ...Object.values(s.facts).flatMap((f) => (f ? [f.source] : [])),
    ]
    for (const id of used) if (!known.has(id)) ctx.addIssue({ code: 'custom', message: `no source called "${id}"` })
  })
