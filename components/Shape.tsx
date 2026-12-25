import { asset } from '@/lib/asset'

/** An animal's silhouette, in the colour of the text around it. Decorative: its name is always beside it. */
export const Shape = ({ src, className = '' }: { src: string; className?: string }) => (
  <span
    className={`shape ${className}`}
    aria-hidden="true"
    style={{ maskImage: `url("${asset(src)}")`, WebkitMaskImage: `url("${asset(src)}")` }}
  />
)
