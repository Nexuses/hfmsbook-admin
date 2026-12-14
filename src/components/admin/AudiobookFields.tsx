import { useState } from 'react'
import { MediaPicker } from '@/components/admin/MediaPicker'
import {
  resolveAudiobookSection,
  type AudiobookBlockType,
  type AudiobookNoteParagraph,
  type AudiobookPlatform,
  type PlatformIconKey,
} from '@/data/audiobook'

type FieldDef = {
  label: string
  path: string
  multiline?: boolean
  number?: boolean
  media?: 'image' | 'any'
}
type ListDef = { label: string; path: string; help?: string }

type SectionConfig = {
  fields: FieldDef[]
  lists?: ListDef[]
  platforms?: string
  toggles?: { label: string; path: string }[]
  nudges?: boolean
  paragraphs?: boolean
}

const ICON_OPTIONS: { value: PlatformIconKey; label: string }[] = [
  { value: 'spotify', label: 'Spotify logo' },
  { value: 'audible', label: 'Audible logo' },
  { value: 'abn', label: 'AudiobooksNow logo' },
  { value: 'kobo', label: 'Kobo logo' },
  { value: 'googleplay', label: 'Google Play Books logo' },
  { value: 'chirp', label: 'Chirp logo' },
  { value: 'generic', label: 'Generic link icon' },
]

const CONFIG: Record<AudiobookBlockType, SectionConfig> = {
  audiobookHero: {
    fields: [
      { label: 'Badge text', path: 'eyebrow' },
      { label: 'Title line 1', path: 'titleLine1' },
      { label: 'Title line 2 (handwritten on the yellow brush)', path: 'titleLine2' },
      { label: 'Tagline', path: 'tagline', multiline: true },
      { label: 'Author', path: 'author' },
      { label: 'Narrator line', path: 'narrator' },
      { label: '"Listen on" label', path: 'listenLabel' },
      { label: 'Book cover image', path: 'coverImage', media: 'image' },
      { label: 'Cover alt text', path: 'coverAlt' },
    ],
    toggles: [{ label: 'Show the free preview player under the cover', path: 'showPlayer' }],
    platforms: 'Listen buttons',
  },
  audiobookPreview: {
    fields: [
      { label: 'Small label', path: 'eyebrow' },
      { label: 'Heading (before highlight)', path: 'headingBefore' },
      { label: 'Heading (highlighted)', path: 'headingHighlight' },
      { label: 'Audio file (.mp3). Leave empty for a simulated preview', path: 'audioUrl', media: 'any' },
      { label: 'Preview length in seconds (used when there is no audio file)', path: 'seconds', number: true },
      { label: 'Card label', path: 'cardLabel' },
      { label: 'Card title', path: 'cardTitle' },
      { label: 'Card subtitle (author)', path: 'cardSubtitle' },
      { label: 'Round cover image on the player', path: 'coverImage', media: 'image' },
      { label: 'Floating bar label', path: 'barLabel' },
      { label: 'Floating bar title', path: 'barTitle' },
    ],
    platforms: 'Buttons shown at the end of the preview and in the floating bar',
  },
  audiobookThink: {
    fields: [
      { label: 'Small label', path: 'eyebrow' },
      { label: 'Heading (before highlight)', path: 'headingBefore' },
      { label: 'Heading (highlighted)', path: 'headingHighlight' },
      { label: 'Dilemma label', path: 'dilemmaLabel' },
      { label: 'Dilemma question', path: 'dilemmaQuestion', multiline: true },
      { label: 'Option A', path: 'optionA' },
      { label: 'Option B', path: 'optionB' },
      { label: 'Answer label', path: 'answerLabel' },
      { label: 'Answer text', path: 'answerText', multiline: true },
      { label: 'Answer small note', path: 'answerNote' },
      { label: 'Footer text', path: 'dilemmaFoot' },
      { label: 'Footer link text', path: 'dilemmaFootLinkLabel' },
    ],
  },
  audiobookAsk: {
    fields: [
      { label: 'Small label', path: 'eyebrow' },
      { label: 'Heading (before highlight)', path: 'headingBefore' },
      { label: 'Heading (highlighted)', path: 'headingHighlight' },
      { label: 'Intro text', path: 'lead', multiline: true },
      { label: 'Magazine cover small text', path: 'magazineKicker' },
      { label: 'Magazine cover title', path: 'magazineTitle' },
      { label: 'Magazine cover tagline', path: 'magazineTagline' },
      { label: '"Need a nudge?" label', path: 'nudgeLabel' },
      { label: 'Submit button text', path: 'submitLabel' },
      { label: 'Thank-you label', path: 'thanksEyebrow' },
      { label: 'Thank-you text', path: 'thanksText', multiline: true },
      { label: 'Thank-you note', path: 'thanksNote', multiline: true },
      { label: '"Ask another" button text', path: 'anotherLabel' },
    ],
    lists: [{ label: 'Steps', path: 'steps', help: 'One step per line.' }],
    nudges: true,
  },
  audiobookNote: {
    fields: [
      { label: 'Small label', path: 'eyebrow' },
      { label: 'Heading (before highlight)', path: 'headingBefore' },
      { label: 'Heading (highlighted)', path: 'headingHighlight' },
      { label: 'Portrait photo', path: 'photo', media: 'image' },
      { label: 'Name', path: 'photoName' },
      { label: 'Caption under the name', path: 'photoCaption', multiline: true },
    ],
    paragraphs: true,
  },
  audiobookJoin: {
    fields: [
      { label: 'Small label', path: 'eyebrow' },
      { label: 'Heading (before highlight)', path: 'headingBefore' },
      { label: 'Heading (highlighted)', path: 'headingHighlight' },
      { label: 'Intro text', path: 'lead', multiline: true },
      { label: '"What would you like" label', path: 'wantsLabel' },
      { label: 'Submit button text', path: 'submitLabel' },
    ],
    lists: [
      { label: 'Perks', path: 'perks', help: 'One perk per line.' },
      { label: 'Interest tick-boxes', path: 'wants', help: 'One option per line.' },
    ],
  },
  audiobookCta: {
    fields: [
      { label: 'Heading', path: 'headingMain' },
      { label: 'Heading (handwritten on the yellow brush)', path: 'headingAccent' },
    ],
    platforms: 'Buttons',
  },
}

