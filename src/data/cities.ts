export interface City {
  city: string
  isoDate?: string
  startIso?: string
  dateDisplay?: string
  venue?: string
  theme?: string
  cardImage: string
  registerUrl?: string
  /** City is announced but date and registration are not open yet. */
  comingSoon?: boolean
  /** Registration is shut for this city — replaces the register link with a notice. */
  completed?: {
    /** Wrap-up line shown in place of the countdown. Add only once the event has happened. */
    headline?: string
    note: string
  }
}

export const CITIES_HEADING = {
  titleLead: 'Six Cities, One Conversation',
  titleHighlight: 'The Humans First Tour',
  subtitle: '',
} as const

export const CITY_RECAP_HEADLINE = 'Relive the Moment'

export function getEventDayOfWeek(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'long' })
}

export const CITIES: City[] = [
  {
    city: 'Delhi',
    isoDate: '2026-08-02',
    startIso: '2026-08-02T16:00:00+05:30',
    dateDisplay: '2 Aug 2026',
    venue: 'Bhim Hall, Dr.Ambedkar International Centre (DAIC)',
    theme: 'Will Average People Still Matter?',
    cardImage: 'https://hfms-book.s3.us-east-2.amazonaws.com/Delhi_1797583619764_eglw.jpg',
    registerUrl: 'https://events.hfmsbook.com/events/evt_1782204507893_yu1e3jh',
    completed: {
      headline: CITY_RECAP_HEADLINE,
      note: 'Registration for this city has been closed.',
    },
  },
  {
    city: 'Mumbai',
    isoDate: '2026-08-08',
    startIso: '2026-08-08T16:00:00+05:30',
    dateDisplay: '8 Aug 2026',
    venue: 'Atrium Hall, National Stock Exchange (NSE)',
    theme: 'The Human Advantage',
    cardImage: 'https://hfms-book.s3.us-east-2.amazonaws.com/mumbai_1797583619793_43uc.jpg',
    registerUrl: 'https://events.hfmsbook.com/events/evt_1782206616842_rdumm5m',
    completed: {
      headline: CITY_RECAP_HEADLINE,
      note: 'Registration for this city has been closed.',
    },
  },
  {
    city: 'Bengaluru',
    isoDate: '2026-09-06',
    startIso: '2026-09-06T16:00:00+05:30',
    dateDisplay: '6 Sep 2026',
    venue: 'MLR Convention, J.P Nagar',
    theme: 'What AI Cannot Replace',
    cardImage: 'https://hfms-book.s3.us-east-2.amazonaws.com/banglore_1797583619762_5brt.jpg',
    registerUrl: 'https://events.hfmsbook.com/events/evt_1782206784481_37gn7y8',
    completed: {
      headline: CITY_RECAP_HEADLINE,
      note: 'Registration for this city has been closed.',
    },
  },
  {
    city: 'Chennai',
    isoDate: '2026-09-19',
    startIso: '2026-09-19T16:00:00+05:30',
    dateDisplay: '19 Sep 2026',
    venue: 'Anna Centenary Library - Auditorium',
    theme: 'Stay Curious. Stay Inspired.',
    cardImage: 'https://hfms-book.s3.us-east-2.amazonaws.com/chennai_1797583619762_sa6n.jpg',
    registerUrl: 'https://events.hfmsbook.com/events/evt_1782207095662_7wo2iav',
    completed: {
      headline: CITY_RECAP_HEADLINE,
      note: 'Registration for this city has been closed.',
    },
  },
  {
    city: 'Hyderabad',
    isoDate: '2026-09-27',
    startIso: '2026-09-27T16:00:00+05:30',
    dateDisplay: '27 Sep 2026',
    venue: 'The Pearl Club, Mindspace Business Park',
    theme: 'Why Human Potential Still Wins',
    cardImage: 'https://hfms-book.s3.us-east-2.amazonaws.com/hyderabad_1797583619764_9dw2.jpg',
    registerUrl: 'https://events.hfmsbook.com/events/evt_1782206956504_6kep5s6',
    completed: {
      headline: CITY_RECAP_HEADLINE,
      note: 'Registration for this city has been closed.',
    },
  },
  {
    city: 'Kolkata',
    isoDate: '2026-10-09',
    startIso: '2026-10-09T16:00:00+05:30',
    dateDisplay: '9 Oct 2026',
    venue: 'The Tollygunge Club',
    theme: 'What Part of Being Human Will You Never Give Up?',
    cardImage: 'https://hfms-book.s3.us-east-2.amazonaws.com/kolkata_1797583705989_nsyc.jpg',
    registerUrl: 'https://events.hfmsbook.com/events/evt_1782207229198_xl03tt1',
    completed: {
      headline: CITY_RECAP_HEADLINE,
      note: 'Registration for this city has been closed.',
    },
  },
]

