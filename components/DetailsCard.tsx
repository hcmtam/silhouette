import { asset } from '@/lib/asset'
import { sightingDate } from '@/lib/date'
import { MOVEMENTS, STATUSES, licenceUrl, type Picture, type Species } from '@/lib/types'
import { Records } from './Records'
import { Shape } from './Shape'

const FACTS = [
  ['size', 'Size'],
  ['diet', 'Diet'],
  ['habitat', 'Habitat'],
  ['range', 'Where it lives'],
] as const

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

/** What is known about one animal. All of it is in the page; only its records are looked up in the browser. */
export function DetailsCard({ species: s }: { species: Species }) {
  const statusPage = s.sources.find((x) => x.id === s.status.source)?.url ?? `https://www.gbif.org/species/${s.gbifKey}`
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
    <article className="details">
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
      <Records slug={s.slug} sensitive={s.sensitive} />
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
