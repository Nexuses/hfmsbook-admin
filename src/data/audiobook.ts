/**
 * Content for the Audiobook landing page (/audiobook).
 * Everything here is the default copy; the page is also an editable "Audiobook page" block in
 * Admin > Pages, and anything saved there is merged over these defaults.
 */
export const AUDIOBOOK_PAGE_SLUG = 'audiobook'

export const AUDIOBOOK_META = {
  title: 'Humans First, Machines Second | The Audiobook',
  description:
    '30 Sparks to Reimagine Winning in the Age of AI. Listen to the audiobook, narrated by Vineet Nayar.',
}

export type PlatformIconKey = 'spotify' | 'audible' | 'abn' | 'kobo' | 'googleplay' | 'chirp' | 'generic'

export type AudiobookPlatform = {
  name: string
  icon: PlatformIconKey
  url: string
}

export type AudiobookNoteParagraph = {
  text: string
  big?: boolean
  /** A phrase inside `text` that gets the yellow highlighter. */
  highlight?: string
}

export type AudiobookData = {
  hero: {
    eyebrow: string
    titleLine1: string
    titleLine2: string
    tagline: string
    byPrefix: string
    author: string
    narrator: string
    listenLabel: string
    coverImage: string
    coverAlt: string
    /** Show the free-preview player under the cover (its content comes from the preview block). */
    showPlayer: boolean
  }
  platforms: AudiobookPlatform[]
  preview: {
    eyebrow: string
    headingBefore: string
    headingHighlight: string
    cardLabel: string
    cardTitle: string
    cardSubtitle: string
    /** Book cover shown on the player. */
    coverImage: string
    /** Hosted .mp3 of the sample. Empty = a simulated preview. */
    audioUrl: string
    seconds: number
    barLabel: string
    barTitle: string
  }
  think: {
    eyebrow: string
    headingBefore: string
    headingHighlight: string
    dilemmaLabel: string
    dilemmaQuestion: string
    optionA: string
    optionB: string
    answerLabel: string
    answerText: string
    answerNote: string
    dilemmaFoot: string
    dilemmaFootLinkLabel: string
    sparkLabel: string
    sparkPlaceholder: string
    sparkButton: string
    askAboutButton: string
    sparkFoot: string
    sparks: string[]
  }
  ask: {
    eyebrow: string
    headingBefore: string
    headingHighlight: string
    lead: string
    magazineKicker: string
    magazineTitle: string
    magazineTagline: string
    steps: string[]
    nudgeLabel: string
    nudges: { label: string; text: string }[]
    thanksEyebrow: string
    thanksText: string
    thanksNote: string
    submitLabel: string
    anotherLabel: string
  }
  note: {
    eyebrow: string
    headingBefore: string
    headingHighlight: string
    paragraphs: AudiobookNoteParagraph[]
    signature: string
    photo: string
    /** Launch / note video (left column). Empty = no video. */
    videoUrl: string
    photoName: string
    photoCaption: string
  }
  join: {
    eyebrow: string
    headingBefore: string
    headingHighlight: string
    lead: string
    perks: string[]
    wantsLabel: string
    wants: string[]
    submitLabel: string
  }
  cta: {
    headingMain: string
    headingAccent: string
  }
}

export const AUDIOBOOK_PLATFORMS: AudiobookPlatform[] = [
  {
    name: 'Spotify',
    icon: 'spotify',
    url: 'https://open.spotify.com/show/2sripXATpaYUK9KPBeu8N2',
  },
  {
    name: 'Audible',
    icon: 'audible',
    url: 'https://www.audible.in/pd/Humans-First-Machines-Second-Audiobook/B0HHQT266V',
  },
  {
    name: 'AudiobooksNow',
    icon: 'abn',
    url: 'https://www.audiobooksnow.com/audiobook/humans-first-machines-second/10495327/',
  },
  {
    name: 'Kobo',
    icon: 'kobo',
    url: 'https://www.kobo.com/sg/en/audiobook/humans-first-machines-second-1',
  },
  {
    name: 'Google Play Books',
    icon: 'googleplay',
    url: 'https://play.google.com/store/audiobooks/details/Humans_First_Machines_Second?id=AQAAAEAGESVRMM&hl=en_SG',
  },
  {
    name: 'Chirp',
    icon: 'chirp',
    url: 'https://www.chirpbooks.com/audiobooks/humans-first-machines-second-by-vineet-nayar',
  },
]

