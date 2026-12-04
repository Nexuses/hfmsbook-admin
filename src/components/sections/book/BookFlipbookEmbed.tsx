import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

const MAGAZINE_EMBED_SRC = '/turnjs/samples/magazine/index.html?embed=1'

export type BookFlipbookHandle = {
  setPage: (page: number, animate?: boolean) => void
  isReady: () => boolean
  resize: () => void
}

type BookFlipbookEmbedProps = {
  pageImages?: Record<number, string>
  pageCount?: number
}

export const BookFlipbookEmbed = forwardRef<BookFlipbookHandle, BookFlipbookEmbedProps>(
  function BookFlipbookEmbed({ pageImages, pageCount }, ref) {
    const iframeRef = useRef<HTMLIFrameElement>(null)
    const readyRef = useRef(false)
    const pendingPageRef = useRef<{ page: number; animate: boolean } | null>(null)
    const pageImagesRef = useRef(pageImages)
    const pageCountRef = useRef(pageCount)

    pageImagesRef.current = pageImages
    pageCountRef.current = pageCount

    const postToFrame = (data: Record<string, unknown>) => {
      iframeRef.current?.contentWindow?.postMessage(data, '*')
    }

    const pushConfig = () => {
      postToFrame({
        type: 'hf-flipbook-configure',
        pages: pageImagesRef.current || {},
        pageCount: pageCountRef.current,
      })
    }

    const flushPendingPage = () => {
      if (!readyRef.current || !pendingPageRef.current) return
      const pending = pendingPageRef.current
      pendingPageRef.current = null
      postToFrame({ type: 'hf-flipbook-set-page', page: pending.page, animate: pending.animate })
    }

    useImperativeHandle(ref, () => ({
      setPage(page: number, animate = false) {
        if (!readyRef.current) {
          pendingPageRef.current = { page, animate }
          postToFrame({ type: 'hf-flipbook-ping' })
          return
        }
        pendingPageRef.current = null
        postToFrame({ type: 'hf-flipbook-set-page', page, animate })
      },
      isReady() {
        return readyRef.current
      },
      resize() {
        postToFrame({ type: 'hf-flipbook-resize' })
      },
    }))

    useEffect(() => {
      const onMessage = (event: MessageEvent) => {
        if (event.source !== iframeRef.current?.contentWindow) return

        if (event.data?.type === 'hf-flipbook-ready') {
          const wasReady = readyRef.current
          readyRef.current = true
          pushConfig()
          flushPendingPage()
          if (!wasReady) {
            window.dispatchEvent(new CustomEvent('hf-flipbook-ready'))
          }
        }

        if (event.data?.type === 'hf-flipbook-advance') {
          window.dispatchEvent(new CustomEvent('hf-flipbook-advance'))
        }
      }

      window.addEventListener('message', onMessage)
      return () => {
        window.removeEventListener('message', onMessage)
        readyRef.current = false
        pendingPageRef.current = null
      }
    }, [])

    useEffect(() => {
      if (!readyRef.current) return
      pushConfig()
    }, [pageImages, pageCount])

    return (
      <iframe
        ref={iframeRef}
        className="hf-flipbook-frame"
        src={MAGAZINE_EMBED_SRC}
        title="Humans First flipbook"
        onLoad={() => {
          postToFrame({ type: 'hf-flipbook-ping' })
          pushConfig()
        }}
      />
    )
  },
)
