import {
  AUTHOR_HERO_BODY,
  AUTHOR_HERO_HEADING,
  AUTHOR_HERO_QUOTE,
  AUTHOR_PORTRAIT_URL,
  AUTHOR_SIGNATURE_INVERTED_URL,
} from '@/data/authorHero'
import { CITY_EVENTS, CITY_EVENTS_HEADING } from '@/data/cityEvents'
import { MANIFESTO_LINES } from '@/data/manifesto'
import { MOSAIC_COLS, MOSAIC_HEADING } from '@/data/mosaic'
import { ASSETS } from '@/data/site'

export function buildDefaultAuthorHeroData() {
  return {
    titleLead: AUTHOR_HERO_HEADING.titleLead,
    titleHighlight: AUTHOR_HERO_HEADING.titleHighlight,
    body: [...AUTHOR_HERO_BODY],
    quote: AUTHOR_HERO_QUOTE,
    portraitUrl: AUTHOR_PORTRAIT_URL,
    signatureUrl: AUTHOR_SIGNATURE_INVERTED_URL,
  }
}

export function buildDefaultPromiseData() {
  return {
    eyebrow: 'The Humans First Promise',
    titleLead: 'Help people believe',
    titleHighlight: 'they are capable of more than they think.',
    body: 'A student. A colleague. A child. A stranger. You do not have to tell them about the movement. You do not have to tell them about the book. Just help them see themselves a little differently.',
    videoUrl: ASSETS.promiseVideo,
  }
}

export function buildDefaultMosaicData() {
  return {
    heading: { ...MOSAIC_HEADING },
    photos: MOSAIC_COLS.flat().map((photo, index) => ({
      id: `mosaic_${index + 1}`,
      src: photo.src,
      alt: photo.alt,
      youtubeId: photo.youtubeId,
    })),
  }
}

export function buildDefaultCityEventsData() {
  return {
    heading: { ...CITY_EVENTS_HEADING },
    events: structuredClone(CITY_EVENTS),
  }
}

export function buildDefaultManifestoData() {
  return {
    eyebrow: 'This is not a book launch',
    titleLead: 'What we refuse to give up',
    titleHighlight: 'in the age of AI.',
    lines: MANIFESTO_LINES.map((line, index) => ({
      id: `manifesto_${index + 1}`,
      title: line.title,
      subtitle: line.subtitle,
    })),
  }
}

export function buildDefaultWallData() {
  return {
    kicker: 'The Humans First Wall',
    titleLead: 'What part of being human',
    titleHighlight: 'will you never give up?',
    intro: 'You probably already know. Add it to the wall, beside hundreds who felt the same.',
    countSuffix: 'answers and counting across India.',
  }
}
