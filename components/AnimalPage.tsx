import type { Species } from '@/lib/types'
import { DetailsCard } from './DetailsCard'
import { ShowOnMap } from './ShowOnMap'

/** One animal: its card, and word to the globe to show it. */
export function AnimalPage({ species, home = false }: { species: Species; home?: boolean }) {
  const { slug, gbifKey, obisName, habitatMaps, home: place } = species
  return (
    <>
      <ShowOnMap species={{ slug, gbifKey, obisName, habitatMaps, home: place }} home={home} />
      <DetailsCard key={slug} species={species} />
    </>
  )
}