/** The four buttons every page was saved with before Google Play Books and Chirp were added. */
const ORIGINAL_PLATFORM_ICONS = ['spotify', 'audible', 'abn', 'kobo']

/** Pages saved with the untouched original four buttons also get the two new ones. */
function withNewPlatforms(platforms: AudiobookPlatform[] | undefined): AudiobookPlatform[] | undefined {
  if (!Array.isArray(platforms)) return platforms
  const icons = platforms.map((p) => p.icon)
  const untouchedOriginal =
    icons.length === ORIGINAL_PLATFORM_ICONS.length && ORIGINAL_PLATFORM_ICONS.every((icon, i) => icons[i] === icon)
  if (!untouchedOriginal) return platforms
  return [...platforms, ...structuredClone(AUDIOBOOK_PLATFORMS.slice(ORIGINAL_PLATFORM_ICONS.length))]
}

export const AUDIOBOOK_ROLES = [
  'Professional',
  'Student',
  'Manager',
  'Business leader',
  'Educator',
  'Parent',
  'Other',
]

export function buildDefaultAudiobookData(): AudiobookData {
  return {
    hero: {
      eyebrow: 'Global Best Seller Author',
      titleLine1: 'Humans First,',
      titleLine2: 'Machines Second',
      tagline: '30 Sparks to Reimagine Winning in the Age of AI',
      byPrefix: 'by',
      author: 'Vineet Nayar',
      narrator: 'narrated by the author',
      listenLabel: 'Listen on',
      coverImage: '/assets/audiobook/cover.jpg',
      coverAlt: 'Humans First, Machines Second audiobook cover',
      showPlayer: true,
    },
    platforms: structuredClone(AUDIOBOOK_PLATFORMS),
    preview: {
      eyebrow: 'Free preview',
      headingBefore: 'Press play before',
      headingHighlight: 'you decide',
      cardLabel: 'Preview',
      cardTitle: 'Humans First, Machines Second',
      cardSubtitle: '',
      coverImage: '/assets/audiobook/cover.jpg',
      audioUrl: '',
      seconds: 120,
      barLabel: 'Free preview',
      barTitle: 'Humans First, Machines Second',
    },
    think: {
      eyebrow: 'Try it now',
      headingBefore: 'Warm up your',
      headingHighlight: 'thinking',
      dilemmaLabel: 'This week’s dilemma',
      dilemmaQuestion: 'Promote the top performer, or the person who lifts the team?',
      optionA: 'Promote the top performer',
      optionB: 'Promote the person who lifts the team',
      answerLabel: 'Vineet’s answer',
      answerText:
        'Promote the person who lifts the team. A top performer raises their own numbers. A multiplier raises everyone else’s.',
      answerNote: 'Dummy answer for the prototype',
      dilemmaFoot: 'Vote first, then see the answer. New dilemma every week.',
      dilemmaFootLinkLabel: 'Get it on WhatsApp',
      sparkLabel: 'Spark a question',
      sparkPlaceholder: 'A question you’ve never thought to ask yourself.',
      sparkButton: 'Spark a question',
      askAboutButton: 'Ask Vineet about it',
      sparkFoot: '30 Sparks, one for every chapter of the book.',
      sparks: [
        'What part of being human will you never give up?',
        'What would you do differently if no one measured it?',
        'Who believed in you before you believed in yourself?',
        'What decision are you still waiting for permission to make?',
        'What are you holding on to that a machine could carry for you?',
        'When did you last change your mind, and why?',
      ],
    },
    ask: {
      eyebrow: 'Ask Vineet',
      headingBefore: 'What would you like',
      headingHighlight: 'to ask Vineet Nayar?',
      lead: 'He personally answers selected questions in The Human Edit, our quarterly magazine.',
      magazineKicker: 'Issue 01 · Quarterly',
      magazineTitle: 'The Human Edit',
      magazineTagline: 'You asked. Vineet answered.',
      steps: [
        'You send a question',
        'Our team picks the ones that help the most people',
        'Vineet answers in the next issue, with your first name and city',
      ],
      nudgeLabel: 'Need a nudge?',
      nudges: [
        { label: 'AI and my job', text: 'I’m worried about AI and my job. ' },
        { label: 'A difficult boss', text: 'How do I deal with a difficult boss? ' },
        {
          label: 'A team that won’t take initiative',
          text: 'How do I get my team to take initiative? ',
        },
        { label: 'My child’s future', text: 'What should I tell my child about the future? ' },
      ],
      thanksEyebrow: 'Question received',
      thanksText:
        'Our team reads every question. Vineet personally answers selected questions in The Human Edit. The first issue goes out at the end of February.',
      thanksNote: 'While you wait, press play on the preview above, or ask another one.',
      submitLabel: 'Send my question',
      anotherLabel: 'Ask another question',
    },
    note: {
      eyebrow: 'A note from the author',
      headingBefore: 'Some ideas take years to find',
      headingHighlight: '',
      paragraphs: [
        {
          big: true,
          text: 'And isn’t it fascinating how the same words can mean something entirely different to us at different stages of our lives?',
        },
        {
          text: 'Recording the audiobook of Humans First, Machines Second took me back to the many conversations, personal experiences, and moments of self-doubt that led to this book.',
        },
        {
          text: 'When I decided to narrate it myself, I wanted it to feel less like someone reading a book to you and more like two people sitting together, having a conversation. Because sometimes, a pause, a hesitation, or the emotion in someone’s voice can communicate as much as the words themselves.',
        },
        {
          text: 'You may be at a crossroads in your career, questioning a decision, rediscovering an ambition, or simply trying to make sense of a world that is changing faster than you imagined.',
        },
        {
          text: 'Somewhere in these 30 Sparks, I hope you find an answer to a question you’ve been struggling with. Or, even better, a question you’ve never thought of asking yourself.',
        },
        {
          text: 'Humans First, Machines Second is now available as an audiobook, narrated in my own voice.',
        },
        {
          text: 'Take it along on your next walk, your drive to work, or those quiet moments you have all to yourself. You don’t have to agree with everything you hear. Challenge the ideas, question them and build your own.',
        },
        {
          big: true,
          text: 'In a world that constantly demands our attention, I hope you find a little time to listen. And a little more time to think.',
        },
      ],
      signature: '/assets/audiobook/signature.png',
      photo: '',
      videoUrl:
        'https://ik.imagekit.io/zkan0at6z/Vineet-nayar/Audiobook%20Launch%20Video.mp4',
      photoName: 'Vineet Nayar',
      photoCaption: 'Former CEO of HCL Technologies. Founder Chairman, Sampark Foundation.',
    },
    join: {
      eyebrow: 'The community',
      headingBefore: 'Join the Humans',
      headingHighlight: 'First community',
      lead: 'Vineet’s best ideas, delivered to you on WhatsApp and email. No need to go looking.',
      perks: [
        'A new Spark every week',
        'Idea Shots on what is in the news',
        'The Human Edit, every quarter',
      ],
      wantsLabel: 'What would you like from Humans First?',
      wants: ['Weekly Sparks', 'Idea Shots', 'The Human Edit', 'Events and tour', 'Mentorship news'],
      submitLabel: 'Join the community',
    },
    cta: {
      headingMain: 'A little time to listen.',
      headingAccent: 'A little more to think.',
    },
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

/** Deep-merge saved CMS data over the defaults. Saved arrays (even empty ones) replace the default array. */
function mergeDeep<T>(base: T, override: unknown): T {
  if (override === undefined || override === null) return base
  if (Array.isArray(base)) return (Array.isArray(override) ? override : base) as T
  if (isRecord(base)) {
    if (!isRecord(override)) return base
    const out: Record<string, unknown> = { ...base }
    for (const key of Object.keys(base)) {
      out[key] = mergeDeep((base as Record<string, unknown>)[key], override[key])
    }
    return out as T
  }
  if (typeof base === typeof override) return override as T
  return base
}

/* ------------------------------------------------------------------------------------------
 * One CMS block per page section. Each block stores only its own section's content, so every
 * section can be edited, reordered, hidden, duplicated or removed in Admin > Pages.
 * ------------------------------------------------------------------------------------------ */
export const AUDIOBOOK_BLOCK_TYPES = [
  'audiobookHero',
  'audiobookPreview',
  'audiobookThink',
  'audiobookAsk',
  'audiobookNote',
  'audiobookJoin',
  'audiobookCta',
] as const
/** Sections placed on a fresh Audiobook page (the "Warm up your thinking" block is still available to add). */
export const AUDIOBOOK_PAGE_SECTIONS = [
  'audiobookHero',
  'audiobookPreview',
  'audiobookAsk',
  'audiobookNote',
  'audiobookJoin',
  'audiobookCta',
] as const

export type AudiobookBlockType = (typeof AUDIOBOOK_BLOCK_TYPES)[number]

export type AudiobookHeroData = AudiobookData['hero'] & { platforms: AudiobookPlatform[] }
export type AudiobookPreviewData = AudiobookData['preview'] & { platforms: AudiobookPlatform[] }
export type AudiobookThinkData = AudiobookData['think']
export type AudiobookAskData = AudiobookData['ask']
export type AudiobookNoteData = AudiobookData['note']
export type AudiobookJoinData = AudiobookData['join']
export type AudiobookCtaData = AudiobookData['cta'] & { platforms: AudiobookPlatform[] }

type SectionDataMap = {
  audiobookHero: AudiobookHeroData
  audiobookPreview: AudiobookPreviewData
  audiobookThink: AudiobookThinkData
  audiobookAsk: AudiobookAskData
  audiobookNote: AudiobookNoteData
  audiobookJoin: AudiobookJoinData
  audiobookCta: AudiobookCtaData
}

export function buildDefaultAudiobookSectionData<T extends AudiobookBlockType>(type: T): SectionDataMap[T] {
  const d = buildDefaultAudiobookData()
  const map: SectionDataMap = {
    audiobookHero: { ...d.hero, platforms: d.platforms },
    audiobookPreview: { ...d.preview, platforms: structuredClone(d.platforms) },
    audiobookThink: d.think,
    audiobookAsk: d.ask,
    audiobookNote: d.note,
    audiobookJoin: d.join,
    audiobookCta: { ...d.cta, platforms: structuredClone(d.platforms) },
  }
  return map[type] as SectionDataMap[T]
}

export function resolveAudiobookSection<T extends AudiobookBlockType>(
  type: T,
  cmsData?: Record<string, unknown> | null,
): SectionDataMap[T] {
  const defaults = buildDefaultAudiobookSectionData(type)
  const merged = mergeDeep(defaults, cmsData || undefined) as SectionDataMap[T]
  if (type === 'audiobookHero' || type === 'audiobookPreview' || type === 'audiobookCta') {
    const withPlatforms = merged as { platforms?: AudiobookPlatform[] }
    withPlatforms.platforms = withNewPlatforms(withPlatforms.platforms)
  }
  if (type === 'audiobookHero') {
    const hero = merged as AudiobookHeroData
    // Pages saved before the badge was renamed still carry the old default text.
    if (hero.eyebrow === 'The Audiobook' || hero.eyebrow === 'Global Best Seller') {
      hero.eyebrow = (defaults as AudiobookHeroData).eyebrow
    }
  }
  if (type === 'audiobookPreview') {
    const preview = merged as AudiobookPreviewData
    // The old card title was removed; show the book title instead.
    if (preview.cardTitle === 'Hear the first minutes') {
      preview.cardTitle = (defaults as AudiobookPreviewData).cardTitle
    }
    // The author line under the title was removed.
    if (preview.cardSubtitle === 'Vineet Nayar') preview.cardSubtitle = ''
  }
  if (type === 'audiobookNote') {
    const note = merged as AudiobookNoteData
    const defaultsNote = defaults as AudiobookNoteData
    // New layout uses video, not portrait — drop old default photo paths.
    if (
      !note.photo ||
      note.photo === '/assets/figma/vineet-nayar.webp' ||
      note.photo === '/assets/vineet.jpg'
    ) {
      note.photo = ''
    }
    if (!note.videoUrl) note.videoUrl = defaultsNote.videoUrl
    // The highlighted part of this title was removed.
    if (note.headingHighlight === 'the right words.') note.headingHighlight = ''
    // The underline on the closing line was removed.
    note.paragraphs = note.paragraphs.map((paragraph) =>
      paragraph.highlight === 'I hope you find a little time to listen.'
        ? { ...paragraph, highlight: '' }
        : paragraph,
    )
  }
  if (type === 'audiobookAsk') {
    const ask = merged as AudiobookAskData
    // Earlier wording of the title and lead.
    if (ask.headingHighlight === 'to ask Vineet?') ask.headingHighlight = 'to ask Vineet Nayar?'
    if (ask.lead === 'Vineet personally answers selected questions in The Human Edit, our quarterly magazine.') {
      ask.lead = (defaults as AudiobookAskData).lead
    }
  }
  if (type === 'audiobookJoin') {
    const join = merged as AudiobookJoinData
    const legacy = join.headingBefore === 'Join the Humans First' && join.headingHighlight === 'community'
    const previous = join.headingBefore === 'Join the' && join.headingHighlight === 'Humans First community'
    if (legacy || previous) {
      join.headingBefore = 'Join the Humans'
      join.headingHighlight = 'First community'
    }
  }
  return merged
}

const LEGACY_PREFIX: Record<string, AudiobookBlockType> = {
  hero: 'audiobookHero',
  preview: 'audiobookPreview',
  think: 'audiobookThink',
  ask: 'audiobookAsk',
  note: 'audiobookNote',
  join: 'audiobookJoin',
  cta: 'audiobookCta',
}

/** Content of the old single "Audiobook page" block, split into the per-section blocks. */
export function splitLegacyAudiobookData(
  legacy?: Record<string, unknown> | null,
): Record<AudiobookBlockType, Record<string, unknown>> {
  const d = resolveAudiobookData(legacy)
  const result = {
    audiobookHero: { ...d.hero, platforms: d.platforms },
    audiobookPreview: { ...d.preview, platforms: structuredClone(d.platforms) },
    audiobookThink: { ...d.think },
    audiobookAsk: { ...d.ask },
    audiobookNote: { ...d.note },
    audiobookJoin: { ...d.join },
    audiobookCta: { ...d.cta, platforms: structuredClone(d.platforms) },
  } as unknown as Record<AudiobookBlockType, Record<string, unknown>>

  // Text sizes apply to every section; per-text styles were keyed "hero.eyebrow" etc. and are
  // now keyed inside each section ("eyebrow").
  if (legacy?.textSizes) {
    for (const type of AUDIOBOOK_BLOCK_TYPES) result[type].textSizes = structuredClone(legacy.textSizes)
  }
  if (isRecord(legacy?.textStyles)) {
    for (const [path, style] of Object.entries(legacy.textStyles)) {
      const [prefix, ...rest] = path.split('.')
      const type = LEGACY_PREFIX[prefix]
      if (!type || !rest.length) continue
      const bag = (result[type].textStyles as Record<string, unknown> | undefined) || {}
      bag[rest.join('.')] = style
      result[type].textStyles = bag
    }
  }
  return result
}

export function resolveAudiobookData(cmsData?: Record<string, unknown> | null): AudiobookData {
  const merged = mergeDeep(buildDefaultAudiobookData(), cmsData || undefined)
  // Pages saved before the badge was renamed still carry the old default text.
  if (merged.hero.eyebrow === 'The Audiobook' || merged.hero.eyebrow === 'Global Best Seller') {
    merged.hero.eyebrow = buildDefaultAudiobookData().hero.eyebrow
  }
  const noteDefaults = buildDefaultAudiobookData().note
  if (
    !merged.note.photo ||
    merged.note.photo === '/assets/figma/vineet-nayar.webp' ||
    merged.note.photo === '/assets/vineet.jpg'
  ) {
    merged.note.photo = ''
  }
  if (!merged.note.videoUrl) merged.note.videoUrl = noteDefaults.videoUrl
  return merged
}
