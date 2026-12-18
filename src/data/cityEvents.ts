export interface CityEvent {
  id: string
  label: string
  ariaLabel: string
  image: string
  colorLayer: string
  badge: string
  overlayCity: string
  date: string
  time: string
  entry: string
  description: string
  /** Optional bullet points shown in place of the description paragraph. */
  descriptionList?: string[]
  registerCity: string
  dotLabel: string
  isOpen: boolean
  /** Show the details without the "Apply to Attend" button, e.g. while links are pending. */
  hideCta?: boolean
  hideBadge?: boolean
  detailsHref?: string
  ctaLabel?: string
}

const EVENT_OVERLAY =
  'linear-gradient(160deg, rgba(17,17,17,0.55) 0%, rgba(17,17,17,0.92) 100%)'

const COMING_SOON = {
  badge: 'Coming Soon',
  date: 'TBA',
  time: 'TBA',
  entry: 'TBA',
  description: 'Details TBA',
} as const

export const CITY_EVENTS_HEADING = {
  titleLead: 'The World Tour',
  titleHighlight: 'A Global Movement',
  lede: "This is more than a book tour. It's a global movement dedicated to celebrating and nurturing the qualities that make us uniquely human in the age of AI.",
  ledeMore: 'Explore upcoming events, reserve your place, and join the movement in your city.',
} as const

export const CITY_EVENTS: CityEvent[] = [
  {
    id: 'paris',
    label: 'Paris',
    ariaLabel: 'Paris — 21 Oct 2026, three sessions',
    // Demo image (Unsplash) — replace when final asset is ready:
    // https://images.unsplash.com/photo-1502602898657-3e91760cbb34
    image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=900&q=80&auto=format&fit=crop',
    colorLayer: EVENT_OVERLAY,
    badge: 'Upcoming',
    overlayCity: 'Paris',
    date: '21 Oct 2026',
    time: '09:00–20:30 EST',
    entry: '3 sessions',
    description: 'Keynote at UNLEASH World, conference at Thales HQ and a talk session at HEC Paris.',
    descriptionList: ['Keynote at UNLEASH World', 'Conference at Thales HQ', 'Talk Session at HEC Paris'],
    registerCity: 'Paris',
    dotLabel: 'Paris',
    isOpen: true,
    hideBadge: true,
    detailsHref: '/events/paris',
    ctaLabel: 'Inside Paris Event',
  },
  {
    id: 'dubai',
    label: 'Dubai',
    ariaLabel: 'Dubai — 14 Nov 2026, two sessions',
    image:
      'https://cdn-nexlink.s3.us-east-2.amazonaws.com/dubai-skyline-burj-khalifa-downtown-w1264x941_1794911798020_a9r8.avif',
    colorLayer: EVENT_OVERLAY,
    badge: 'Upcoming',
    overlayCity: 'Dubai',
    date: '14 Nov 2026',
    time: '10:00–21:30',
    entry: '2 sessions',
    description: 'Two sessions with Vineet Nayar at Forum 1 and Forum 3.',
    descriptionList: ['Forum 1 · 10:00–11:00', 'Forum 3 · 20:30–21:30'],
    registerCity: 'Dubai',
    dotLabel: 'Dubai',
    isOpen: true,
    hideBadge: true,
    detailsHref: '/events/dubai',
    ctaLabel: 'Inside Dubai Event',
  },
  {
    id: 'new-york',
    label: 'New York',
    ariaLabel: 'New York — Coming soon',
    // Demo image (Unsplash) — replace when final asset is ready:
    // https://images.unsplash.com/photo-1485871981521-5b1fd3805eee?w=900&q=80&auto=format&fit=crop
    image: 'https://images.unsplash.com/photo-1485871981521-5b1fd3805eee?w=900&q=80&auto=format&fit=crop',
    colorLayer: EVENT_OVERLAY,
    badge: COMING_SOON.badge,
    overlayCity: 'New York',
    date: COMING_SOON.date,
    time: COMING_SOON.time,
    entry: COMING_SOON.entry,
    description: COMING_SOON.description,
    registerCity: 'New York',
    dotLabel: 'New York',
    isOpen: false,
  },
  {
    id: 'london',
    label: 'London',
    ariaLabel: 'London — Coming soon',
    // Demo image (Unsplash) — replace when final asset is ready:
    // https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=900&q=80&auto=format&fit=crop
    image: 'https://hfms-book.s3.us-east-2.amazonaws.com/1105_1782994426419_y93w.jpg',
    colorLayer: EVENT_OVERLAY,
    badge: COMING_SOON.badge,
    overlayCity: 'London',
    date: COMING_SOON.date,
    time: COMING_SOON.time,
    entry: COMING_SOON.entry,
    description: COMING_SOON.description,
    registerCity: 'London',
    dotLabel: 'London',
    isOpen: false,
  },
  {
    id: 'singapore',
    label: 'Singapore',
    ariaLabel: 'Singapore — Coming soon',
    // Demo image (Unsplash) — replace when final asset is ready:
    // https://images.unsplash.com/photo-1548919973-5cef591cdbc9?w=900&q=80&auto=format&fit=crop
    image: 'https://hfms-book.s3.us-east-2.amazonaws.com/666_1782994531190_sr8n.jpg',
    colorLayer: EVENT_OVERLAY,
    badge: COMING_SOON.badge,
    overlayCity: 'Singapore',
    date: COMING_SOON.date,
    time: COMING_SOON.time,
    entry: COMING_SOON.entry,
    description: COMING_SOON.description,
    registerCity: 'Singapore',
    dotLabel: 'Singapore',
    isOpen: false,
  },
]

/**
 * Merge CMS events with site defaults. CMS can override/reorder known cities;
 * any default city missing from a stale CMS payload (e.g. only Paris + Dubai)
 * is appended so Coming Soon cards still appear.
 */
export function resolveCityEvents(cmsEvents?: CityEvent[] | null): CityEvent[] {
  if (!Array.isArray(cmsEvents) || cmsEvents.length === 0) {
    return CITY_EVENTS
  }

  const seen = new Set(cmsEvents.map((event) => event.id).filter(Boolean))
  const merged = [...cmsEvents]
  for (const fallback of CITY_EVENTS) {
    if (!seen.has(fallback.id)) merged.push(fallback)
  }
  return merged
}