function getPath(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((node, key) => {
    if (node && typeof node === 'object') return (node as Record<string, unknown>)[key]
    return undefined
  }, source)
}

type AudiobookFieldsProps = {
  type: AudiobookBlockType
  data: Record<string, unknown>
  onChange: (data: Record<string, unknown>) => void
}

/** Admin fields for one section of the Audiobook page. Every text, button and list is editable. */
export function AudiobookFields({ type, data, onChange }: AudiobookFieldsProps) {
  const [picker, setPicker] = useState<{ path: string; kind: 'image' | 'any' } | null>(null)
  const config = CONFIG[type]
  // Show every field with its current value (saved content, or the default copy).
  const resolved = resolveAudiobookSection(type, data) as unknown as Record<string, unknown>

  function commit(next: Record<string, unknown>) {
    // Keep admin-only extras that are not part of the section's own content.
    const extras: Record<string, unknown> = {}
    for (const key of ['textStyles', 'textSizes', 'extraButtons', 'sectionStyle', 'elementStyles']) {
      if (data[key] !== undefined) extras[key] = data[key]
    }
    onChange({ ...next, ...extras })
  }

  function set(path: string, value: unknown) {
    commit({ ...resolved, [path]: value })
  }

  const platforms = (resolved.platforms as AudiobookPlatform[] | undefined) || []
  const nudges = (resolved.nudges as { label: string; text: string }[] | undefined) || []
  const paragraphs = (resolved.paragraphs as AudiobookNoteParagraph[] | undefined) || []

  return (
    <div className="cms-audiobook-fields">
      <div className="cms-fields">
        {config.fields.map((field) => {
          const raw = getPath(resolved, field.path)
          const value = raw === undefined || raw === null ? '' : String(raw)
          return (
            <label key={field.path} className="cms-field">
              <span>{field.label}</span>
              {field.multiline ? (
                <textarea rows={3} value={value} onChange={(e) => set(field.path, e.target.value)} />
              ) : field.media ? (
                <div className="cms-inline-actions">
                  <input value={value} onChange={(e) => set(field.path, e.target.value)} />
                  <button
                    type="button"
                    className="cms-ghost-btn"
                    onClick={() => setPicker({ path: field.path, kind: field.media as 'image' | 'any' })}
                  >
                    Pick
                  </button>
                </div>
              ) : (
                <input
                  type={field.number ? 'number' : 'text'}
                  value={value}
                  onChange={(e) => set(field.path, field.number ? Number(e.target.value) || 0 : e.target.value)}
                />
              )}
            </label>
          )
        })}
      </div>

      {(config.toggles || []).map((toggle) => (
        <label key={toggle.path} className="cms-toggle">
          <input
            type="checkbox"
            checked={getPath(resolved, toggle.path) !== false}
            onChange={(e) => set(toggle.path, e.target.checked)}
          />
          {toggle.label}
        </label>
      ))}

      {(config.lists || []).map((list) => {
        const items = (getPath(resolved, list.path) as string[]) || []
        return (
          <label key={list.path} className="cms-field">
            <span>{list.label}</span>
            <textarea
              rows={Math.min(10, Math.max(3, items.length + 1))}
              value={items.join('\n')}
              onChange={(e) => set(list.path, e.target.value.split('\n').filter((line) => line.trim().length > 0))}
            />
            {list.help ? <small className="cms-help">{list.help}</small> : null}
          </label>
        )
      })}

      {config.platforms ? (
        <div className="cms-field">
          <span>{config.platforms} (add, edit or remove)</span>
          {platforms.map((platform, index) => (
            <div key={index} className="cms-subgrid cms-button-row">
              <label className="cms-field">
                <span>Name</span>
                <input
                  value={platform.name}
                  onChange={(e) =>
                    set('platforms', platforms.map((p, i) => (i === index ? { ...p, name: e.target.value } : p)))
                  }
                />
              </label>
              <label className="cms-field">
                <span>Logo</span>
                <select
                  value={platform.icon}
                  onChange={(e) =>
                    set(
                      'platforms',
                      platforms.map((p, i) => (i === index ? { ...p, icon: e.target.value as PlatformIconKey } : p)),
                    )
                  }
                >
                  {ICON_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="cms-field">
                <span>Link</span>
                <input
                  value={platform.url}
                  onChange={(e) =>
                    set('platforms', platforms.map((p, i) => (i === index ? { ...p, url: e.target.value } : p)))
                  }
                />
              </label>
              <div className="cms-inline-actions">
                <button
                  type="button"
                  className="cms-danger-btn"
                  onClick={() => set('platforms', platforms.filter((_, i) => i !== index))}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            className="cms-ghost-btn"
            onClick={() => set('platforms', [...platforms, { name: 'New button', icon: 'generic', url: 'https://' }])}
          >
            Add button
          </button>
        </div>
      ) : null}

      {config.nudges ? (
        <div className="cms-field">
          <span>Question suggestion buttons (add, edit or remove)</span>
          {nudges.map((nudge, index) => (
            <div key={index} className="cms-subgrid cms-button-row">
              <label className="cms-field">
                <span>Button text</span>
                <input
                  value={nudge.label}
                  onChange={(e) =>
                    set('nudges', nudges.map((n, i) => (i === index ? { ...n, label: e.target.value } : n)))
                  }
                />
              </label>
              <label className="cms-field">
                <span>Question it fills in</span>
                <input
                  value={nudge.text}
                  onChange={(e) =>
                    set('nudges', nudges.map((n, i) => (i === index ? { ...n, text: e.target.value } : n)))
                  }
                />
              </label>
              <div className="cms-inline-actions">
                <button
                  type="button"
                  className="cms-danger-btn"
                  onClick={() => set('nudges', nudges.filter((_, i) => i !== index))}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            className="cms-ghost-btn"
            onClick={() => set('nudges', [...nudges, { label: 'New suggestion', text: '' }])}
          >
            Add suggestion
          </button>
        </div>
      ) : null}

      {config.paragraphs ? (
        <div className="cms-field">
          <span>Paragraphs (add, edit, remove)</span>
          {paragraphs.map((paragraph, index) => (
            <div key={index} className="cms-subgrid cms-button-row">
              <label className="cms-field">
                <span>Paragraph {index + 1}</span>
                <textarea
                  rows={4}
                  value={paragraph.text}
                  onChange={(e) =>
                    set('paragraphs', paragraphs.map((p, i) => (i === index ? { ...p, text: e.target.value } : p)))
                  }
                />
              </label>
              <label className="cms-field">
                <span>Highlighted phrase (must appear in the paragraph)</span>
                <input
                  value={paragraph.highlight || ''}
                  onChange={(e) =>
                    set(
                      'paragraphs',
                      paragraphs.map((p, i) => (i === index ? { ...p, highlight: e.target.value } : p)),
                    )
                  }
                />
              </label>
              <label className="cms-toggle">
                <input
                  type="checkbox"
                  checked={Boolean(paragraph.big)}
                  onChange={(e) =>
                    set('paragraphs', paragraphs.map((p, i) => (i === index ? { ...p, big: e.target.checked } : p)))
                  }
                />
                Large text
              </label>
              <div className="cms-inline-actions">
                <button
                  type="button"
                  className="cms-danger-btn"
                  onClick={() => set('paragraphs', paragraphs.filter((_, i) => i !== index))}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            className="cms-ghost-btn"
            onClick={() => set('paragraphs', [...paragraphs, { text: '' }])}
          >
            Add paragraph
          </button>
        </div>
      ) : null}

      <MediaPicker
        open={Boolean(picker)}
        kind={picker?.kind || 'any'}
        onClose={() => setPicker(null)}
        onSelect={(media) => {
          if (picker) set(picker.path, media.url)
          setPicker(null)
        }}
      />
    </div>
  )
}