/** A city counts as done once it has a wrap-up headline, not merely closed registrations. */
function hasTakenPlace(city: City): boolean {
  return Boolean(city.completed?.headline)
}

function cityRank(city: City): number {
  if (hasTakenPlace(city)) return 2
  if (city.comingSoon) return 1
  return 0
}

/**
 * Display order for the city grid: dated upcoming events lead with the soonest
 * first, announced-but-undated cities follow, and events that have already
 * happened sit below them, latest first. A city whose registrations have shut
 * but whose event is still ahead stays up top. Sorting on static fields only,
 * so server and client agree.
 */
export const ORDERED_CITIES: City[] = [...CITIES].sort((a, b) => {
  const rank = cityRank(a) - cityRank(b)
  if (rank !== 0) return rank
  if (hasTakenPlace(a)) {
    return (b.isoDate ?? '').localeCompare(a.isoDate ?? '')
  }
  return (a.isoDate ?? '').localeCompare(b.isoDate ?? '')
})

const CITY_DEFAULTS = new Map(
  CITIES.flatMap((city) => {
    const keys = [city.city.toLowerCase()]
    if (city.city === 'Bengaluru') keys.push('bangalore')
    return keys.map((key) => [key, city] as const)
  }),
)

const LEGACY_CARD_IMAGES = new Set([
  'https://nexuses.s3.us-east-2.amazonaws.com/Delhi_1784029961401_c28m.png',
  'https://nexuses.s3.us-east-2.amazonaws.com/mumbai_1784029961402_nhbs.png',
  'https://hfms-book.s3.us-east-2.amazonaws.com/image__1__1786626438803_zj47.png',
  'https://nexuses.s3.us-east-2.amazonaws.com/chennai_1784029961401_7yjt.png',
  'https://nexuses.s3.us-east-2.amazonaws.com/hyderabad_1784029961401_f4er.png',
  'https://nexuses.s3.us-east-2.amazonaws.com/kolkata_1784029961401_1rk3.png',
])

function isLegacyBlastHeadline(headline?: string) {
  return Boolean(headline && /event was a blast/i.test(headline))
}

/**
 * Homepage cards come from CMS. Known tour cities pick up the current photos
 * and recap line when a published layout still has the previous values.
 */
export function resolveCities(cmsCities?: City[] | null): City[] {
  if (!Array.isArray(cmsCities) || cmsCities.length === 0) return ORDERED_CITIES

  return cmsCities.map((city) => {
    const fallback = CITY_DEFAULTS.get(String(city.city || '').toLowerCase())
    if (!fallback) return city

    const cardImage =
      !city.cardImage || LEGACY_CARD_IMAGES.has(city.cardImage) || city.cardImage === fallback.cardImage
        ? fallback.cardImage
        : city.cardImage

    const headline = city.completed?.headline
    const useDefaultHeadline =
      Boolean(fallback.completed?.headline) &&
      (!headline || isLegacyBlastHeadline(headline) || headline === CITY_RECAP_HEADLINE)

    return {
      ...city,
      cardImage,
      completed: fallback.completed
        ? {
            headline: useDefaultHeadline ? fallback.completed.headline : headline,
            note: city.completed?.note || fallback.completed.note,
          }
        : city.completed,
    }
  })
}
