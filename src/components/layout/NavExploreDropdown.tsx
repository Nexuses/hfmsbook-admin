import { NAV_EXPLORE_ITEMS } from '@/data/site'
import { NavDropdown } from './NavDropdown'

/** @deprecated Prefer CMS-driven NavDropdown via Header navLinks. */
export function NavExploreDropdown() {
  return (
    <NavDropdown
      label="Explore"
      markExplore
      items={NAV_EXPLORE_ITEMS.map((item, index) => ({
        id: `explore_${index + 1}`,
        label: item.label,
        href: item.href,
        sectionId: item.sectionId,
        enabled: true,
      }))}
    />
  )
}
