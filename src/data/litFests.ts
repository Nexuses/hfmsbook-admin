export type LitFest = {
  id: string
  city: string
  name: string
  /** Full festival run, e.g. "14 – 18 Jan 2027". Empty when not needed. */
  runs?: string
  /** Day of the session. */
  month: string
  day: string
  weekday: string
  fullDate: string
  year: string
  time: string
  venue: string
  image: string
  imageAlt: string
  comingSoon?: boolean
}

export const LIT_FESTS_HEADING = {
  titleLead: 'Literature Festivals',
  titleHighlight: 'Join the conversation in person',
  lede: "This season, Humans First, Machines Second comes alive at India's leading literature and ideas festivals. Find a session near you.",
}

export const LIT_FESTS: LitFest[] = [
  {
    id: 'pune',
    city: 'Pune',
    name: 'Pune MindFest 2026',
    month: 'DEC',
    day: '19',
    weekday: 'Saturday',
    fullDate: '19 Dec 2026',
    year: '2026',
    time: '12:30 – 1:15 PM',
    venue: 'Moolgaonkar Auditorium, ICC Trade Towers, Pune',
    image: '/assets/pune.webp',
    imageAlt: 'Shaniwar Wada, Pune',
  },
  {
    id: 'jaipur',
    city: 'Jaipur',
    name: 'Jaipur Literature Festival',
    runs: '14 – 18 Jan 2027',
    month: 'JAN',
    day: '17',
    weekday: 'Sunday',
    fullDate: '17 Jan 2027',
    year: '2027',
    time: '11:00 – 11:50 AM',
    venue: 'Charbagh Hall, Hotel Clarks Amer, Jawahar Lal Nehru Marg (opposite Fortis Escorts Hospital), Jaipur',
    image: 'https://images.unsplash.com/photo-1545126178-862cdb469409?w=1000&q=80&auto=format&fit=crop',
    imageAlt: 'Hawa Mahal, Jaipur',
  },
  {
    id: 'banaras',
    city: 'Banaras',
    name: 'Banaras Literature Festival',
    runs: '4 – 7 Feb 2027',
    month: 'FEB',
    day: '06',
    weekday: 'Saturday',
    fullDate: '6 Feb 2027',
    year: '2027',
    time: '1:00 – 1:45 PM',
    venue: 'Saraswat Manch, Hotel Taj Banaras, Varanasi',
    image: 'https://images.unsplash.com/photo-1561359313-0639aad49ca6?w=1000&q=80&auto=format&fit=crop',
    imageAlt: 'Ghats on the Ganges, Varanasi',
  },
  {
    id: 'kerala',
    city: 'Kerala',
    name: 'Kerala Literature Festival',
    runs: 'Coming soon',
    month: '',
    day: '',
    weekday: '',
    fullDate: '',
    year: '',
    time: '',
    venue: '',
    image: '/assets/kerala.png',
    imageAlt: 'Kozhikode beach, Kerala',
    comingSoon: true,
  },
]

/** Old default photos (saved in pages before the local images were added) -> the new ones. */
export const LEGACY_FEST_IMAGES: Record<string, string> = {
  'https://images.unsplash.com/photo-1760034588108-987757454c18?w=1000&q=80&auto=format&fit=crop': '/assets/pune.webp',
  'https://images.unsplash.com/photo-1654673286005-4f36c2ec1da3?w=1000&q=80&auto=format&fit=crop': '/assets/kerala.png',
}

/** Google Maps link that opens the place with a pin. */
export function mapsUrl(place: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`
}

export type LitFestsCmsData = {
  heading?: Partial<typeof LIT_FESTS_HEADING>
  festivals?: LitFest[]
}

export function buildDefaultLitFestsData() {
  return {
    heading: { ...LIT_FESTS_HEADING },
    festivals: structuredClone(LIT_FESTS),
  }
}
