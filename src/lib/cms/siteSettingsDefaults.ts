import {
  FOOTER_LINKS,
  NAV_EXPLORE_ITEMS,
  NAV_LINKS,
  type FooterNavLink,
  type NavLinkItem,
} from '@/data/site'
import type {
  CmsCommunitySignup,
  CmsFooterLink,
  CmsNavLink,
  CmsSiteSettings,
  CmsSocialLink,
} from './types'

function navFromStatic(links: NavLinkItem[]): CmsNavLink[] {
  const base = links.map((link, index) => ({
    id: `nav_${index + 1}`,
    label: link.label,
    href: link.href,
    side: link.side,
    sectionId: link.sectionId,
    isRoute: link.isRoute,
    enabled: true,
  }))

  // Insert Explore dropdown before FAQ (matches previous hard-coded Header order).
  const explore: CmsNavLink = {
    id: 'nav_explore',
    label: 'Explore',
    href: '#',
    side: 'left',
    enabled: true,
    children: NAV_EXPLORE_ITEMS.map((item, index) => ({
      id: `nav_explore_${index + 1}`,
      label: item.label,
      href: item.href,
      sectionId: item.sectionId,
      enabled: true,
    })),
  }

  const faqIndex = base.findIndex((link) => link.href === '/faq')
  if (faqIndex >= 0) {
    return [...base.slice(0, faqIndex), explore, ...base.slice(faqIndex)]
  }
  return [...base, explore]
}

function footerFromStatic(links: readonly FooterNavLink[]): CmsFooterLink[] {
  return links.map((link, index) => ({
    id: `footer_${index + 1}`,
    label: link.label,
    href: link.href,
    sectionId: link.sectionId,
    isRoute: link.isRoute,
    isExternal: link.isExternal,
    enabled: true,
  }))
}

function socialFromStatic(
  links: readonly { href: string; label: string }[],
): CmsSocialLink[] {
  return links.map((link, index) => ({
    id: `social_${index + 1}`,
    label: link.label,
    href: link.href,
    enabled: true,
  }))
}

/** Client-safe defaults — do not import Mongo helpers here. */
export function buildDefaultSiteSettings(): Omit<CmsSiteSettings, 'updatedAt'> {
  return {
    key: 'site',
    navLinks: navFromStatic(NAV_LINKS),
    footerLinks: footerFromStatic(FOOTER_LINKS.explore),
    socialLinks: socialFromStatic(FOOTER_LINKS.social),
    communitySignup: {
      enabled: true,
      heading: 'Join the movement',
      body: 'Be part of the Humans First conversation in your city.',
      ctaLabel: 'Join the movement',
      ctaHref: '#cities-cards',
    } satisfies CmsCommunitySignup,
  }
}

/** Make sure the Audiobook link exists in menus saved before the Audiobook page was added. */
function ensureAudiobookLink(navLinks: CmsNavLink[]): CmsNavLink[] {
  const has = navLinks.some(
    (link) =>
      link.href === '/audiobook' ||
      (link.children || []).some((child) => child.href === '/audiobook'),
  )
  if (has) return navLinks
  const audiobook: CmsNavLink = {
    id: 'nav_audiobook',
    label: 'Audiobook',
    href: '/audiobook',
    side: 'left',
    isRoute: true,
    enabled: true,
  }
  const bookIndex = navLinks.findIndex((link) => link.href === '/book')
  if (bookIndex >= 0) {
    return [...navLinks.slice(0, bookIndex + 1), audiobook, ...navLinks.slice(bookIndex + 1)]
  }
  const faqIndex = navLinks.findIndex((link) => link.href === '/faq')
  if (faqIndex >= 0) {
    return [...navLinks.slice(0, faqIndex), audiobook, ...navLinks.slice(faqIndex)]
  }
  return [...navLinks, audiobook]
}

/**
 * Older saved menus had a hard-coded Explore dropdown in the Header.
 * If no dropdown exists yet, inject the default Explore menu before FAQ.
 * Also makes sure the Audiobook link is present.
 */
export function ensureNavDropdowns(navLinks: CmsNavLink[]): CmsNavLink[] {
  if (!Array.isArray(navLinks) || navLinks.length === 0) {
    return buildDefaultSiteSettings().navLinks
  }
  const hasDropdown = navLinks.some(
    (link) => Array.isArray(link.children) && link.children.length > 0,
  )
  if (hasDropdown) return ensureAudiobookLink(navLinks)

  const explore = buildDefaultSiteSettings().navLinks.find((link) => link.id === 'nav_explore')
  if (!explore) return ensureAudiobookLink(navLinks)

  const faqIndex = navLinks.findIndex((link) => link.href === '/faq')
  if (faqIndex >= 0) {
    return ensureAudiobookLink([
      ...navLinks.slice(0, faqIndex),
      explore,
      ...navLinks.slice(faqIndex),
    ])
  }
  return ensureAudiobookLink([...navLinks, explore])
}
