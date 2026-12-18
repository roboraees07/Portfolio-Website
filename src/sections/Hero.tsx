import { lazy, Suspense, useMemo } from 'react'
import { m, type Variants } from 'motion/react'
import { ArrowRight, GraduationCap, Sparkles } from 'lucide-react'
import { CvDownloadButton } from '../components/CvDownloadButton'
import { links, profile } from '../data/site'
import { scrollToSection } from '../utils/scroll'
import { hasWebGL } from '../utils/webgl'

const NeuralField = lazy(() => import('../components/three/NeuralField'))

const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
}
const rise: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
}

export function Hero() {
  const webgl = useMemo(() => hasWebGL(), [])

  return (
    <section id="home" className="relative overflow-hidden">
      {webgl && (
        <div
          className="hero-field pointer-events-none absolute inset-0 -z-0"
          aria-hidden="true"
        >
          <Suspense fallback={null}>
            <NeuralField />
          </Suspense>
        </div>
      )}
      <div className="section-container relative pb-16 pt-28 sm:pt-32">
      <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <m.div className="text-left" variants={stagger} initial="hidden" animate="show">
          <m.p
            variants={rise}
            className="mb-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {profile.status}
          </m.p>

          <m.h1
            variants={rise}
            className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {profile.name}
          </m.h1>
          <m.p variants={rise} className="mt-3 text-xl font-semibold sm:text-2xl">
            <span className="gradient-text">{profile.title}</span>
          </m.p>
          <m.p
            variants={rise}
            className="mt-6 max-w-xl text-base leading-relaxed sm:text-lg"
            style={{ color: 'var(--text-muted)' }}
          >
            {profile.tagline}
          </m.p>

          <m.div variants={rise} className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => scrollToSection('projects')}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition duration-200 hover:-translate-y-0.5 hover:shadow-xl"
              style={{
                background: 'linear-gradient(135deg, var(--gradient-from), var(--gradient-to))',
              }}
            >
              View Projects
              <ArrowRight className="h-4 w-4" />
            </button>
            <CvDownloadButton />
            <a
              href={links.scholar}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition duration-200 hover:-translate-y-0.5"
              style={{ borderColor: 'var(--border)', background: 'var(--bg-elevated)' }}
            >
              <GraduationCap className="h-4 w-4" />
              Google Scholar
            </a>
          </m.div>

          <m.div variants={rise} className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {profile.stats.map((stat) => (
              <div
                key={stat.label}
                className="glass-card rounded-2xl p-4 text-left transition duration-200 hover:-translate-y-0.5"
              >
                <p className="text-2xl font-bold gradient-text">{stat.value}</p>
                <p className="mt-1 text-xs leading-snug" style={{ color: 'var(--text-muted)' }}>
                  {stat.label}
                </p>
              </div>
            ))}
          </m.div>
        </m.div>

        <m.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
          className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div
            className="absolute -inset-4 rounded-3xl opacity-40 blur-2xl"
            style={{
              background:
                'linear-gradient(135deg, var(--gradient-from), var(--gradient-to))',
            }}
          />
          <div className="glass-card relative overflow-hidden rounded-3xl p-2">
            <img
              src={profile.portrait}
              alt={profile.name}
              className="aspect-[4/5] w-full rounded-2xl object-cover object-top"
              loading="eager"
            />
          </div>
        </m.div>
      </div>
      </div>
    </section>
  )
}
