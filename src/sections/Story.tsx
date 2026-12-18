import { lazy, Suspense, useMemo, useRef, type ReactNode } from 'react'
import { useReducedMotion } from 'motion/react'
import { ArrowRight, GraduationCap, Mail, Sparkles } from 'lucide-react'
import { CvDownloadButton } from '../components/CvDownloadButton'
import { RobotArmFallback } from '../components/RobotArmFallback'
import { Reveal } from '../components/Reveal'
import { useTheme } from '../context/ThemeContext'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { links, profile } from '../data/site'
import { scrollToSection } from '../utils/scroll'
import { hasWebGL } from '../utils/webgl'

const RobotArm = lazy(() => import('../components/three/RobotArm'))

function Stage({ children, first = false }: { children: ReactNode; first?: boolean }) {
  return (
    <div
      className={`flex flex-col justify-center py-12 lg:py-16 ${
        first ? 'min-h-[52svh] lg:min-h-[calc(100svh-4rem)]' : 'min-h-[78svh] lg:min-h-[100svh]'
      }`}
    >
      {children}
    </div>
  )
}

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
      {children}
    </p>
  )
}

function StageTitle({ children }: { children: ReactNode }) {
  return (
    <h2
      className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl"
      style={{ fontFamily: 'var(--font-display)' }}
    >
      {children}
    </h2>
  )
}

function StageText({ children }: { children: ReactNode }) {
  return (
    <p className="mt-5 max-w-xl text-base leading-relaxed sm:text-lg" style={{ color: 'var(--text-muted)' }}>
      {children}
    </p>
  )
}

const primaryButton =
  'inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full px-6 text-sm font-semibold text-white shadow-lg transition duration-200 hover:-translate-y-0.5 hover:shadow-xl sm:text-base'
const ctaBackground = { background: 'linear-gradient(135deg, var(--cta-from), var(--cta-to))' }
const secondaryButton =
  'inline-flex min-h-12 items-center gap-2 rounded-full border px-5 text-sm font-semibold transition duration-200 hover:-translate-y-0.5'

/**
 * Scroll story: a code-built robotic arm sits in a sticky canvas while five stages
 * scroll past it. Inside the lazy 3D chunk, GSAP ScrollTrigger (scrub 1) turns scroll
 * into a 0-1 progress value that poses the arm: three-quarter hero, side view, exploded view, back view, close.
 */
