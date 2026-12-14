import type { PlatformIconKey } from '@/data/audiobook'

// The platforms' own logos, kept in public/assets/audiobook/logos (Google Play: public/playstore.png).
const LOGOS: Record<Exclude<PlatformIconKey, 'generic'>, string> = {
  spotify: '/assets/audiobook/logos/spotify.svg',
  audible: '/assets/audiobook/logos/audible.svg',
  abn: '/assets/audiobook/logos/audiobooksnow.png',
  kobo: '/assets/audiobook/logos/kobo.png',
  googleplay: '/playstore.png',
  chirp: '/assets/audiobook/logos/chirp.svg',
}

export function PlatformIcon({ name }: { name: PlatformIconKey }) {
  if (name === 'generic' || !LOGOS[name]) {
    // Any other store or app: a simple "open link" mark.
    return (
      <svg className="ab-logo" viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
      </svg>
    )
  }
  return <img className="ab-logo" src={LOGOS[name]} alt="" width={22} height={22} />
}

export function PlayPauseIcon({ playing }: { playing: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {playing ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" /> : <path d="M8 5v14l11-7z" />}
    </svg>
  )
}
