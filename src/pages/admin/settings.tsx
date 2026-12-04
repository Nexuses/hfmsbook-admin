import Head from 'next/head'
import type { GetServerSideProps } from 'next'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AdminChrome } from '@/components/admin/AdminChrome'
import { ArrayReorder } from '@/components/admin/ArrayReorder'
import { requireAdminPage, type AdminSessionProps } from '@/lib/cms/adminGuard'
import { toSiteSettingsPublic } from '@/lib/cms/collections'
import { getOrCreateSiteSettings } from '@/lib/cms/siteSettings'
import { buildDefaultSiteSettings, ensureNavDropdowns } from '@/lib/cms/siteSettingsDefaults'
import type {
  CmsCommunitySignup,
  CmsFooterLink,
  CmsNavLink,
  CmsSiteSettingsPublic,
  CmsSocialLink,
} from '@/lib/cms/types'

function isDropdown(item: CmsNavLink) {
  return Array.isArray(item.children)
}

type SettingsProps = AdminSessionProps & {
  settings: CmsSiteSettingsPublic
}

function snapshotOf(value: {
  navLinks: CmsNavLink[]
  footerLinks: CmsFooterLink[]
  socialLinks: CmsSocialLink[]
  communitySignup: CmsCommunitySignup
}) {
  return JSON.stringify(value)
}

