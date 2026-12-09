import Link from 'next/link'
import type { CmsButton } from '@/lib/cms/buttons'

type CmsButtonsProps = {
  buttons: CmsButton[]
  className?: string
}

/** A row of admin-editable buttons, drawn with the site's normal `.btn` styles. */
export function CmsButtons({ buttons, className }: CmsButtonsProps) {
  if (!buttons.length) return null
  return (
    <div className={className || 'cms-btn-row'}>
      {buttons.map((button) => {
        const cls = `btn magnetic${button.variant === 'secondary' ? ' secondary' : ''}`
        const internal = button.href.startsWith('/') && !button.href.startsWith('//') && !button.newTab
        if (internal) {
          return (
            <Link key={button.id} className={cls} href={button.href}>
              {button.label}
            </Link>
          )
        }
        return (
          <a
            key={button.id}
            className={cls}
            href={button.href}
            {...(button.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          >
            {button.label}
          </a>
        )
      })}
    </div>
  )
}
