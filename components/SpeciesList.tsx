'use client'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { findSpecies, type ListItem, type Query } from '@/lib/filters'
import { GROUPS, REGIONS, STATUSES, type Group, type Region } from '@/lib/types'
import { Shape } from './Shape'

const NONE: Query = { text: '', group: null, region: null }

export function SpeciesList({ list, current, onChoose }: { list: ListItem[]; current: string; onChoose?: () => void }) {
  const [q, setQ] = useState(NONE)
  const found = useMemo(() => findSpecies(list, q), [list, q])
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
      {found.length ? (
        <ul className="species">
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
