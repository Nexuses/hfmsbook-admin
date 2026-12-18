import type { AppProps } from 'next/app'
import Head from 'next/head'
import { AppShell } from '@/components/layout/AppShell'
import { ModalProvider } from '@/context/ModalContext'
import { SiteSettingsProvider } from '@/context/SiteSettingsContext'
import { SITE } from '@/data/site'
import '@/styles/styles.css'
import '@/styles/humans-first-1.css'
import '@/styles/mobile.css'
import '@/styles/wall-widget.css'
import '@/styles/book-page.css'
import '@/styles/about-vineet.css'
import '@/styles/contact.css'
import '@/styles/flipbook.css'
import '@/styles/book-flipbook.css'
import '@/styles/mosaic.css'
import '@/styles/city-events.css'
import '@/styles/cities-cards.css'
import '@/styles/lit-fests.css'
import '@/styles/author-hero.css'
import '@/styles/testimonials.css'
import '@/styles/scroll-reveal.css'
import '@/styles/faq-page.css'
import '@/styles/audiobook.css'
import '@/styles/event-recap.css'
import '@/styles/paris-page.css'
import '@/styles/admin.css'
import '@/styles/cms-admin.css'
import '@/styles/cms-editor.css'
import '@/styles/cms-buttons.css'
import '@/styles/cms-visual.css'
import '@/styles/community.css'

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ModalProvider>
      <SiteSettingsProvider>
        <Head>
          <title>{SITE.title}</title>
          <meta name="description" content={SITE.description} />
        </Head>
        <AppShell>
          <Component {...pageProps} />
        </AppShell>
      </SiteSettingsProvider>
    </ModalProvider>
  )
}
