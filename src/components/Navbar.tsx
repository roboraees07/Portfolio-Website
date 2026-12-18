import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, m, useScroll, useSpring } from 'motion/react'
import { Menu, X } from 'lucide-react'
import { navItems, profile } from '../data/site'
import { scrollToSection } from '../utils/scroll'
import { ThemeToggle } from './ThemeToggle'

/** Highlights the section currently in the middle of the viewport. */
function useActiveSection(enabled: boolean) {
  const [active, setActive] = useState(navItems[0].id)

  useEffect(() => {
    if (!enabled) return
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id)
        })
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    navItems.forEach(({ id }) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [enabled])

  return active
}

export function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const onHome = pathname === '/'
  const active = useActiveSection(onHome)
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 })

  const goToSection = (id: string) => {
    setOpen(false)
    if (!onHome) {
      navigate('/')
      window.setTimeout(() => scrollToSection(id), 150)
    } else {
      scrollToSection(id)
    }
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-300"
      style={{
        background: scrolled || open
          ? 'color-mix(in srgb, var(--bg) 92%, transparent)'
          : 'transparent',
        backdropFilter: scrolled || open ? 'blur(12px)' : 'none',
        borderBottom: `1px solid ${scrolled ? 'var(--border)' : 'transparent'}`,
      }}
    >
      <nav className="section-container flex h-16 items-center justify-between" aria-label="Main">
        <Link
          to="/"
          className="font-display text-sm font-semibold tracking-tight sm:text-base"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <span className="gradient-text">{profile.shortName}</span>
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const isActive = onHome && active === item.id
            return (
              <li key={item.id} className="relative">
                <button
                  type="button"
                  onClick={() => goToSection(item.id)}
                  aria-current={isActive ? 'true' : undefined}
                  className="relative z-10 rounded-full px-3 py-2 text-sm font-medium transition-colors duration-200"
                  style={{ color: isActive ? 'var(--text)' : 'var(--text-muted)' }}
                >
                  {item.label}
                </button>
                {isActive && (
                  <m.span
                    layoutId="nav-active"
                    className="absolute inset-0 rounded-full"
                    style={{ background: 'var(--accent-soft)' }}
                    transition={{ type: 'spring', visualDuration: 0.3, bounce: 0.15 }}
                    aria-hidden="true"
                  />
                )}
              </li>
            )
          })}
        </ul>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border lg:hidden"
            style={{ borderColor: 'var(--border)' }}
            onClick={() => setOpen(!open)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      <m.div
        className="absolute inset-x-0 bottom-0 h-0.5 origin-left"
        style={{
          scaleX: progress,
          background: 'linear-gradient(90deg, var(--gradient-from), var(--gradient-to))',
        }}
        aria-hidden="true"
      />

      <AnimatePresence>
        {open && (
          <m.div
            id="mobile-menu"
            key="mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="border-t px-4 py-2 lg:hidden"
            style={{ borderColor: 'var(--border)', background: 'var(--bg-elevated)' }}
          >
            <ul className="flex flex-col">
              {navItems.map((item) => {
                const isActive = onHome && active === item.id
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={isActive ? 'true' : undefined}
                      className="flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm font-medium"
                      style={{
                        color: 'var(--text)',
                        fontWeight: isActive ? 600 : 500,
                        background: isActive ? 'var(--accent-soft)' : 'transparent',
                      }}
                      onClick={() => goToSection(item.id)}
                    >
                      {item.label}
                    </button>
                  </li>
                )
              })}
            </ul>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  )
}
