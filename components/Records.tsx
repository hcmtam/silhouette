'use client'
import { useAtlas } from './atlasContext'
import { NO_COUNTS, type Count } from './useCounts'

const total = (name: string, n: Count) =>
  typeof n === 'number' && (
    <li>
      {name}: {n.toLocaleString('en-GB')} {n === 1 ? 'record' : 'records'}
    </li>
  )

/** How many records each service has of the animal on this page. */
export function Records({ slug, sensitive }: { slug: string; sensitive: boolean }) {
  const { shown, counts } = useAtlas()
  // on the way from one animal to the next, the counts are still the last one's
  const { gbif, obis } = shown === slug ? counts : NO_COUNTS
  return (
    <section aria-label="Records" className="records">
      <ul>
        {total('GBIF', gbif)}
        {total('OBIS', obis)}
      </ul>
      {typeof gbif === 'number' && gbif < 100 && <p>Few public records.</p>}
      {sensitive && <p>Locations may be blurred to protect this animal.</p>}
    </section>
  )
}
