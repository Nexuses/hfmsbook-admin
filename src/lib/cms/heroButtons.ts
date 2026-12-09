import { BOOK_AVAILABILITY } from '@/data/bookPageContent'
import type { CmsButton } from './buttons'

/** The home hero's two original buttons, as editable data. */
export function buildDefaultHeroButtons(ctaLabel?: string): CmsButton[] {
  const label = (ctaLabel || '').trim() || 'Meet Vineet Nayar'
  return [
    {
      id: 'hero_primary',
      label: `${label} in your city`,
      href: '#cities-cards',
      variant: 'primary',
      newTab: false,
    },
    {
      id: 'hero_secondary',
      label: 'Buy Now on Amazon',
      href: BOOK_AVAILABILITY.amazonUrl,
      variant: 'secondary',
      newTab: true,
    },
  ]
}
