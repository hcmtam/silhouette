'use client'
import { useEffect } from 'react'
import { asset } from '@/lib/asset'
import { sightingDate } from '@/lib/date'
import { sourcesToShow, type MapFilter } from '@/lib/filters'
import type { Fetcher } from '@/lib/sightings'
import { MOVEMENTS, STATUSES, licenceUrl, type Picture, type Species } from '@/lib/types'
import { Shape } from './Shape'
import { useCounts, type Count } from './useCounts'

const FACTS = [
  ['size', 'Size'],
  ['diet', 'Diet'],
  ['habitat', 'Habitat'],
  ['range', 'Where it lives'],
] as const

const total = (name: string, n: Count) =>
  typeof n === 'number' ? (
    <li>
      {name}: {n.toLocaleString('en-GB')} {n === 1 ? 'record' : 'records'}
    </li>
  ) : null

const credit = (what: string, p: Picture) => (
  <>
    {what}:{' '}
    <a href={p.page} target="_blank" rel="noopener noreferrer">
      {p.author}
    </a>
    ,{' '}
    {licenceUrl(p.licence) ? (
      <a href={licenceUrl(p.licence)!} target="_blank" rel="noopener noreferrer">
        {p.licence}
      </a>
    ) : (
      p.licence
    )}
  </>
)

type Props = { species: Species; filter: MapFilter; retry?: number; fetcher?: Fetcher; onEmpty?: (empty: boolean) => void }

export function DetailsCard({ species: s, filter, retry, fetcher, onEmpty }: Props) {
  const counts = useCounts(s, filter, fetcher, retry)
  const statusPage = s.sources.find((x) => x.id === s.status.source)?.url ?? `https://www.gbif.org/species/${s.gbifKey}`
  const show = sourcesToShow(s, filter)
  const empty = (!show.gbif || counts.gbif === 0) && (!show.obis || counts.obis === 0)
  useEffect(() => onEmpty?.(empty), [onEmpty, empty])
  /** A small number that opens the source; the same number is in the list below. */
  const cite = (id: string) => {
    const i = s.sources.findIndex((x) => x.id === id)
    const { publisher, title, url } = s.sources[i]
    return (
      <sup key={id}>
        <a
          className="cite"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Source ${i + 1}: ${publisher}`}
          title={`${publisher}: ${title}`}
        >
          {i + 1}
        </a>
      </sup>
    )
  }
  return (
    <article className="details" key={s.slug}>
      <figure className="reveal">
        {/* eslint-disable-next-line @next/next/no-img-element -- a static site has no image server */}
        <img src={asset(s.photo.src)} alt={s.photo.alt} />
        <Shape src={s.silhouette.src} />
      </figure>
      <header>
        <h1>{s.commonName}</h1>
        <p className="scientific">{s.scientificName}</p>
        <p>
          <span className={`status ${s.status.category}`}>{STATUSES[s.status.category]}</span>{' '}
          <small>
            <a href={statusPage} target="_blank" rel="noopener noreferrer">
              IUCN Red List
            </a>
            , as of {sightingDate(s.status.asOf.slice(0, 7))}
          </small>
        </p>
      </header>
      <p className="summary">
        {s.summary.text} {s.summary.sources.map(cite)}
      </p>
      <dl>
        {FACTS.map(([k, name]) => {
          const f = s.facts[k]
          return (
            f && (
              <div key={k}>
                <dt>{name}</dt>
                <dd>
                  {f.text} {cite(f.source)}
                </dd>
              </div>
            )
          )
        })}
        <div>
          <dt>Movement</dt>
          <dd>
            {MOVEMENTS[s.movement.kind]} {cite(s.movement.source)}
          </dd>
        </div>
      </dl>
      <section aria-label="Records" className="records">
        <ul>
          {show.gbif && total('GBIF', counts.gbif)}
          {show.obis && total('OBIS', counts.obis)}
        </ul>
        {show.gbif && typeof counts.gbif === 'number' && counts.gbif < 100 && <p>Few public records.</p>}
        {s.sensitive && <p>Locations may be blurred to protect this animal.</p>}
      </section>
      {s.stories.map((x) => (
        <a key={x.url} className="story" href={x.url}>
          {x.label}
        </a>
      ))}
      <footer>
        <h2>Sources</h2>
        <ol>
          {s.sources.map((x) => (
            <li key={x.id}>
              <a href={x.url} target="_blank" rel="noopener noreferrer">
                {x.publisher}: {x.title}
              </a>
            </li>
          ))}
        </ol>
        <p>{credit('Photo', s.photo)}, cropped</p>
        <p>
          {credit('Silhouette', s.silhouette)}
          {s.silhouette.of && `. It shows a close relative: ${s.silhouette.of}`}
        </p>
      </footer>
    </article>
  )
}
