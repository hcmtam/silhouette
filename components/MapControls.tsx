'use client'
import type { ReactNode } from 'react'
import { FIRST_YEAR, LAST_YEAR, type MapFilter, type SourceChoice } from '@/lib/filters'
import { MONTHS } from '@/lib/months'

const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i)
const SOURCES: [SourceChoice, string][] = [
  ['both', 'Both'],
  ['gbif', 'GBIF'],
  ['obis', 'OBIS'],
]

type Props = { filter: MapFilter; hasObis: boolean; onChange: (f: MapFilter) => void; children?: ReactNode }

export function MapControls({ filter, hasObis, onChange, children }: Props) {
  const [from, to] = filter.years
  const year = (label: string, value: number, set: (y: number) => [number, number]) => (
    <select aria-label={label} value={value} onChange={(e) => onChange({ ...filter, years: set(Number(e.target.value)) })}>
      {YEARS.map((y) => (
        <option key={y}>{y}</option>
      ))}
    </select>
  )
  return (
    <div className="controls" role="group" aria-label="Map filters">
      <div className="row">
        {year('From year', from, (y) => [Math.min(y, to), to])}
        <span aria-hidden="true">to</span>
        {year('To year', to, (y) => [from, Math.max(y, from)])}
        <select
          aria-label="Month"
          value={filter.month ?? ''}
          onChange={(e) => onChange({ ...filter, month: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">All year</option>
          {MONTHS.map((m, i) => (
            <option key={m} value={i + 1}>
              {m}
            </option>
          ))}
        </select>
        {hasObis && (
          <fieldset disabled={!!filter.month}>
            <legend className="hidden">Source</legend>
            {SOURCES.map(([id, name]) => (
              <label key={id} className={id}>
                <input
                  type="radio"
                  name="source"
                  checked={filter.month ? id === 'gbif' : filter.source === id}
                  onChange={() => onChange({ ...filter, source: id })}
                />
                <span>{name}</span>
              </label>
            ))}
          </fieldset>
        )}
      </div>
      {hasObis && filter.month && <p>OBIS can&apos;t be filtered by month, so this shows GBIF only.</p>}
      {children}
      <p>Dots are reported sightings.</p>
    </div>
  )
}
