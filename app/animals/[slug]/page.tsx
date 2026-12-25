import type { Metadata } from 'next'
import { AnimalPage } from '@/components/AnimalPage'
import { asset } from '@/lib/asset'
import { allSpecies, speciesBySlug } from '@/lib/species'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => allSpecies().map(({ slug }) => ({ slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = speciesBySlug((await params).slug)!
  const image = { url: asset(s.photo.src), alt: s.photo.alt }
  return {
    title: `${s.commonName} (${s.scientificName})`,
    description: s.summary.text,
    openGraph: { title: s.commonName, description: s.summary.text, images: [image] },
  }
}

export default async function Page({ params }: Props) {
  return <AnimalPage species={speciesBySlug((await params).slug)!} />
}
