'use client'
import Link from 'next/link'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { findSpecies, type ListItem, type Query } from '@/lib/filters'
import { GROUPS, REGIONS, STATUSES, type Group, type Region } from '@/lib/types'
import { Shape } from './Shape'

const NONE: Query = { text: '', group: null, region: null }

function showCurrent(ul: HTMLElement) {
  const row = ul.querySelector('[aria-current]')?.getBoundingClientRect()
  if (!row) return
  const box = ul.getBoundingClientRect()
  if (row.top < box.top || row.bottom > box.bottom) ul.scrollTop += row.top - box.top - (box.height - row.height) / 2
}

export function SpeciesList({ list, current, onChoose }: { list: ListItem[]; current: string; onChoose?: () => void }) {
  const [q, setQ] = useState(NONE)
  const found = useMemo(() => findSpecies(list, q), [list, q])
  const rows = useRef<HTMLUListElement>(null)
  const any = found.length > 0
  const filtered = !!(q.text || q.group || q.region)

  // Brings the open animal into view, on arrival and when a hidden list is shown. It runs first, so no other rows count as near.
  useLayoutEffect(() => {
    const ul = rows.current
    if (!ul) return
    showCurrent(ul)
    let height = ul.clientHeight
    const size = new ResizeObserver(() => {
      const shown = height === 0 && ul.clientHeight > 0
      height = ul.clientHeight
      if (shown) showCurrent(ul)
    })
    size.observe(ul)
    return () => size.disconnect()
  }, [current, any])

  // A new search starts at its first animal; a cleared one goes back to the open animal.
  useLayoutEffect(() => {
    const ul = rows.current
    if (!ul) return
    if (filtered) ul.scrollTop = 0
    else showCurrent(ul)
  }, [q, filtered])

  // Marks rows as they come near, so their silhouettes load then.
  useEffect(() => {
    const ul = rows.current
    if (!ul) return
    const near = new IntersectionObserver(
      (seen) => {
        for (const { isIntersecting, target } of seen) {
          if (!isIntersecting) continue
          ;(target as HTMLElement).dataset.near = ''
          near.unobserve(target)
        }
      },
      { root: ul, rootMargin: '300px 0px' },
    )
    for (const li of ul.children) near.observe(li)
    return () => near.disconnect()
  }, [found])

  return (
    <>
      <div className="search">
        <input
          type="search"
          aria-label="Search animals"
          placeholder={`Search ${list.length} animals`}
          value={q.text}
          onChange={(e) => setQ({ ...q, text: e.target.value })}
        />
        <div className="pair">
          <select
            aria-label="Group"
            value={q.group ?? ''}
            onChange={(e) => setQ({ ...q, group: (e.target.value as Group) || null })}
          >
            <option value="">All groups</option>
            {Object.entries(GROUPS).map(([k, name]) => (
              <option key={k} value={k}>
                {name}
              </option>
            ))}
          </select>
          <select
            aria-label="Region"
            value={q.region ?? ''}
            onChange={(e) => setQ({ ...q, region: (e.target.value as Region) || null })}
          >
            <option value="">All regions</option>
            {Object.entries(REGIONS).map(([k, name]) => (
              <option key={k} value={k}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>
      {any ? (
        <ul className="species" ref={rows}>
          {found.map((s) => (
            <li key={s.slug}>
              <Link href={`/animals/${s.slug}/`} aria-current={s.slug === current ? 'page' : undefined} onClick={onChoose}>
                <Shape src={s.silhouette.src} />
                <span>
                  <b>{s.commonName}</b> <i>{s.scientificName}</i>{' '}
                  <small className={`status ${s.status.category}`}>{STATUSES[s.status.category]}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="none">
          <p>No animals match. Try another name or clear the filters.</p>
          <button type="button" onClick={() => setQ(NONE)}>
            Clear filters
          </button>
        </div>
      )}
    </>
  )
}
