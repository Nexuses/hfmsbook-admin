import { ASSETS } from '@/data/site'
import { VIDEOS } from '@/data/videos'

const featuredVideo = VIDEOS.find((video) => video.featured) || VIDEOS[0]

/** Default copy of the home hero. Anything saved from Admin replaces these. */
export const HERO_DEFAULTS = {
  headingLead: 'Why we choose',
  markImage: ASSETS.heroMark,
  markAlt: 'Humans First',
  quote:
    'The greatest danger of the artificial intelligence (AI) age is not smarter machines. It is humans slowly losing belief in their own uniqueness.',
  videoLabel: 'Watch the video',
  videoTitle: featuredVideo?.title || 'Why humans still matter',
  showVideo: true,
  youtubeId: featuredVideo?.youtubeId || 'uToRdEeLfw8',
}
