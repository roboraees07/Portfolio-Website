import { lazy, Suspense, useMemo, useState } from 'react'
import { SectionHeading } from '../components/SectionHeading'
import { Reveal } from '../components/Reveal'
import { skillGroups } from '../data/site'
import { useTheme } from '../context/ThemeContext'
import { hasWebGL } from '../utils/webgl'

const SkillSphere = lazy(() => import('../components/three/SkillSphere'))

/** One colour per skill group; each meets 4.5:1 against the card background in its theme. */
const GROUP_COLORS = {
  light: ['#0369a1', '#047857', '#b45309', '#be123c'],
  dark: ['#7dd3fc', '#6ee7b7', '#fcd34d', '#fda4af'],
}

export function Skills() {
  const { theme } = useTheme()
  const [activeGroup, setActiveGroup] = useState<number | null>(null)
  const webgl = useMemo(() => hasWebGL(), [])
  const colors = GROUP_COLORS[theme]

  return (
    <section id="skills" className="section-container py-16">
      <SectionHeading
        eyebrow="Toolkit"
        title="Technical Skills"
        subtitle="From federated learning and YOLO pipelines to agentic LLM production systems."
      />

      {webgl && (
        <Reveal className="glass-card mb-8 overflow-hidden rounded-3xl p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Drag to explore. Pick a group to highlight it.
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Highlight a skill group">
              {skillGroups.map((group, i) => {
                const pressed = activeGroup === i
                return (
                  <button
                    key={group.name}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => setActiveGroup(pressed ? null : i)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-colors duration-200 sm:text-sm"
                    style={{
                      borderColor: pressed ? colors[i] : 'var(--border)',
                      background: pressed ? 'var(--accent-soft)' : 'transparent',
                    }}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: colors[i] }}
                      aria-hidden="true"
                    />
                    {group.name}
                  </button>
                )
              })}
            </div>
          </div>
          <Suspense fallback={<div className="h-[360px] sm:h-[440px]" />}>
            <SkillSphere activeGroup={activeGroup} groupColors={colors} />
          </Suspense>
        </Reveal>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        {skillGroups.map((group, i) => (
          <Reveal
            key={group.name}
            delay={i * 0.06}
            className="glass-card rounded-2xl p-6 text-left transition-colors duration-200"
            style={{
              borderColor: activeGroup === i ? colors[i] : undefined,
            }}
          >
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: colors[i] }}
                aria-hidden="true"
              />
              {group.name}
            </h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {group.skills.map((skill) => (
                <li
                  key={skill}
                  className="rounded-lg border px-3 py-1.5 text-sm"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  {skill}
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
