import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { X } from 'lucide-react'
import { RioAvatar } from './RioAvatar'

const RioChatPanel = lazy(() => import('./RioChatPanel'))

const TEASER_KEY = 'rio-teaser-seen'
const enabled = Boolean(import.meta.env.VITE_RIO_API_URL) || import.meta.env.DEV

/** Floating Rio button, a one-time greeting bubble, and the chat window. */
export function Rio() {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [teaser, setTeaser] = useState(false)
  const launcherRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!enabled || sessionStorage.getItem(TEASER_KEY)) return
    const id = setTimeout(() => setTeaser(true), 3500)
    return () => clearTimeout(id)
  }, [])

  const dismissTeaser = () => {
    setTeaser(false)
    sessionStorage.setItem(TEASER_KEY, '1')
  }

  const openChat = () => {
    dismissTeaser()
    setMounted(true)
    setOpen(true)
  }

  const closeChat = () => {
    setOpen(false)
    requestAnimationFrame(() => launcherRef.current?.focus())
  }

  if (!enabled) return null

  return (
    <>
      {!open && (
        <div className="fixed bottom-5 right-5 z-[60] flex items-end gap-3">
          <AnimatePresence>
            {teaser && (
              <m.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.97 }}
                className="relative mb-2 hidden max-w-[220px] rounded-2xl rounded-br-md border py-3 pl-4 pr-9 text-sm shadow-lg sm:block"
                style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
              >
                <button type="button" onClick={openChat} className="text-left">
                  <strong>Hi, I'm Rio!</strong> Raees's AI twin. Ask me anything about his work.
                </button>
                <button
                  type="button"
                  onClick={dismissTeaser}
                  className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full hover:bg-[var(--accent-soft)]"
                  aria-label="Dismiss"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </m.div>
            )}
          </AnimatePresence>
          <m.button
            ref={launcherRef}
            type="button"
            onClick={openChat}
            aria-label="Chat with Rio, Raees's AI twin"
            aria-expanded={open}
            aria-controls="rio-chat"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.95 }}
            className="h-16 w-16 overflow-hidden rounded-full border-2 shadow-lg"
            style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent)' }}
          >
            <RioAvatar emotion={teaser ? 'waving' : 'happy'} crop="head" className="h-full w-full" />
          </m.button>
        </div>
      )}
      {mounted && (
        <Suspense fallback={null}>
          <RioChatPanel open={open} onClose={closeChat} />
        </Suspense>
      )}
    </>
  )
}