export default function AdminSettingsPage({ email, settings: initial }: SettingsProps) {
  const [navLinks, setNavLinks] = useState<CmsNavLink[]>(initial.navLinks)
  const [footerLinks, setFooterLinks] = useState<CmsFooterLink[]>(initial.footerLinks)
  const [socialLinks, setSocialLinks] = useState<CmsSocialLink[]>(initial.socialLinks)
  const [communitySignup, setCommunitySignup] = useState<CmsCommunitySignup>(initial.communitySignup)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    snapshotOf({
      navLinks: initial.navLinks,
      footerLinks: initial.footerLinks,
      socialLinks: initial.socialLinks,
      communitySignup: initial.communitySignup,
    }),
  )
  const saveRef = useRef<() => Promise<void>>(async () => undefined)

  const dirty = useMemo(
    () =>
      snapshotOf({ navLinks, footerLinks, socialLinks, communitySignup }) !== savedSnapshot,
    [navLinks, footerLinks, socialLinks, communitySignup, savedSnapshot],
  )

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  async function saveSettings() {
    setBusy(true)
    setMessage('')
    setError('')
    try {
      const response = await fetch('/api/cms/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ navLinks, footerLinks, socialLinks, communitySignup }),
      })
      const data = (await response.json()) as { settings?: CmsSiteSettingsPublic; error?: string }
      if (!response.ok || !data.settings) {
        setError(data.error || 'Save failed.')
        return
      }
      setNavLinks(data.settings.navLinks)
      setFooterLinks(data.settings.footerLinks)
      setSocialLinks(data.settings.socialLinks)
      setCommunitySignup(data.settings.communitySignup)
      setSavedSnapshot(
        snapshotOf({
          navLinks: data.settings.navLinks,
          footerLinks: data.settings.footerLinks,
          socialLinks: data.settings.socialLinks,
          communitySignup: data.settings.communitySignup,
        }),
      )
      setMessage('Settings saved. Navigation and footer update on the next page load (no deploy).')
    } catch {
      setError('Save failed.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    saveRef.current = saveSettings
  })

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void saveRef.current()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  function resetDefaults() {
    const defaults = buildDefaultSiteSettings()
    setNavLinks(defaults.navLinks)
    setFooterLinks(defaults.footerLinks)
    setSocialLinks(defaults.socialLinks)
    setCommunitySignup(defaults.communitySignup)
  }

  return (
    <>
      <Head>
        <title>Menus & settings | HFMS Admin</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      <AdminChrome
        title="Menus & settings"
        subtitle="Edit navigation, footer links, socials and the community sign-up CTA."
        email={email}
        actions={
          <>
            <button type="button" className="cms-ghost-btn" onClick={resetDefaults}>
              Load site defaults
            </button>
            <button type="button" className="cms-primary-btn" onClick={saveSettings} disabled={busy}>
              {busy ? 'Saving…' : dirty ? 'Save settings*' : 'Save settings'}
            </button>
          </>
        }
      >
        {dirty ? <p className="cms-banner">Unsaved menu changes · Ctrl/Cmd+S to save</p> : null}
        {message ? <p className="cms-banner">{message}</p> : null}
        {error ? <p className="cms-banner cms-banner-error">{error}</p> : null}

        <section className="cms-panel">
          <div className="cms-panel-head">
            <h2>Primary navigation</h2>
            <div className="cms-row-actions">
              <button
                type="button"
                className="cms-ghost-btn"
                onClick={() =>
                  setNavLinks([
                    ...navLinks,
                    {
                      id: `nav_${Date.now()}`,
                      label: 'New link',
                      href: '/',
                      side: 'left',
                      isRoute: true,
                      enabled: true,
                    },
                  ])
                }
              >
                Add link
              </button>
              <button
                type="button"
                className="cms-primary-btn"
                onClick={() =>
                  setNavLinks([
                    ...navLinks,
                    {
                      id: `nav_dd_${Date.now()}`,
                      label: 'New menu',
                      href: '#',
                      side: 'left',
                      enabled: true,
                      children: [
                        {
                          id: `nav_dd_item_${Date.now()}`,
                          label: 'Menu item',
                          href: '#',
                          enabled: true,
                        },
                      ],
                    },
                  ])
                }
              >
                Add dropdown
              </button>
            </div>
          </div>
          <p className="cms-help">
            Dropdown menus appear in the navbar in this order. Edit, add, or remove nested options below each
            dropdown.
          </p>
          <ArrayReorder
            items={navLinks}
            getKey={(item) => item.id}
            onChange={setNavLinks}
            renderItem={(item, _index, { update, remove }) => {
              const dropdown = isDropdown(item)
              const children = item.children || []
              return (
                <div className="cms-subgrid">
                  <label className="cms-field">
                    <span>Type</span>
                    <select
                      value={dropdown ? 'dropdown' : 'link'}
                      onChange={(e) => {
                        if (e.target.value === 'dropdown') {
                          update({
                            ...item,
                            href: item.href || '#',
                            isRoute: false,
                            children: children.length
                              ? children
                              : [
                                  {
                                    id: `nav_dd_item_${Date.now()}`,
                                    label: 'Menu item',
                                    href: '#',
                                    enabled: true,
                                  },
                                ],
                          })
                        } else {
                          const rest = { ...item }
                          delete rest.children
                          update({ ...rest, children: undefined, href: item.href === '#' ? '/' : item.href })
                        }
                      }}
                    >
                      <option value="link">Link</option>
                      <option value="dropdown">Dropdown</option>
                    </select>
                  </label>
                  <label className="cms-field">
                    <span>Label</span>
                    <input value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} />
                  </label>
                  {!dropdown ? (
                    <label className="cms-field">
                      <span>Href</span>
                      <input value={item.href} onChange={(e) => update({ ...item, href: e.target.value })} />
                    </label>
                  ) : null}
                  <label className="cms-field">
                    <span>Side</span>
                    <select
                      value={item.side}
                      onChange={(e) =>
                        update({ ...item, side: e.target.value === 'right' ? 'right' : 'left' })
                      }
                    >
                      <option value="left">Left</option>
                      <option value="right">Right</option>
                    </select>
                  </label>
                  {!dropdown ? (
                    <>
                      <label className="cms-field">
                        <span>Section ID (optional)</span>
                        <input
                          value={item.sectionId || ''}
                          onChange={(e) => update({ ...item, sectionId: e.target.value })}
                        />
                      </label>
                      <label className="cms-field">
                        <span>Is route</span>
                        <input
                          type="checkbox"
                          checked={Boolean(item.isRoute)}
                          onChange={(e) => update({ ...item, isRoute: e.target.checked })}
                        />
                      </label>
                    </>
                  ) : null}
                  <label className="cms-field">
                    <span>Enabled</span>
                    <input
                      type="checkbox"
                      checked={item.enabled !== false}
                      onChange={(e) => update({ ...item, enabled: e.target.checked })}
                    />
                  </label>
                  <button type="button" className="cms-danger-btn" onClick={remove}>
                    Remove
                  </button>

                  {dropdown ? (
                    <div className="cms-nested-editor">
                      <h3>Dropdown options</h3>
                      <ArrayReorder
                        items={children}
                        getKey={(child) => child.id}
                        onChange={(next) => update({ ...item, children: next })}
                        addLabel="Add option"
                        onAdd={() =>
                          update({
                            ...item,
                            children: [
                              ...children,
                              {
                                id: `nav_dd_item_${Date.now()}`,
                                label: 'New option',
                                href: '#',
                                enabled: true,
                              },
                            ],
                          })
                        }
                        renderItem={(child, _childIndex, childActions) => (
                          <div className="cms-subgrid">
                            <label className="cms-field">
                              <span>Label</span>
                              <input
                                value={child.label}
                                onChange={(e) =>
                                  childActions.update({ ...child, label: e.target.value })
                                }
                              />
                            </label>
                            <label className="cms-field">
                              <span>Href</span>
                              <input
                                value={child.href}
                                onChange={(e) =>
                                  childActions.update({ ...child, href: e.target.value })
                                }
                              />
                            </label>
                            <label className="cms-field">
                              <span>Section ID</span>
                              <input
                                value={child.sectionId || ''}
                                onChange={(e) =>
                                  childActions.update({ ...child, sectionId: e.target.value })
                                }
                              />
                            </label>
                            <label className="cms-field">
                              <span>Is route</span>
                              <input
                                type="checkbox"
                                checked={Boolean(child.isRoute)}
                                onChange={(e) =>
                                  childActions.update({ ...child, isRoute: e.target.checked })
                                }
                              />
                            </label>
                            <label className="cms-field">
                              <span>Enabled</span>
                              <input
                                type="checkbox"
                                checked={child.enabled !== false}
                                onChange={(e) =>
                                  childActions.update({ ...child, enabled: e.target.checked })
                                }
                              />
                            </label>
                            <button
                              type="button"
                              className="cms-danger-btn"
                              onClick={childActions.remove}
                            >
                              Remove option
                            </button>
                          </div>
                        )}
                      />
                    </div>
                  ) : null}
                </div>
              )
            }}
          />
        </section>

        <section className="cms-panel">
          <h2>Footer quick links</h2>
          <ArrayReorder
            items={footerLinks}
            getKey={(item) => item.id}
            onChange={setFooterLinks}
            addLabel="Add footer link"
            onAdd={() =>
              setFooterLinks([
                ...footerLinks,
                {
                  id: `footer_${Date.now()}`,
                  label: 'New link',
                  href: '/',
                  isRoute: true,
                  enabled: true,
                },
              ])
            }
            renderItem={(item, _index, { update, remove }) => (
              <div className="cms-subgrid">
                <label className="cms-field">
                  <span>Label</span>
                  <input value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} />
                </label>
                <label className="cms-field">
                  <span>Href</span>
                  <input value={item.href} onChange={(e) => update({ ...item, href: e.target.value })} />
                </label>
                <label className="cms-field">
                  <span>External</span>
                  <input
                    type="checkbox"
                    checked={Boolean(item.isExternal)}
                    onChange={(e) => update({ ...item, isExternal: e.target.checked })}
                  />
                </label>
                <label className="cms-field">
                  <span>Is route</span>
                  <input
                    type="checkbox"
                    checked={Boolean(item.isRoute)}
                    onChange={(e) => update({ ...item, isRoute: e.target.checked })}
                  />
                </label>
                <label className="cms-field">
                  <span>Enabled</span>
                  <input
                    type="checkbox"
                    checked={item.enabled !== false}
                    onChange={(e) => update({ ...item, enabled: e.target.checked })}
                  />
                </label>
                <button type="button" className="cms-danger-btn" onClick={remove}>
                  Remove
                </button>
              </div>
            )}
          />
        </section>

        <section className="cms-panel">
          <h2>Social links</h2>
          <ArrayReorder
            items={socialLinks}
            getKey={(item) => item.id}
            onChange={setSocialLinks}
            addLabel="Add social link"
            onAdd={() =>
              setSocialLinks([
                ...socialLinks,
                { id: `social_${Date.now()}`, label: 'New network', href: 'https://', enabled: true },
              ])
            }
            renderItem={(item, _index, { update, remove }) => (
              <div className="cms-subgrid">
                <label className="cms-field">
                  <span>Label</span>
                  <input value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} />
                </label>
                <label className="cms-field">
                  <span>Href</span>
                  <input value={item.href} onChange={(e) => update({ ...item, href: e.target.value })} />
                </label>
                <label className="cms-field">
                  <span>Enabled</span>
                  <input
                    type="checkbox"
                    checked={item.enabled !== false}
                    onChange={(e) => update({ ...item, enabled: e.target.checked })}
                  />
                </label>
                <button type="button" className="cms-danger-btn" onClick={remove}>
                  Remove
                </button>
              </div>
            )}
          />
        </section>

        <section className="cms-panel">
          <h2>Community sign-up block</h2>
          <div className="cms-form-grid">
            <label>
              Enabled
              <input
                type="checkbox"
                checked={communitySignup.enabled}
                onChange={(e) => setCommunitySignup({ ...communitySignup, enabled: e.target.checked })}
              />
            </label>
            <label>
              Heading
              <input
                value={communitySignup.heading}
                onChange={(e) => setCommunitySignup({ ...communitySignup, heading: e.target.value })}
              />
            </label>
            <label>
              Body
              <textarea
                rows={3}
                value={communitySignup.body}
                onChange={(e) => setCommunitySignup({ ...communitySignup, body: e.target.value })}
              />
            </label>
            <label>
              CTA label
              <input
                value={communitySignup.ctaLabel}
                onChange={(e) => setCommunitySignup({ ...communitySignup, ctaLabel: e.target.value })}
              />
            </label>
            <label>
              CTA href
              <input
                value={communitySignup.ctaHref}
                onChange={(e) => setCommunitySignup({ ...communitySignup, ctaHref: e.target.value })}
              />
            </label>
          </div>
        </section>
      </AdminChrome>
    </>
  )
}

export const getServerSideProps: GetServerSideProps<SettingsProps> = async (context) => {
  const gate = await requireAdminPage(context)
  if (!gate.ok) return { redirect: gate.redirect }

  try {
    const settings = await getOrCreateSiteSettings()
    const publicSettings = toSiteSettingsPublic(settings)
    return {
      props: {
        ...gate.props,
        settings: {
          ...publicSettings,
          navLinks: ensureNavDropdowns(publicSettings.navLinks),
        },
      },
    }
  } catch {
    const defaults = buildDefaultSiteSettings()
    return {
      props: {
        ...gate.props,
        settings: { ...defaults, updatedAt: new Date(0).toISOString() },
      },
    }
  }
}
