import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState } from 'react'
import { useSiteSettings } from '@/context/SiteSettingsContext'
import type { CmsNavLink } from '@/lib/cms/types'
import { resolveNavHref } from '@/utils/nav'

interface MobileMenuProps {
  open: boolean
  onClose: () => void
}

function hasDropdownChildren(link: CmsNavLink) {
  return (link.children || []).some((child) => child.enabled !== false)
}

export function MobileMenu({ open, onClose }: MobileMenuProps) {
  const router = useRouter()
  const settings = useSiteSettings()
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null)
  const navLinks = (settings.navLinks || []).filter((link) => link.enabled !== false)
  const cta = settings.communitySignup
  const citiesHref = resolveNavHref(
    { href: cta?.ctaHref?.startsWith('#') ? cta.ctaHref : '#cities-cards', sectionId: 'cities-cards' },
    router.pathname,
  )

  return (
    <div className={`mobile-menu${open ? ' open' : ''}`} id="mobileMenu" aria-hidden={!open}>
      <nav className="mobile-menu-inner" aria-label="Mobile navigation">
        {navLinks.map((link) => {
          if (hasDropdownChildren(link)) {
            const dropdownOpen = openDropdownId === link.id
            const children = (link.children || []).filter((child) => child.enabled !== false)
            return (
              <div key={link.id || link.label}>
                <button
                  type="button"
                  className="mobile-menu-explore"
                  aria-expanded={dropdownOpen}
                  onClick={() =>
                    setOpenDropdownId((current) => (current === link.id ? null : link.id))
                  }
                >
                  {link.label}
                </button>
                {dropdownOpen ? (
                  <div className="mobile-menu-sub">
                    {children.map((item) =>
                      item.isRoute ? (
                        <Link
                          key={item.id || item.href}
                          className="mobile-menu-sublink"
                          href={item.href}
                          data-mobile-link
                          onClick={onClose}
                        >
                          {item.label}
                        </Link>
                      ) : (
                        <a
                          key={item.id || item.href}
                          className="mobile-menu-sublink"
                          href={resolveNavHref(item, router.pathname)}
                          data-mobile-link
                          data-section-link={item.sectionId}
                          onClick={onClose}
                        >
                          {item.label}
                        </a>
                      ),
                    )}
                  </div>
                ) : null}
              </div>
            )
          }

          if (link.isRoute) {
            return (
              <Link key={link.id || link.href} href={link.href} data-mobile-link onClick={onClose}>
                {link.label}
              </Link>
            )
          }

          return (
            <a
              key={link.id || link.href}
              href={resolveNavHref(link, router.pathname)}
              data-mobile-link
              data-section-link={link.sectionId}
              onClick={onClose}
            >
              {link.label}
            </a>
          )
        })}
        {cta?.enabled !== false ? (
          <a
            className="btn mobile-menu-cta"
            href={cta?.ctaHref?.startsWith('#') ? citiesHref : cta?.ctaHref || citiesHref}
            data-mobile-link
            data-section-link={cta?.ctaHref?.startsWith('#') ? cta.ctaHref.slice(1) : 'cities-cards'}
            onClick={onClose}
          >
            {cta?.ctaLabel || 'Join the movement'}
          </a>
        ) : null}
      </nav>
    </div>
  )
}