export function Story() {
  const section = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion() ?? false
  const phone = useMediaQuery('(max-width: 767px)')
  const { theme } = useTheme()
  const webgl = useMemo(() => hasWebGL(), [])

  return (
    <section id="home" ref={section} aria-label="Introduction" className="relative pt-16 lg:pt-0">
      <div className="section-container lg:grid lg:grid-cols-[1fr_1fr] lg:gap-12">
        {/* Sticky 3D stage. On phones it sits above the text with a solid backdrop,
            so copy scrolling underneath never crosses the object. */}
        <div
          className="sticky top-16 z-10 -mx-4 h-[40svh] px-4 sm:-mx-6 sm:px-6 lg:order-2 lg:mx-0 lg:h-[calc(100svh-4rem)] lg:px-0"
          style={{ background: phone ? 'var(--bg)' : 'transparent' }}
        >
          {webgl ? (
            <Suspense fallback={<RobotArmFallback />}>
              <RobotArm trigger={section} still={reduceMotion} lite={phone} theme={theme} />
            </Suspense>
          ) : (
            <RobotArmFallback />
          )}
        </div>

        <div className="relative z-0 lg:order-1">
          <Stage first>
            <Reveal>
              <p
                className="mb-5 inline-flex items-start gap-2 rounded-2xl px-3 py-1.5 text-xs font-medium sm:text-sm"
                style={{ background: 'var(--accent-soft)', color: 'var(--text)' }}
              >
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                {profile.status}
              </p>
              <div className="flex items-center gap-4">
                <img
                  src={profile.portrait}
                  alt=""
                  width={64}
                  height={64}
                  className="h-14 w-14 shrink-0 rounded-full border-2 object-cover object-top sm:h-16 sm:w-16"
                  style={{ borderColor: 'var(--accent)' }}
                  loading="eager"
                />
                <h1
                  className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {profile.name}
                </h1>
              </div>
              <p className="mt-4 text-xl font-semibold sm:text-2xl">
                <span className="gradient-text">{profile.title}</span>
              </p>
              <StageText>{profile.tagline}</StageText>
              <div className="mt-8 flex flex-wrap gap-3">
                <button type="button" onClick={() => scrollToSection('projects')} className={primaryButton} style={ctaBackground}>
                  View projects
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <CvDownloadButton />
                <a
                  href={links.scholar}
                  target="_blank"
                  rel="noreferrer"
                  className={secondaryButton}
                  style={{ borderColor: 'var(--border)', background: 'var(--bg-elevated)' }}
                >
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  Google Scholar
                </a>
              </div>
            </Reveal>
          </Stage>

          <Stage>
            <Reveal>
              <Eyebrow>Perception</Eyebrow>
              <StageTitle>Computer vision that works outside the lab.</StageTitle>
              <StageText>
                Segmentation, detection and pose estimation for precision agriculture, from weed
                localization to crop health and controlled-environment leaf analysis. My current MSc
                research advances YOLO-based pose and segmentation methods at Özyeğin University.
              </StageText>
            </Reveal>
          </Stage>

          <Stage>
            <Reveal>
              <Eyebrow>Systems</Eyebrow>
              <StageTitle>From sensor, to model, to motion.</StageTitle>
              <StageText>
                I take models off the notebook and onto hardware: federated and centralized training,
                deployment on NVIDIA Jetson and Raspberry Pi, and laser-guided automation.
              </StageText>
              <ul className="mt-6 space-y-3 text-sm sm:text-base">
                {[
                  ['Vision sensor', 'cameras and the perception models that read them'],
                  ['Edge AI compute', 'optimized inference on Jetson-class devices'],
                  ['Actuated joints', 'control that turns predictions into action'],
                ].map(([name, detail]) => (
                  <li key={name} className="flex gap-3">
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full" style={{ background: 'var(--accent)' }} aria-hidden="true" />
                    <span>
                      <strong className="font-semibold">{name}:</strong>{' '}
                      <span style={{ color: 'var(--text-muted)' }}>{detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </Stage>

          <Stage>
            <Reveal>
              <Eyebrow>Impact</Eyebrow>
              <StageTitle>Research, industry and teaching.</StageTitle>
              <StageText>
                Industry roles in vision-language models and RAG systems, HEC-funded smart agriculture
                at scale, and more than 500 students trained.
              </StageText>
              <dl className="mt-8 grid max-w-lg grid-cols-2 gap-x-8 gap-y-6">
                {profile.stats.map((stat) => (
                  <div key={stat.label} className="flex flex-col border-l-2 pl-4" style={{ borderColor: 'var(--accent)' }}>
                    <dt className="text-sm" style={{ color: 'var(--text-muted)' }}>
                      {stat.label}
                    </dt>
                    <dd
                      className="order-first text-3xl font-bold sm:text-4xl"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </Stage>

          <Stage>
            <Reveal>
              <Eyebrow>Next</Eyebrow>
              <StageTitle>Open to AI engineering roles and PhD research.</StageTitle>
              <StageText>
                If you are building perception, edge AI or applied ML systems, I would like to hear
                about it.
              </StageText>
              <div className="mt-8 flex flex-wrap gap-3">
                <button type="button" onClick={() => scrollToSection('contact')} className={primaryButton} style={ctaBackground}>
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Get in touch
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('about')}
                  className={secondaryButton}
                  style={{ borderColor: 'var(--border)', background: 'var(--bg-elevated)' }}
                >
                  More about me
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </Reveal>
          </Stage>
        </div>
      </div>
    </section>
  )
}
