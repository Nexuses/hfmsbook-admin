import Link from 'next/link'
import { useRouter } from 'next/router'
import { LINKEDIN_INSIGHT_SCRIPT, LINKEDIN_PARTNER_ID } from '@/lib/analytics'
import { useSiteSettings } from '@/context/SiteSettingsContext'
import { ASSETS, SITE } from '../../data/site'
import { useModal } from '../../context/ModalContext'
import { resolveNavHref } from '../../utils/nav'

export function Footer() {
  const router = useRouter()
  const { openContact } = useModal()
  const settings = useSiteSettings()
  const explore = (settings.footerLinks || []).filter((link) => link.enabled !== false)
  const social = (settings.socialLinks || []).filter((link) => link.enabled !== false)

  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <Link href="/" className="footer-brand" aria-label="The Humans First Series home">
            <img className="footer-logo" src={ASSETS.logo} alt="Humans First Series" />
          </Link>
          <p className="lede footer-note">
            The Humans First Series is a live event platform built around the book Humans First, Machines
            Second by Vineet Nayar, published by Penguin Business.
          </p>
        </div>
        <div className="footer-links">
          <div>
            <h4>Quick Links</h4>
            {explore.map((link) =>
              link.isExternal ? (
                <a key={link.id || link.href} href={link.href} target="_blank" rel="noopener noreferrer">
                  {link.label}
                </a>
              ) : link.isRoute ? (
                <Link key={link.id || link.href} href={link.href}>
                  {link.label}
                </Link>
              ) : (
                <a
                  key={link.id || link.href}
                  href={resolveNavHref(link, router.pathname)}
                  data-section-link={link.sectionId}
                >
                  {link.label}
                </a>
              ),
            )}
          </div>
          <div>
            <h4>Stay Connected</h4>
            {social.map((link) => (
              <a key={link.id || link.label} href={link.href} target="_blank" rel="noopener noreferrer">
                {link.label}
              </a>
            ))}
            <button className="footer-link-btn footer-contact-btn" type="button" onClick={openContact}>
              <span className="hand-highlight">Contact Us</span>
            </button>
          </div>
        </div>
      </div>
      <img className="footer-graphic" src={SITE.footerGraphicUrl} alt="Humans First footer graphic" />
      <p className="footer-copyright">{SITE.copyright}</p>
      <script dangerouslySetInnerHTML={{ __html: LINKEDIN_INSIGHT_SCRIPT }} />
      <noscript>
        <img
          height="1"
          width="1"
          style={{ display: 'none' }}
          alt=""
          src={`https://px.ads.linkedin.com/collect/?pid=${LINKEDIN_PARTNER_ID}&fmt=gif`}
        />
      </noscript>
    </footer>
  )
}
