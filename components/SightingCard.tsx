'use client'
import { sightingDate } from '@/lib/date'
import type { Sighting } from '@/lib/sightings'
import { useEscape } from './useEscape'
import type { Found } from './useSightings'
import { useEffect, useRef } from 'react'

export { sightingDate }

function Item({ s }: { s: Sighting }) {
  const name = s.source === 'gbif' ? 'GBIF' : 'OBIS'
  const lines = [
    sightingDate(s.date),
    s.country,
    s.dataset,
    s.observer && s.observer !== s.photo?.author ? `Recorded by ${s.observer}` : null,
  ]
  return (
    <li>
      {s.photo && (
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element -- photos come from many outside hosts */}
          <img src={s.photo.url} alt="" loading="lazy" onError={(e) => e.currentTarget.closest('figure')?.remove()} />
          <figcaption>Photo: {[s.photo.author ?? 'author not given', s.photo.licence].filter(Boolean).join(', ')}</figcaption>
        </figure>
      )}
      {lines.map((text, i) => text && <p key={i}>{text}</p>)}
      <p>
        {s.inBoth && <span className="shared">In GBIF and OBIS</span>}{' '}
        <a href={s.url} target="_blank" rel="noopener noreferrer">
          {s.source === 'gbif' ? `Open in ${name}` : `Open its dataset in ${name}`}
        </a>
        {s.licence && <small> {s.licence}</small>}
      </p>
    </li>
  )
}

export function SightingCard({ state, items, onClose, onRetry }: Found & { onClose: () => void; onRetry: () => void }) {
  const open = state !== 'idle'
  const title = useRef<HTMLHeadingElement>(null)
  useEscape(open, onClose)
  useEffect(() => {
    if (open) title.current?.focus({ preventScroll: true })
  }, [open])
  if (state === 'idle') return null
  const again = () => {
    title.current?.focus({ preventScroll: true }) // the button is about to go
    onRetry()
  }
  return (
    <section className="sighting" role="dialog" aria-label="Records here">
      <header>
        <h2 ref={title} tabIndex={-1}>
          Records here
        </h2>
        <button type="button" aria-label="Close" onClick={onClose}>
          ×
        </button>
      </header>
      <div role="status">
        {state === 'loading' && <p>Looking…</p>}
        {state === 'failed' && <p>These records can&apos;t load right now.</p>}
        {state === 'failed' && (
          <button type="button" onClick={again}>
            Try again
          </button>
        )}
        {state === 'done' && !items.length && <p>No records here. Try closer to a dot.</p>}
        {items.length > 0 && (
          <p className="hidden">
            {items.length} {items.length === 1 ? 'record' : 'records'} listed
          </p>
        )}
      </div>
      {items.length > 0 && (
        <ul>
          {items.map((s) => (
            <Item key={s.id} s={s} />
          ))}
        </ul>
      )}
    </section>
  )
}
