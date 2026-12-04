import Link from 'next/link'
import { useRouter } from 'next/router'
import { ASSETS, NAV_LINKS, type NavLinkItem } from '@/data/site'
import { buildDefaultSiteSettings } from '@/lib/cms/siteSettingsDefaults'
import type { CmsCommunitySignup, CmsNavLink } from '@/lib/cms/types'
import { isNavLinkActive, resolveNavHref } from '@/utils/nav'
import { NavDropdown } from './NavDropdown'

interface HeaderProps {
  onToggleMenu: () => void
  menuOpen: boolean
  navLinks?: CmsNavLink[]
  communitySignup?: CmsCommunitySignup
}

function toNavItem(link: CmsNavLink): NavLinkItem {
  return {
    href: link.href,
    label: link.label,
    side: link.side,
    sectionId: link.sectionId,
    isRoute: link.isRoute,
  }
}

function hasDropdownChildren(link: CmsNavLink) {
  return (link.children || []).some((child) => child.enabled !== false)
}

function fallbackNavLinks(): CmsNavLink[] {
  const defaults = buildDefaultSiteSettings().navLinks
  if (defaults.length > 0) return defaults
  return NAV_LINKS.map((link, index) => ({
    id: `fallback_nav_${index + 1}`,
    label: link.label,
    href: link.href,
    side: link.side,
    sectionId: link.sectionId,
    isRoute: link.isRoute,
    enabled: true,
  }))
}

export function Header({ onToggleMenu, menuOpen, navLinks, communitySignup }: HeaderProps) {
  const router = useRouter()
  const sourceLinks = navLinks && navLinks.length > 0 ? navLinks : fallbackNavLinks()
  const links = sourceLinks.filter((link) => link.enabled !== false)
  const leftLinks = links.filter((l) => l.side === 'left')
  const rightLinks = links.filter((l) => l.side === 'right')
  const ctaHref = communitySignup?.ctaHref || '#cities-cards'
  const ctaLabel = communitySignup?.ctaLabel || 'Join the movement'
  const showCta = communitySignup?.enabled !== false
  const citiesHref = resolveNavHref(
    { href: ctaHref.startsWith('#') ? ctaHref : '#cities-cards', sectionId: 'cities-cards' },
    router.pathname,
  )

  const renderNavLink = (link: CmsNavLink) => {
    if (hasDropdownChildren(link)) {
      return (
        <NavDropdown
          key={link.id || link.label}
          label={link.label}
          items={link.children || []}
          markExplore={link.label.toLowerCase() === 'explore' || link.id === 'nav_explore'}
        />
      )
    }

    const navItem = toNavItem(link)
    const active = isNavLinkActive(navItem, router.pathname)

    if (link.isRoute) {
      return (
        <Link key={link.id || link.href} href={link.href} className={active ? 'active' : undefined}>
          {link.label}
        </Link>
      )
    }

    return (
      <a
        key={link.id || link.href}
        href={resolveNavHref(navItem, router.pathname)}
        data-section-link={link.sectionId}
        className={active ? 'active' : undefined}
      >
        {link.label}
      </a>
    )
  }

  return (
    <header className="topbar">
      <nav className="nav" aria-label="Primary navigation" data-nav>
        <span className="nav-orb" aria-hidden="true" />
        <div className="nav-group nav-left">{leftLinks.map(renderNavLink)}</div>

        <Link href="/" className="brand" aria-label="The Humans First Series home">
          <img className="brand-logo" src={ASSETS.logo} alt="Humans First Series" />
        </Link>

        <div className="nav-group nav-right">
          {rightLinks.map(renderNavLink)}
          {showCta ? (
            <a
              className="nav-cta magnetic"
              href={ctaHref.startsWith('#') ? citiesHref : ctaHref}
              data-section-link={ctaHref.startsWith('#') ? ctaHref.slice(1) : undefined}
            >
              {ctaLabel}
            </a>
          ) : null}
        </div>

        <button
          className="nav-toggle"
          type="button"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          data-nav-toggle
          onClick={onToggleMenu}
        >
          <span />
          <span />
          <span />
        </button>
      </nav>
    </header>
  )
}
