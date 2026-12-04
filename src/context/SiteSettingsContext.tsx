import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { buildDefaultSiteSettings, ensureNavDropdowns } from '@/lib/cms/siteSettingsDefaults'
import type { CmsSiteSettingsPublic } from '@/lib/cms/types'

const defaults = buildDefaultSiteSettings()

const defaultSettings: CmsSiteSettingsPublic = {
  navLinks: defaults.navLinks,
  footerLinks: defaults.footerLinks,
  socialLinks: defaults.socialLinks,
  communitySignup: defaults.communitySignup,
  updatedAt: new Date(0).toISOString(),
}

const SiteSettingsContext = createContext<CmsSiteSettingsPublic>(defaultSettings)

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<CmsSiteSettingsPublic>(defaultSettings)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const response = await fetch('/api/cms/settings/public')
        if (!response.ok) return
        const data = (await response.json()) as { settings?: CmsSiteSettingsPublic }
        if (!cancelled && data.settings) {
          setSettings({
            ...data.settings,
            navLinks: ensureNavDropdowns(data.settings.navLinks || []),
          })
        }
      } catch {
        // Keep static defaults.
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const value = useMemo(() => settings, [settings])
  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>
}

export function useSiteSettings() {
  return useContext(SiteSettingsContext)
}
