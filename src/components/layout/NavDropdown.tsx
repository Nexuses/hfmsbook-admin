import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import type { CmsNavDropdownItem } from '@/lib/cms/types'
import { resolveNavHref } from '@/utils/nav'

type NavDropdownProps = {
  label: string
  items: CmsNavDropdownItem[]
  /** Keep Explore spy styling when this is the Explore menu. */
  markExplore?: boolean
}

export function NavDropdown({ label, items, markExplore }: NavDropdownProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const enabled = items.filter((item) => item.enabled !== false)

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (enabled.length === 0) return null

  return (
    <div
      ref={rootRef}
      className={`nav-dropdown${open ? ' is-open' : ''}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        className="nav-dropdown-trigger"
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        data-nav-dropdown
        data-nav-explore={markExplore ? '' : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        {label}
        <span className="nav-dropdown-chevron" aria-hidden="true" />
      </button>
      <div className="nav-dropdown-menu" role="menu">
        {enabled.map((item) =>
          item.isRoute ? (
            <Link
              key={item.id || item.href}
              role="menuitem"
              href={item.href}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ) : (
            <a
              key={item.id || item.href}
              role="menuitem"
              href={resolveNavHref(item, router.pathname)}
              data-section-link={item.sectionId}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </a>
          ),
        )}
      </div>
    </div>
  )
}
