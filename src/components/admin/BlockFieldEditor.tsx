import { useState, type ReactNode } from 'react'
import { AudiobookFields } from '@/components/admin/AudiobookFields'
import { ButtonsEditor } from '@/components/admin/ButtonsEditor'
import { buildDefaultHeroButtons } from '@/lib/cms/heroButtons'
import { HERO_DEFAULTS } from '@/lib/cms/heroDefaults'
import { ArrayReorder } from '@/components/admin/ArrayReorder'
import { MediaPicker } from '@/components/admin/MediaPicker'
import { RichTextEditor } from '@/components/admin/RichTextEditor'
import { buildDefaultLitFestsData } from '@/data/litFests'
import { FEATURES } from '@/data/site'
import { buildDefaultBookAnimationData } from '@/lib/cms/bookDefaults'
import {
  buildDefaultAuthorHeroData,
  buildDefaultCityEventsData,
  buildDefaultManifestoData,
  buildDefaultMosaicData,
  buildDefaultPromiseData,
  buildDefaultWallData,
} from '@/lib/cms/sectionDefaults'
import type { CmsBlock, CmsMediaKind } from '@/lib/cms/types'

type BlockFieldEditorProps = {
  block: CmsBlock
  onChange: (data: Record<string, unknown>) => void
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function text(value: unknown) {
  return typeof value === 'string' ? value : ''
}

function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="cms-field">
      <span>{label}</span>
      {children}
    </label>
  )
}

function MediaUrlField({
  label,
  value,
  kind,
  onChange,
}: {
  label: string
  value: string
  kind?: CmsMediaKind | 'any'
  onChange: (url: string) => void
}) {
  const [pickerOpen, setPickerOpen] = useState(false)

  return (
    <div className="cms-media-url-field">
      <Field label={label}>
        <div className="cms-inline-actions">
          <input value={value} onChange={(event) => onChange(event.target.value)} />
          <button type="button" className="cms-ghost-btn" onClick={() => setPickerOpen(true)}>
            Pick
          </button>
        </div>
      </Field>
      <MediaPicker
        open={pickerOpen}
        kind={kind}
        onClose={() => setPickerOpen(false)}
        onSelect={(media) => onChange(media.url)}
      />
    </div>
  )
}

const HEADING_FIELD_LABELS: Record<string, string> = {
  eyebrow: 'Eyebrow',
  titleLead: 'Title lead',
  titleHighlight: 'Title highlight',
  subtitle: 'Subtitle',
  lede: 'Lede',
}

function HeadingEditor({
  heading,
  onChange,
  fields,
}: {
  heading: Record<string, unknown>
  onChange: (heading: Record<string, unknown>) => void
  fields: Array<'eyebrow' | 'titleLead' | 'titleHighlight' | 'subtitle' | 'lede'>
}) {
  return (
    <div className="cms-subgrid">
      {fields.map((key) => (
        <Field key={key} label={HEADING_FIELD_LABELS[key] || key}>
          <div className="cms-inline-actions">
            <input
              value={text(heading[key])}
              placeholder="Leave empty to hide"
              onChange={(event) => onChange({ ...heading, [key]: event.target.value })}
            />
            <button
              type="button"
              className="cms-ghost-btn"
              disabled={!text(heading[key])}
              onClick={() => onChange({ ...heading, [key]: '' })}
            >
              Clear
            </button>
          </div>
        </Field>
      ))}
    </div>
  )
}

