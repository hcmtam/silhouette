'use client'
import { useEffect } from 'react'
import type { Species } from '@/lib/types'
import { useAtlas } from './atlasContext'
import { DetailsCard } from './DetailsCard'

/** One animal: its card, and word to the globe to show it. */
export function AnimalPage({ species, home = false }: { species: Species; home?: boolean }) {
  const { filter, retry, show, setEmpty } = useAtlas()
  useEffect(() => show({ species, home }), [show, species, home])
  return <DetailsCard key={species.slug} species={species} filter={filter} retry={retry} onEmpty={setEmpty} />
}