export function BlockFieldEditor({ block, onChange }: BlockFieldEditorProps) {
  const data = block.data || {}

  function patch(partial: Record<string, unknown>) {
    onChange({ ...data, ...partial })
  }

  switch (block.blockType) {
    case 'hero':
      return (
        <div className="cms-fields">
          <Field label="Heading line (above the logo mark)">
            <input
              value={text(data.headingLead)}
              placeholder={HERO_DEFAULTS.headingLead}
              onChange={(event) => patch({ headingLead: event.target.value })}
            />
          </Field>
          <MediaUrlField
            label="Heading image (the handwritten logo mark)"
            kind="image"
            value={text(data.markImage)}
            onChange={(url) => patch({ markImage: url })}
          />
          <Field label="Heading image alt text">
            <input
              value={text(data.markAlt)}
              placeholder={HERO_DEFAULTS.markAlt}
              onChange={(event) => patch({ markAlt: event.target.value })}
            />
          </Field>
          <Field label="Quote">
            <textarea
              rows={4}
              value={text(data.quote)}
              placeholder={HERO_DEFAULTS.quote}
              onChange={(event) => patch({ quote: event.target.value })}
            />
          </Field>
          <Field label="Main button text (used until you edit the buttons below)">
            <input
              value={text(data.ctaLabel)}
              placeholder="Meet Vineet Nayar"
              onChange={(event) => patch({ ctaLabel: event.target.value })}
            />
          </Field>
          <div className="cms-field">
            <span>Hero buttons (add, edit or remove)</span>
            <ButtonsEditor
              buttons={Array.isArray(data.buttons) ? data.buttons : buildDefaultHeroButtons(text(data.ctaLabel))}
              onChange={(buttons) => patch({ buttons })}
              onReset={() => {
                const next = { ...data }
                delete next.buttons
                onChange(next)
              }}
            />
          </div>
          <Field label="Show video">
            <input
              type="checkbox"
              checked={data.showVideo === undefined ? true : Boolean(data.showVideo)}
              onChange={(event) => patch({ showVideo: event.target.checked })}
            />
          </Field>
          <Field label="YouTube ID or link">
            <input
              value={text(data.youtubeId)}
              placeholder={HERO_DEFAULTS.youtubeId}
              onChange={(event) => patch({ youtubeId: event.target.value })}
            />
          </Field>
          <Field label="Video label (bottom-left of the video)">
            <input
              value={text(data.videoLabel)}
              placeholder={HERO_DEFAULTS.videoLabel}
              onChange={(event) => patch({ videoLabel: event.target.value })}
            />
          </Field>
          <Field label="Video title (shown in the player)">
            <input
              value={text(data.videoTitle)}
              placeholder={HERO_DEFAULTS.videoTitle}
              onChange={(event) => patch({ videoTitle: event.target.value })}
            />
          </Field>
        </div>
      )

    case 'cities': {
      const heading = asRecord(data.heading)
      const cities = asArray(data.cities).map((item, index) => {
        const city = asRecord(item)
        return {
          id: text(city.id) || `city_${index}`,
          city: text(city.city),
          isoDate: text(city.isoDate),
          startIso: text(city.startIso),
          dateDisplay: text(city.dateDisplay),
          venue: text(city.venue),
          theme: text(city.theme),
          cardImage: text(city.cardImage),
          registerUrl: text(city.registerUrl),
          comingSoon: Boolean(city.comingSoon),
          completed:
            city.completed && typeof city.completed === 'object'
              ? (city.completed as { headline?: string; note?: string })
              : undefined,
        }
      })

      return (
        <div className="cms-fields">
          <h3>Heading</h3>
          <HeadingEditor
            heading={heading}
            fields={['titleLead', 'titleHighlight', 'subtitle']}
            onChange={(next) => patch({ heading: next })}
          />
          <h3>City cards (drag to reorder)</h3>
          <ArrayReorder
            items={cities}
            getKey={(item) => item.id}
            onChange={(next) => patch({ cities: next })}
            addLabel="Add city"
            onAdd={() =>
              patch({
                cities: [
                  ...cities,
                  {
                    id: `city_${Date.now()}`,
                    city: 'New city',
                    dateDisplay: '',
                    venue: '',
                    theme: '',
                    cardImage: '',
                    registerUrl: '',
                    comingSoon: true,
                  },
                ],
              })
            }
            renderItem={(item, _index, { update, remove }) => (
              <div className="cms-subgrid">
                <Field label="City">
                  <input value={item.city} onChange={(e) => update({ ...item, city: e.target.value })} />
                </Field>
                <Field label="Date display">
                  <input
                    value={item.dateDisplay}
                    onChange={(e) => update({ ...item, dateDisplay: e.target.value })}
                  />
                </Field>
                <Field label="Venue">
                  <input value={item.venue} onChange={(e) => update({ ...item, venue: e.target.value })} />
                </Field>
                <Field label="Theme">
                  <input value={item.theme} onChange={(e) => update({ ...item, theme: e.target.value })} />
                </Field>
                <MediaUrlField
                  label="Card image"
                  value={item.cardImage}
                  kind="image"
                  onChange={(url) => update({ ...item, cardImage: url })}
                />
                <Field label="Register URL">
                  <input
                    value={item.registerUrl}
                    onChange={(e) => update({ ...item, registerUrl: e.target.value })}
                  />
                </Field>
                <Field label="Coming soon">
                  <input
                    type="checkbox"
                    checked={item.comingSoon}
                    onChange={(e) => update({ ...item, comingSoon: e.target.checked })}
                  />
                </Field>
                <Field label="Recap line">
                  <input
                    value={item.completed?.headline || ''}
                    placeholder="Relive the Moment"
                    onChange={(e) => {
                      const headline = e.target.value
                      update({
                        ...item,
                        completed: headline
                          ? {
                              headline,
                              note: item.completed?.note || 'Registration for this city has been closed.',
                            }
                          : undefined,
                      })
                    }}
                  />
                </Field>
                <button
                  type="button"
                  className="cms-danger-btn"
                  onMouseDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    remove()
                  }}
                >
                  Remove city
                </button>
              </div>
            )}
          />
        </div>
      )
    }

    case 'testimonials': {
      const heading = asRecord(data.heading)
      const rows = asArray(data.rows).map((row, rowIndex) => {
        const record = asRecord(row)
        const items = asArray(record.items).map((entry, itemIndex) => {
          const item = asRecord(entry)
          return {
            id: text(item.id) || `t_${rowIndex}_${itemIndex}`,
            quote: text(item.quote),
            name: text(item.name),
            role: text(item.role),
            initials: text(item.initials),
          }
        })
        return {
          id: text(record.id) || `row_${rowIndex}`,
          speed: text(record.speed) || '360s',
          direction: text(record.direction) === 'right' ? 'right' : 'left',
          items,
        }
      })

      return (
        <div className="cms-fields">
          <HeadingEditor
            heading={heading}
            fields={['titleLead', 'titleHighlight', 'lede']}
            onChange={(next) => patch({ heading: next })}
          />
          <h3>Testimonial rows (drag to reorder)</h3>
          <ArrayReorder
            items={rows}
            getKey={(row) => row.id}
            onChange={(next) => patch({ rows: next })}
            addLabel="Add row"
            onAdd={() =>
              patch({
                rows: [
                  ...rows,
                  {
                    id: `row_${Date.now()}`,
                    speed: '360s',
                    direction: 'left',
                    items: [],
                  },
                ],
              })
            }
            renderItem={(row, _index, { update, remove }) => (
              <div className="cms-fields">
                <div className="cms-subgrid">
                  <Field label="Speed">
                    <input value={row.speed} onChange={(e) => update({ ...row, speed: e.target.value })} />
                  </Field>
                  <Field label="Direction">
                    <select
                      value={row.direction}
                      onChange={(e) =>
                        update({ ...row, direction: e.target.value === 'right' ? 'right' : 'left' })
                      }
                    >
                      <option value="left">Left</option>
                      <option value="right">Right</option>
                    </select>
                  </Field>
                </div>
                <h4>Quotes in this row</h4>
                <ArrayReorder
                  items={row.items}
                  getKey={(item) => item.id}
                  onChange={(items) => update({ ...row, items })}
                  addLabel="Add quote"
                  onAdd={() =>
                    update({
                      ...row,
                      items: [
                        ...row.items,
                        {
                          id: `t_${Date.now()}`,
                          quote: '',
                          name: '',
                          role: '',
                          initials: '',
                        },
                      ],
                    })
                  }
                  renderItem={(item, _i, helpers) => (
                    <div className="cms-subgrid">
                      <Field label="Quote">
                        <textarea
                          rows={3}
                          value={item.quote}
                          onChange={(e) => helpers.update({ ...item, quote: e.target.value })}
                        />
                      </Field>
                      <Field label="Name">
                        <input
                          value={item.name}
                          onChange={(e) => helpers.update({ ...item, name: e.target.value })}
                        />
                      </Field>
                      <Field label="Role">
                        <input
                          value={item.role}
                          onChange={(e) => helpers.update({ ...item, role: e.target.value })}
                        />
                      </Field>
                      <Field label="Initials">
                        <input
                          value={item.initials}
                          onChange={(e) => helpers.update({ ...item, initials: e.target.value })}
                        />
                      </Field>
                      <button
                        type="button"
                        className="cms-danger-btn"
                        onMouseDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.preventDefault()
                          event.stopPropagation()
                          helpers.remove()
                        }}
                      >
                        Remove quote
                      </button>
                    </div>
                  )}
                />
                <button
                  type="button"
                  className="cms-danger-btn"
                  onMouseDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    remove()
                  }}
                >
                  Remove row
                </button>
              </div>
            )}
          />
        </div>
      )
    }

    case 'faq': {
      const heading = asRecord(data.heading)
      const items = asArray(data.items).map((entry, index) => {
        const item = asRecord(entry)
        return {
          id: text(item.id) || `faq_${index}`,
          question: text(item.question),
          answer: text(item.answer),
          open: Boolean(item.open),
        }
      })

      return (
        <div className="cms-fields">
          <HeadingEditor
            heading={heading}
            fields={['eyebrow', 'titleLead', 'titleHighlight', 'lede']}
            onChange={(next) => patch({ heading: next })}
          />
          <h3>FAQ items (drag to reorder)</h3>
          <ArrayReorder
            items={items}
            getKey={(item) => item.id}
            onChange={(next) =>
              patch({
                items: next.map(({ question, answer, open }) => ({ question, answer, open })),
              })
            }
            addLabel="Add FAQ"
            onAdd={() =>
              patch({
                items: [...items.map(({ question, answer, open }) => ({ question, answer, open })), { question: '', answer: '', open: false }],
              })
            }
            renderItem={(item, _index, { update, remove }) => (
              <div className="cms-subgrid">
                <Field label="Question">
                  <input
                    value={item.question}
                    onChange={(e) => update({ ...item, question: e.target.value })}
                  />
                </Field>
                <Field label="Answer">
                  <textarea
                    rows={4}
                    value={item.answer}
                    onChange={(e) => update({ ...item, answer: e.target.value })}
                  />
                </Field>
                <Field label="Open by default">
                  <input
                    type="checkbox"
                    checked={item.open}
                    onChange={(e) => update({ ...item, open: e.target.checked })}
                  />
                </Field>
                <button
                  type="button"
                  className="cms-danger-btn"
                  onMouseDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    remove()
                  }}
                >
                  Remove FAQ
                </button>
              </div>
            )}
          />
        </div>
      )
    }

    case 'cards': {
      const items = asArray(data.items).map((entry, index) => {
        const item = asRecord(entry)
        return {
          id: text(item.id) || `card_${index}`,
          title: text(item.title),
          body: text(item.body),
          image: text(item.image),
          href: text(item.href),
          borderRadius:
            typeof item.borderRadius === 'number'
              ? String(item.borderRadius)
              : text(item.borderRadius),
        }
      })
      const sectionRadius =
        typeof data.borderRadius === 'number'
          ? String(data.borderRadius)
          : text(data.borderRadius) || '16'

      return (
        <div className="cms-fields">
          <Field label="Section title">
            <input value={text(data.title)} onChange={(e) => patch({ title: e.target.value })} />
          </Field>
          <Field label="Border radius (px)">
            <input
              type="number"
              min={0}
              step={1}
              value={sectionRadius}
              onChange={(e) =>
                patch({
                  borderRadius: e.target.value === '' ? 16 : Number(e.target.value),
                })
              }
            />
          </Field>
          <p className="cms-help">Section radius applies to all cards unless a card sets its own override.</p>
          <h3>Cards (drag to reorder)</h3>
          <ArrayReorder
            items={items}
            getKey={(item) => item.id}
            onChange={(next) => patch({ items: next })}
            addLabel="Add card"
            onAdd={() =>
              patch({
                items: [
                  ...items,
                  {
                    id: `card_${Date.now()}`,
                    title: 'New card',
                    body: '',
                    image: '',
                    href: '',
                    borderRadius: '',
                  },
                ],
              })
            }
            renderItem={(item, _index, { update, remove }) => (
              <div className="cms-subgrid">
                <Field label="Title">
                  <input value={item.title} onChange={(e) => update({ ...item, title: e.target.value })} />
                </Field>
                <Field label="Body">
                  <textarea
                    rows={3}
                    value={item.body}
                    onChange={(e) => update({ ...item, body: e.target.value })}
                  />
                </Field>
                <MediaUrlField
                  label="Image"
                  value={item.image}
                  kind="image"
                  onChange={(url) => update({ ...item, image: url })}
                />
                <Field label="Link URL (optional)">
                  <input
                    value={item.href}
                    placeholder="https://… or /path"
                    onChange={(e) => update({ ...item, href: e.target.value })}
                  />
                </Field>
                <Field label="Border radius override (px)">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={item.borderRadius}
                    placeholder="Use section default"
                    onChange={(e) => update({ ...item, borderRadius: e.target.value })}
                  />
                </Field>
                <button
                  type="button"
                  className="cms-danger-btn"
                  onMouseDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    remove()
                  }}
                >
                  Remove card
                </button>
              </div>
            )}
          />
        </div>
      )
    }

    case 'richText':
      return (
        <div className="cms-fields">
          <Field label="Eyebrow">
            <input value={text(data.eyebrow)} onChange={(e) => patch({ eyebrow: e.target.value })} />
          </Field>
          <Field label="Title">
            <input value={text(data.title)} onChange={(e) => patch({ title: e.target.value })} />
          </Field>
          <RichTextEditor value={text(data.body)} onChange={(html) => patch({ body: html })} />
        </div>
      )

    case 'media':
      return (
        <div className="cms-fields">
          <MediaUrlField
            label="Image URL"
            value={text(data.url)}
            kind="image"
            onChange={(url) => patch({ url })}
          />
          <Field label="Alt text">
            <input value={text(data.alt)} onChange={(e) => patch({ alt: e.target.value })} />
          </Field>
          <Field label="Caption">
            <input value={text(data.caption)} onChange={(e) => patch({ caption: e.target.value })} />
          </Field>
        </div>
      )

    case 'video':
      return (
        <div className="cms-fields">
          <MediaUrlField
            label="Video URL"
            value={text(data.url)}
            kind="video"
            onChange={(url) => patch({ url })}
          />
          <MediaUrlField
            label="Poster image"
            value={text(data.poster)}
            kind="image"
            onChange={(poster) => patch({ poster })}
          />
          <Field label="Title">
            <input value={text(data.title)} onChange={(e) => patch({ title: e.target.value })} />
          </Field>
        </div>
      )

    case 'bookAnimation': {
      const defaults = buildDefaultBookAnimationData()
      const panelsSource = Array.isArray(data.panels) ? asArray(data.panels) : defaults.panels
      const blocksSource = Array.isArray(data.blocks) ? asArray(data.blocks) : defaults.blocks
      const panels = panelsSource.map((entry, index) => {
        const panel = asRecord(entry)
        return {
          id: text(panel.id) || `panel_${index + 1}`,
          number: text(panel.number) || String(index + 1).padStart(2, '0'),
          section: text(panel.section),
          title: text(panel.title),
          subtitle: text(panel.subtitle),
          quote: text(panel.quote),
          body: text(panel.body),
          leftImage: text(panel.leftImage),
          rightImage: text(panel.rightImage),
        }
      })
      const blocks = blocksSource.map((entry, index) => {
        const blockItem = asRecord(entry)
        return {
          id: text(blockItem.id) || `block_${index + 1}`,
          title: text(blockItem.title),
          body: text(blockItem.body),
          iconPath: text(blockItem.iconPath) || defaults.blocks[index]?.iconPath || '',
        }
      })

      return (
        <div className="cms-fields">
          <p className="cms-help">
            Edit left-side panel copy and the book page images. Each panel becomes one scroll step / book spread.
          </p>
          <div className="cms-inline-actions">
            <button
              type="button"
              className="cms-ghost-btn"
              onClick={() => onChange(structuredClone(defaults))}
            >
              Load site defaults
            </button>
          </div>
          <Field label="Hero caption">
            <input
              value={text(data.heroCap)}
              onChange={(e) => patch({ heroCap: e.target.value, panels, blocks })}
            />
          </Field>
          {FEATURES.bookWhatItIs ? (
            <Field label="CTA label">
              <input
                value={text(data.ctaLabel)}
                placeholder={defaults.ctaLabel}
                onChange={(e) => patch({ ctaLabel: e.target.value, panels, blocks })}
              />
            </Field>
          ) : null}
          <Field label="Tap hint">
            <input
              value={text(data.tapHint)}
              placeholder={defaults.tapHint}
              onChange={(e) => patch({ tapHint: e.target.value, panels, blocks })}
            />
          </Field>
          <MediaUrlField
            label="Book cover image"
            value={text(data.coverImage)}
            kind="image"
            onChange={(url) => patch({ coverImage: url, panels, blocks })}
          />

          <h3>Left panels (drag to reorder)</h3>
          <ArrayReorder
            items={panels}
            getKey={(item) => item.id}
            onChange={(next) => patch({ panels: next, blocks })}
            addLabel="Add panel"
            onAdd={() =>
              patch({
                panels: [
                  ...panels,
                  {
                    id: `panel_${Date.now()}`,
                    number: String(panels.length + 1).padStart(2, '0'),
                    section: 'NEW SECTION',
                    title: 'New title',
                    subtitle: '',
                    quote: '',
                    body: '',
                    leftImage: '',
                    rightImage: '',
                  },
                ],
                blocks,
              })
            }
            renderItem={(item, index, { update, remove }) => (
              <div className="cms-subgrid">
                <p className="cms-help">Panel {index + 1} · left copy + book spread images</p>
                <Field label="Number">
                  <input value={item.number} onChange={(e) => update({ ...item, number: e.target.value })} />
                </Field>
                <Field label="Section label">
                  <input value={item.section} onChange={(e) => update({ ...item, section: e.target.value })} />
                </Field>
                <Field label="Title">
                  <input value={item.title} onChange={(e) => update({ ...item, title: e.target.value })} />
                </Field>
                <Field label="Subtitle">
                  <input
                    value={item.subtitle}
                    onChange={(e) => update({ ...item, subtitle: e.target.value })}
                  />
                </Field>
                <Field label="Quote">
                  <input value={item.quote} onChange={(e) => update({ ...item, quote: e.target.value })} />
                </Field>
                <Field label="Body">
                  <textarea
                    rows={4}
                    value={item.body}
                    onChange={(e) => update({ ...item, body: e.target.value })}
                  />
                </Field>
                <MediaUrlField
                  label="Book left page image"
                  value={item.leftImage}
                  kind="image"
                  onChange={(url) => update({ ...item, leftImage: url })}
                />
                <MediaUrlField
                  label="Book right page image"
                  value={item.rightImage}
                  kind="image"
                  onChange={(url) => update({ ...item, rightImage: url })}
                />
                <button
                  type="button"
                  className="cms-danger-btn"
                  onMouseDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    remove()
                  }}
                >
                  Remove panel
                </button>
              </div>
            )}
          />

          {FEATURES.bookWhatItIs ? (
            <>
              <h3>“What it is” cards (drag to reorder)</h3>
              <ArrayReorder
                items={blocks}
                getKey={(item) => item.id}
                onChange={(next) => patch({ panels, blocks: next })}
                addLabel="Add card"
                onAdd={() =>
                  patch({
                    panels,
                    blocks: [
                      ...blocks,
                      {
                        id: `block_${Date.now()}`,
                        title: 'NEW CARD',
                        body: '',
                        iconPath: defaults.blocks[0]?.iconPath || '',
                      },
                    ],
                  })
                }
                renderItem={(item, _index, { update, remove }) => (
                  <div className="cms-subgrid">
                    <Field label="Title">
                      <input value={item.title} onChange={(e) => update({ ...item, title: e.target.value })} />
                    </Field>
                    <Field label="Body">
                      <textarea
                        rows={3}
                        value={item.body}
                        onChange={(e) => update({ ...item, body: e.target.value })}
                      />
                    </Field>
                    <Field label="Icon path (SVG d)">
                      <input
                        value={item.iconPath}
                        onChange={(e) => update({ ...item, iconPath: e.target.value })}
                      />
                    </Field>
                    <button
                      type="button"
                      className="cms-danger-btn"
                      onMouseDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        remove()
                      }}
                    >
                      Remove card
                    </button>
                  </div>
                )}
              />
            </>
          ) : null}
        </div>
      )
    }

    case 'authorHero': {
      const defaults = buildDefaultAuthorHeroData()
      const bodySource = Array.isArray(data.body) ? asArray(data.body) : defaults.body
      const paragraphs = bodySource.map((entry, index) => ({
        id: `p_${index}`,
        text: typeof entry === 'string' ? entry : text(asRecord(entry).text),
      }))

      return (
        <div className="cms-fields">
          <div className="cms-inline-actions">
            <button type="button" className="cms-ghost-btn" onClick={() => onChange(structuredClone(defaults))}>
              Load site defaults
            </button>
          </div>
          <Field label="Title lead">
            <input
              value={text(data.titleLead)}
              onChange={(e) => patch({ titleLead: e.target.value })}
            />
          </Field>
          <Field label="Title highlight">
            <input
              value={text(data.titleHighlight)}
              placeholder={defaults.titleHighlight}
              onChange={(e) => patch({ titleHighlight: e.target.value })}
            />
          </Field>
          <h3>Body paragraphs</h3>
          <ArrayReorder
            items={paragraphs}
            getKey={(item) => item.id}
            onChange={(next) => patch({ body: next.map((item) => item.text) })}
            addLabel="Add paragraph"
            onAdd={() => patch({ body: [...paragraphs.map((item) => item.text), ''] })}
            renderItem={(item, _index, { update, remove }) => (
              <div className="cms-subgrid">
                <Field label="Paragraph">
                  <textarea
                    rows={3}
                    value={item.text}
                    onChange={(e) => update({ ...item, text: e.target.value })}
                  />
                </Field>
                <button
                  type="button"
                  className="cms-danger-btn"
                  onMouseDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    remove()
                  }}
                >
                  Remove paragraph
                </button>
              </div>
            )}
          />
          <Field label="Quote">
            <textarea
              rows={3}
              value={text(data.quote)}
              placeholder={defaults.quote}
              onChange={(e) => patch({ quote: e.target.value })}
            />
          </Field>
          <MediaUrlField
            label="Portrait image"
            value={text(data.portraitUrl)}
            kind="image"
            onChange={(url) => patch({ portraitUrl: url })}
          />
          <MediaUrlField
            label="Signature image"
            value={text(data.signatureUrl)}
            kind="image"
            onChange={(url) => patch({ signatureUrl: url })}
          />
        </div>
      )
    }

    case 'promise': {
      const defaults = buildDefaultPromiseData()
      return (
        <div className="cms-fields">
          <div className="cms-inline-actions">
            <button type="button" className="cms-ghost-btn" onClick={() => onChange(structuredClone(defaults))}>
              Load site defaults
            </button>
          </div>
          <Field label="Eyebrow">
            <input
              value={text(data.eyebrow)}
              onChange={(e) => patch({ eyebrow: e.target.value })}
            />
          </Field>
          <Field label="Title lead">
            <input
              value={text(data.titleLead)}
              placeholder={defaults.titleLead}
              onChange={(e) => patch({ titleLead: e.target.value })}
            />
          </Field>
          <Field label="Title highlight">
            <input
              value={text(data.titleHighlight)}
              placeholder={defaults.titleHighlight}
              onChange={(e) => patch({ titleHighlight: e.target.value })}
            />
          </Field>
          <Field label="Body">
            <textarea
              rows={4}
              value={text(data.body)}
              placeholder={defaults.body}
              onChange={(e) => patch({ body: e.target.value })}
            />
          </Field>
          <MediaUrlField
            label="Background video"
            value={text(data.videoUrl)}
            kind="video"
            onChange={(url) => patch({ videoUrl: url })}
          />
        </div>
      )
    }

    case 'mosaic': {
      const defaults = buildDefaultMosaicData()
      const heading = Object.keys(asRecord(data.heading)).length ? asRecord(data.heading) : defaults.heading
      const photosSource = Array.isArray(data.photos) ? asArray(data.photos) : defaults.photos
      const photos = photosSource.map((entry, index) => {
        const photo = asRecord(entry)
        return {
          id: text(photo.id) || `mosaic_${index + 1}`,
          src: text(photo.src),
          alt: text(photo.alt),
          youtubeId: text(photo.youtubeId),
        }
      })

      return (
        <div className="cms-fields">
          <div className="cms-inline-actions">
            <button type="button" className="cms-ghost-btn" onClick={() => onChange(structuredClone(defaults))}>
              Load site defaults
            </button>
          </div>
          <HeadingEditor
            heading={heading}
            fields={['titleLead', 'titleHighlight', 'lede']}
            onChange={(next) => patch({ heading: next, photos })}
          />
          <h3>Mosaic videos (drag to reorder)</h3>
          <ArrayReorder
            items={photos}
            getKey={(item) => item.id}
            onChange={(next) => patch({ photos: next })}
            addLabel="Add video tile"
            onAdd={() =>
              patch({
                photos: [
                  ...photos,
                  { id: `mosaic_${Date.now()}`, src: '', alt: '', youtubeId: '' },
                ],
              })
            }
            renderItem={(item, _index, { update, remove }) => (
              <div className="cms-subgrid">
                <MediaUrlField
                  label="Thumbnail"
                  value={item.src}
                  kind="image"
                  onChange={(url) => update({ ...item, src: url })}
                />
                <Field label="Alt / label">
                  <input value={item.alt} onChange={(e) => update({ ...item, alt: e.target.value })} />
                </Field>
                <Field label="YouTube ID">
                  <input
                    value={item.youtubeId}
                    onChange={(e) => update({ ...item, youtubeId: e.target.value })}
                  />
                </Field>
                <button
                  type="button"
                  className="cms-danger-btn"
                  onMouseDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    remove()
                  }}
                >
                  Remove tile
                </button>
              </div>
            )}
          />
        </div>
      )
    }

    case 'litFestsA':
    case 'litFestsB': {
      const defaults = buildDefaultLitFestsData()
      const heading = Object.keys(asRecord(data.heading)).length ? asRecord(data.heading) : defaults.heading
      const source = Array.isArray(data.festivals) ? asArray(data.festivals) : defaults.festivals
      const festivals = source.map((entry, index) => {
        const f = asRecord(entry)
        return {
          id: text(f.id) || `fest_${index + 1}`,
          city: text(f.city),
          name: text(f.name),
          runs: text(f.runs),
          month: text(f.month),
          day: text(f.day),
          weekday: text(f.weekday),
          fullDate: text(f.fullDate),
          year: text(f.year),
          time: text(f.time),
          venue: text(f.venue),
          image: text(f.image),
          imageAlt: text(f.imageAlt),
          comingSoon: Boolean(f.comingSoon),
        }
      })
      type Fest = (typeof festivals)[number]
      const setFests = (next: Fest[]) => patch({ festivals: next })

      return (
        <div className="cms-fields">
          <div className="cms-inline-actions">
            <button type="button" className="cms-ghost-btn" onClick={() => onChange(structuredClone(defaults))}>
              Load site defaults
            </button>
          </div>
          <HeadingEditor
            heading={heading}
            fields={['titleLead', 'titleHighlight', 'lede']}
            onChange={(next) => patch({ heading: next })}
          />
          <h3>Festivals (drag to reorder)</h3>
          <ArrayReorder
            items={festivals}
            getKey={(item) => item.id}
            onChange={setFests}
            addLabel="Add festival"
            onAdd={() =>
              setFests([
                ...festivals,
                {
                  id: `fest_${Date.now()}`,
                  city: 'New city',
                  name: 'New festival',
                  runs: '',
                  month: 'JAN',
                  day: '01',
                  weekday: '',
                  fullDate: '',
                  year: '',
                  time: '',
                  venue: '',
                  image: '',
                  imageAlt: '',
                  comingSoon: true,
                },
              ])
            }
            renderItem={(item, _index, { update, remove }) => (
              <div className="cms-subgrid">
                <Field label="Festival name">
                  <input value={item.name} onChange={(e) => update({ ...item, name: e.target.value })} />
                </Field>
                <Field label="City label (on the photo)">
                  <input value={item.city} onChange={(e) => update({ ...item, city: e.target.value })} />
                </Field>
                <Field label="Festival run (e.g. 14 – 18 Jan 2027, optional)">
                  <input value={item.runs} onChange={(e) => update({ ...item, runs: e.target.value })} />
                </Field>
                <Field label="Coming soon (shows TBA for date, time and venue)">
                  <input
                    type="checkbox"
                    checked={item.comingSoon}
                    onChange={(e) => update({ ...item, comingSoon: e.target.checked })}
                  />
                </Field>
                <Field label="Month tile (e.g. DEC)">
                  <input value={item.month} onChange={(e) => update({ ...item, month: e.target.value })} />
                </Field>
                <Field label="Day tile (e.g. 19)">
                  <input value={item.day} onChange={(e) => update({ ...item, day: e.target.value })} />
                </Field>
                <Field label="Weekday (e.g. Saturday)">
                  <input value={item.weekday} onChange={(e) => update({ ...item, weekday: e.target.value })} />
                </Field>
                <Field label="Full date (e.g. 19 Dec 2026)">
                  <input value={item.fullDate} onChange={(e) => update({ ...item, fullDate: e.target.value })} />
                </Field>
                <Field label="Year (e.g. 2026)">
                  <input value={item.year} onChange={(e) => update({ ...item, year: e.target.value })} />
                </Field>
                <Field label="Time (e.g. 12:30 – 1:15 PM)">
                  <input value={item.time} onChange={(e) => update({ ...item, time: e.target.value })} />
                </Field>
                <Field label="Venue">
                  <textarea
                    rows={2}
                    value={item.venue}
                    onChange={(e) => update({ ...item, venue: e.target.value })}
                  />
                </Field>
                <MediaUrlField
                  label="Photo"
                  value={item.image}
                  kind="image"
                  onChange={(url) => update({ ...item, image: url })}
                />
                <Field label="Photo alt text">
                  <input value={item.imageAlt} onChange={(e) => update({ ...item, imageAlt: e.target.value })} />
                </Field>
                <button
                  type="button"
                  className="cms-ghost-btn"
                  onMouseDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    remove()
                  }}
                >
                  Remove festival
                </button>
              </div>
            )}
          />
        </div>
      )
    }

    case 'cityEvents': {
      const defaults = buildDefaultCityEventsData()
      const heading = Object.keys(asRecord(data.heading)).length ? asRecord(data.heading) : defaults.heading
      const eventsSource = Array.isArray(data.events) ? asArray(data.events) : defaults.events
      const events = eventsSource.map((entry, index) => {
        const eventItem = asRecord(entry)
        const descriptionList = asArray(eventItem.descriptionList).map((line) =>
          typeof line === 'string' ? line : '',
        )
        return {
          id: text(eventItem.id) || `event_${index + 1}`,
          label: text(eventItem.label),
          ariaLabel: text(eventItem.ariaLabel),
          image: text(eventItem.image),
          badge: text(eventItem.badge),
          overlayCity: text(eventItem.overlayCity),
          date: text(eventItem.date),
          time: text(eventItem.time),
          entry: text(eventItem.entry),
          description: text(eventItem.description),
          descriptionListText: descriptionList.join('\n'),
          registerCity: text(eventItem.registerCity),
          dotLabel: text(eventItem.dotLabel),
          detailsHref: text(eventItem.detailsHref),
          ctaLabel: text(eventItem.ctaLabel),
          isOpen: Boolean(eventItem.isOpen),
          hideCta: Boolean(eventItem.hideCta),
          hideBadge: Boolean(eventItem.hideBadge),
          colorLayer: text(eventItem.colorLayer),
        }
      })

      return (
        <div className="cms-fields">
          <div className="cms-inline-actions">
            <button type="button" className="cms-ghost-btn" onClick={() => onChange(structuredClone(defaults))}>
              Load site defaults
            </button>
          </div>
          <HeadingEditor
            heading={heading}
            fields={['titleLead', 'titleHighlight', 'lede']}
            onChange={(next) => patch({ heading: next })}
          />
          <Field label="Lede more">
            <textarea
              rows={2}
              value={text(heading.ledeMore)}
              placeholder={text(defaults.heading.ledeMore)}
              onChange={(e) => patch({ heading: { ...heading, ledeMore: e.target.value } })}
            />
          </Field>
          <h3>Events (drag to reorder)</h3>
          <ArrayReorder
            items={events}
            getKey={(item) => item.id}
            onChange={(next) =>
              patch({
                events: next.map((item) => ({
                  id: item.id,
                  label: item.label,
                  ariaLabel: item.ariaLabel || item.label,
                  image: item.image,
                  badge: item.badge,
                  overlayCity: item.overlayCity || item.label,
                  date: item.date,
                  time: item.time,
                  entry: item.entry,
                  description: item.description,
                  descriptionList: item.descriptionListText
                    .split('\n')
                    .map((line) => line.trim())
                    .filter(Boolean),
                  registerCity: item.registerCity || item.label,
                  dotLabel: item.dotLabel || item.label,
                  detailsHref: item.detailsHref,
                  ctaLabel: item.ctaLabel,
                  isOpen: item.isOpen,
                  hideCta: item.hideCta,
                  hideBadge: item.hideBadge,
                  colorLayer: item.colorLayer,
                })),
              })
            }
            addLabel="Add event"
            onAdd={() =>
              patch({
                events: [
                  ...events.map((item) => ({
                    id: item.id,
                    label: item.label,
                    ariaLabel: item.ariaLabel,
                    image: item.image,
                    badge: item.badge,
                    overlayCity: item.overlayCity,
                    date: item.date,
                    time: item.time,
                    entry: item.entry,
                    description: item.description,
                    descriptionList: item.descriptionListText
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean),
                    registerCity: item.registerCity,
                    dotLabel: item.dotLabel,
                    detailsHref: item.detailsHref,
                    ctaLabel: item.ctaLabel,
                    isOpen: item.isOpen,
                    hideCta: item.hideCta,
                    hideBadge: item.hideBadge,
                    colorLayer: item.colorLayer,
                  })),
                  {
                    id: `event_${Date.now()}`,
                    label: 'New city',
                    ariaLabel: 'New city',
                    image: '',
                    badge: 'Coming Soon',
                    overlayCity: 'New city',
                    date: 'TBA',
                    time: 'TBA',
                    entry: 'TBA',
                    description: '',
                    descriptionList: [],
                    registerCity: 'New city',
                    dotLabel: 'New city',
                    detailsHref: '',
                    ctaLabel: '',
                    isOpen: false,
                    hideCta: false,
                    hideBadge: false,
                    colorLayer: '',
                  },
                ],
              })
            }
            renderItem={(item, _index, { update, remove }) => (
              <div className="cms-subgrid">
                <Field label="City label">
                  <input value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} />
                </Field>
                <Field label="Date">
                  <input value={item.date} onChange={(e) => update({ ...item, date: e.target.value })} />
                </Field>
                <Field label="Time">
                  <input value={item.time} onChange={(e) => update({ ...item, time: e.target.value })} />
                </Field>
                <Field label="Entry">
                  <input value={item.entry} onChange={(e) => update({ ...item, entry: e.target.value })} />
                </Field>
                <Field label="Badge">
                  <input value={item.badge} onChange={(e) => update({ ...item, badge: e.target.value })} />
                </Field>
                <Field label="Description">
                  <textarea
                    rows={3}
                    value={item.description}
                    onChange={(e) => update({ ...item, description: e.target.value })}
                  />
                </Field>
                <Field label="Description list (one per line)">
                  <textarea
                    rows={3}
                    value={item.descriptionListText}
                    onChange={(e) => update({ ...item, descriptionListText: e.target.value })}
                  />
                </Field>
                <MediaUrlField
                  label="Image"
                  value={item.image}
                  kind="image"
                  onChange={(url) => update({ ...item, image: url })}
                />
                <Field label="Details href">
                  <input
                    value={item.detailsHref}
                    onChange={(e) => update({ ...item, detailsHref: e.target.value })}
                  />
                </Field>
                <Field label="CTA label">
                  <input
                    value={item.ctaLabel}
                    onChange={(e) => update({ ...item, ctaLabel: e.target.value })}
                  />
                </Field>
                <Field label="Open / active">
                  <input
                    type="checkbox"
                    checked={item.isOpen}
                    onChange={(e) => update({ ...item, isOpen: e.target.checked })}
                  />
                </Field>
                <Field label="Hide CTA">
                  <input
                    type="checkbox"
                    checked={item.hideCta}
                    onChange={(e) => update({ ...item, hideCta: e.target.checked })}
                  />
                </Field>
                <Field label="Hide badge">
                  <input
                    type="checkbox"
                    checked={item.hideBadge}
                    onChange={(e) => update({ ...item, hideBadge: e.target.checked })}
                  />
                </Field>
                <button
                  type="button"
                  className="cms-danger-btn"
                  onMouseDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    remove()
                  }}
                >
                  Remove event
                </button>
              </div>
            )}
          />
        </div>
      )
    }

    case 'manifesto': {
      const defaults = buildDefaultManifestoData()
      const linesSource = Array.isArray(data.lines) ? asArray(data.lines) : defaults.lines
      const lines = linesSource.map((entry, index) => {
        const line = asRecord(entry)
        return {
          id: text(line.id) || `manifesto_${index + 1}`,
          title: text(line.title),
          subtitle: text(line.subtitle),
        }
      })

      return (
        <div className="cms-fields">
          <div className="cms-inline-actions">
            <button type="button" className="cms-ghost-btn" onClick={() => onChange(structuredClone(defaults))}>
              Load site defaults
            </button>
          </div>
          <Field label="Eyebrow">
            <input
              value={text(data.eyebrow)}
              onChange={(e) => patch({ eyebrow: e.target.value })}
            />
          </Field>
          <Field label="Title lead">
            <input
              value={text(data.titleLead)}
              placeholder={defaults.titleLead}
              onChange={(e) => patch({ titleLead: e.target.value })}
            />
          </Field>
          <Field label="Title highlight">
            <input
              value={text(data.titleHighlight)}
              placeholder={defaults.titleHighlight}
              onChange={(e) => patch({ titleHighlight: e.target.value })}
            />
          </Field>
          <h3>Lines</h3>
          <ArrayReorder
            items={lines}
            getKey={(item) => item.id}
            onChange={(next) => patch({ lines: next })}
            addLabel="Add line"
            onAdd={() =>
              patch({
                lines: [...lines, { id: `manifesto_${Date.now()}`, title: '', subtitle: '' }],
              })
            }
            renderItem={(item, _index, { update, remove }) => (
              <div className="cms-subgrid">
                <Field label="Title">
                  <input value={item.title} onChange={(e) => update({ ...item, title: e.target.value })} />
                </Field>
                <Field label="Subtitle">
                  <input
                    value={item.subtitle}
                    onChange={(e) => update({ ...item, subtitle: e.target.value })}
                  />
                </Field>
                <button
                  type="button"
                  className="cms-danger-btn"
                  onMouseDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    remove()
                  }}
                >
                  Remove line
                </button>
              </div>
            )}
          />
        </div>
      )
    }

    case 'wall': {
      const defaults = buildDefaultWallData()
      return (
        <div className="cms-fields">
          <div className="cms-inline-actions">
            <button type="button" className="cms-ghost-btn" onClick={() => onChange(structuredClone(defaults))}>
              Load site defaults
            </button>
          </div>
          <Field label="Kicker">
            <input
              value={text(data.kicker)}
              placeholder={defaults.kicker}
              onChange={(e) => patch({ kicker: e.target.value })}
            />
          </Field>
          <Field label="Title lead">
            <input
              value={text(data.titleLead)}
              placeholder={defaults.titleLead}
              onChange={(e) => patch({ titleLead: e.target.value })}
            />
          </Field>
          <Field label="Title highlight">
            <input
              value={text(data.titleHighlight)}
              placeholder={defaults.titleHighlight}
              onChange={(e) => patch({ titleHighlight: e.target.value })}
            />
          </Field>
          <Field label="Intro">
            <textarea
              rows={3}
              value={text(data.intro)}
              placeholder={defaults.intro}
              onChange={(e) => patch({ intro: e.target.value })}
            />
          </Field>
          <Field label="Count suffix">
            <input
              value={text(data.countSuffix)}
              placeholder={defaults.countSuffix}
              onChange={(e) => patch({ countSuffix: e.target.value })}
            />
          </Field>
        </div>
      )
    }

    case 'cta':
      return (
        <div className="cms-fields">
          <Field label="Eyebrow">
            <input value={text(data.eyebrow)} onChange={(e) => patch({ eyebrow: e.target.value })} />
          </Field>
          <Field label="Title">
            <input value={text(data.title)} onChange={(e) => patch({ title: e.target.value })} />
          </Field>
          <Field label="Body">
            <textarea rows={3} value={text(data.body)} onChange={(e) => patch({ body: e.target.value })} />
          </Field>
          <Field label="Primary button label">
            <input
              value={text(data.primaryLabel)}
              onChange={(e) => patch({ primaryLabel: e.target.value })}
            />
          </Field>
          <Field label="Primary button href">
            <input
              value={text(data.primaryHref)}
              onChange={(e) => patch({ primaryHref: e.target.value })}
            />
          </Field>
          <Field label="Secondary button label">
            <input
              value={text(data.secondaryLabel)}
              onChange={(e) => patch({ secondaryLabel: e.target.value })}
            />
          </Field>
          <Field label="Secondary button href">
            <input
              value={text(data.secondaryHref)}
              onChange={(e) => patch({ secondaryHref: e.target.value })}
            />
          </Field>
        </div>
      )

    case 'logoStrip': {
      const logos = asArray(data.logos).map((entry, index) => {
        const logo = asRecord(entry)
        return {
          id: text(logo.id) || `logo_${index + 1}`,
          image: text(logo.image),
          alt: text(logo.alt),
          href: text(logo.href),
        }
      })
      return (
        <div className="cms-fields">
          <Field label="Heading">
            <input value={text(data.heading)} onChange={(e) => patch({ heading: e.target.value })} />
          </Field>
          <h3>Logos</h3>
          <ArrayReorder
            items={logos}
            getKey={(item) => item.id}
            onChange={(next) => patch({ logos: next })}
            addLabel="Add logo"
            onAdd={() =>
              patch({
                logos: [...logos, { id: `logo_${Date.now()}`, image: '', alt: '', href: '' }],
              })
            }
            renderItem={(item, _index, { update, remove }) => (
              <div className="cms-subgrid">
                <MediaUrlField
                  label="Logo image"
                  value={item.image}
                  kind="image"
                  onChange={(url) => update({ ...item, image: url })}
                />
                <Field label="Alt text">
                  <input value={item.alt} onChange={(e) => update({ ...item, alt: e.target.value })} />
                </Field>
                <Field label="Link (optional)">
                  <input value={item.href} onChange={(e) => update({ ...item, href: e.target.value })} />
                </Field>
                <button
                  type="button"
                  className="cms-danger-btn"
                  onMouseDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    remove()
                  }}
                >
                  Remove logo
                </button>
              </div>
            )}
          />
        </div>
      )
    }

    case 'embed':
      return (
        <div className="cms-fields">
          <Field label="Title">
            <input value={text(data.title)} onChange={(e) => patch({ title: e.target.value })} />
          </Field>
          <Field label="Provider">
            <select
              value={text(data.provider) === 'html' ? 'html' : 'iframe'}
              onChange={(e) => patch({ provider: e.target.value })}
            >
              <option value="iframe">Iframe URL</option>
              <option value="html">Raw HTML</option>
            </select>
          </Field>
          <Field label="Iframe URL">
            <input value={text(data.url)} onChange={(e) => patch({ url: e.target.value })} />
          </Field>
          <Field label="HTML embed">
            <textarea rows={4} value={text(data.html)} onChange={(e) => patch({ html: e.target.value })} />
          </Field>
          <Field label="Aspect ratio">
            <input
              value={text(data.aspectRatio) || '16 / 9'}
              onChange={(e) => patch({ aspectRatio: e.target.value })}
              placeholder="16 / 9"
            />
          </Field>
        </div>
      )

    case 'eventMeta': {
      const gallery = asArray(data.gallery).map((entry, index) => {
        const item = asRecord(entry)
        return {
          id: text(item.id) || `gallery_${index + 1}`,
          url: text(item.url),
          alt: text(item.alt),
          caption: text(item.caption),
        }
      })
      const links = asArray(data.links).map((entry, index) => {
        const item = asRecord(entry)
        return {
          id: text(item.id) || `elink_${index + 1}`,
          label: text(item.label),
          href: text(item.href),
        }
      })
      return (
        <div className="cms-fields">
          <Field label="City">
            <input value={text(data.city)} onChange={(e) => patch({ city: e.target.value })} />
          </Field>
          <Field label="Date">
            <input value={text(data.date)} onChange={(e) => patch({ date: e.target.value })} />
          </Field>
          <Field label="Venue">
            <input value={text(data.venue)} onChange={(e) => patch({ venue: e.target.value })} />
          </Field>
          <MediaUrlField
            label="Hero image"
            value={text(data.heroImage)}
            kind="image"
            onChange={(url) => patch({ heroImage: url })}
          />
          <Field label="Featured event">
            <input
              type="checkbox"
              checked={Boolean(data.featured)}
              onChange={(e) => patch({ featured: e.target.checked })}
            />
          </Field>
          <h3>Gallery</h3>
          <ArrayReorder
            items={gallery}
            getKey={(item) => item.id}
            onChange={(next) => patch({ gallery: next })}
            addLabel="Add image"
            onAdd={() =>
              patch({
                gallery: [...gallery, { id: `gallery_${Date.now()}`, url: '', alt: '', caption: '' }],
              })
            }
            renderItem={(item, _index, { update, remove }) => (
              <div className="cms-subgrid">
                <MediaUrlField
                  label="Image"
                  value={item.url}
                  kind="image"
                  onChange={(url) => update({ ...item, url })}
                />
                <Field label="Alt">
                  <input value={item.alt} onChange={(e) => update({ ...item, alt: e.target.value })} />
                </Field>
                <Field label="Caption">
                  <input
                    value={item.caption}
                    onChange={(e) => update({ ...item, caption: e.target.value })}
                  />
                </Field>
                <button
                  type="button"
                  className="cms-danger-btn"
                  onMouseDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    remove()
                  }}
                >
                  Remove image
                </button>
              </div>
            )}
          />
          <h3>Event links</h3>
          <ArrayReorder
            items={links}
            getKey={(item) => item.id}
            onChange={(next) => patch({ links: next })}
            addLabel="Add link"
            onAdd={() =>
              patch({
                links: [...links, { id: `elink_${Date.now()}`, label: 'New link', href: '#' }],
              })
            }
            renderItem={(item, _index, { update, remove }) => (
              <div className="cms-subgrid">
                <Field label="Label">
                  <input value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} />
                </Field>
                <Field label="Href">
                  <input value={item.href} onChange={(e) => update({ ...item, href: e.target.value })} />
                </Field>
                <button
                  type="button"
                  className="cms-danger-btn"
                  onMouseDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    remove()
                  }}
                >
                  Remove link
                </button>
              </div>
            )}
          />
        </div>
      )
    }

    case 'linkList': {
      const links = asArray(data.links).map((entry, index) => {
        const item = asRecord(entry)
        return {
          id: text(item.id) || `link_${index + 1}`,
          label: text(item.label),
          href: text(item.href),
        }
      })
      return (
        <div className="cms-fields">
          <Field label="Title">
            <input value={text(data.title)} onChange={(e) => patch({ title: e.target.value })} />
          </Field>
          <ArrayReorder
            items={links}
            getKey={(item) => item.id}
            onChange={(next) => patch({ links: next })}
            addLabel="Add link"
            onAdd={() =>
              patch({
                links: [...links, { id: `link_${Date.now()}`, label: 'New link', href: '#' }],
              })
            }
            renderItem={(item, _index, { update, remove }) => (
              <div className="cms-subgrid">
                <Field label="Label">
                  <input value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} />
                </Field>
                <Field label="Href">
                  <input value={item.href} onChange={(e) => update({ ...item, href: e.target.value })} />
                </Field>
                <button
                  type="button"
                  className="cms-danger-btn"
                  onMouseDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    remove()
                  }}
                >
                  Remove link
                </button>
              </div>
            )}
          />
        </div>
      )
    }

    case 'audiobookHero':
    case 'audiobookPreview':
    case 'audiobookThink':
    case 'audiobookAsk':
    case 'audiobookNote':
    case 'audiobookJoin':
    case 'audiobookCta':
      return <AudiobookFields type={block.blockType} data={data} onChange={onChange} />

    case 'audiobook':
      return (
        <p className="cms-help">
          This is the old single Audiobook block. Save the page once and it is split into separate
          sections you can edit, reorder, hide or remove.
        </p>
      )

    case 'movement':
    case 'truth':
    case 'conversation':
    case 'sparks':
    case 'experience':
    case 'wallIframe':
      return (
        <div className="cms-fields">
          <p className="cms-help">
            This dormant section is currently off in site features. You can still store draft copy here.
          </p>
          <Field label="Eyebrow">
            <input value={text(data.eyebrow)} onChange={(e) => patch({ eyebrow: e.target.value })} />
          </Field>
          <Field label="Title">
            <input value={text(data.title)} onChange={(e) => patch({ title: e.target.value })} />
          </Field>
          <Field label="Body">
            <textarea rows={4} value={text(data.body)} onChange={(e) => patch({ body: e.target.value })} />
          </Field>
          <Field label="Editor note">
            <textarea
              rows={2}
              value={text(data.editorNote)}
              onChange={(e) => patch({ editorNote: e.target.value })}
            />
          </Field>
        </div>
      )

    default:
      return (
        <div className="cms-fields">
          <p className="cms-help">No typed editor for this block yet.</p>
        </div>
      )
  }
}
