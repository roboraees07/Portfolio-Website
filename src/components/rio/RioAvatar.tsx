import { useEffect, useId, useRef, useState } from 'react'
import { m, useAnimate, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { EXPRESSIONS, type Emotion } from './emotions'

const C = {
  skin: '#d9a17b',
  skinShade: '#c2865e',
  hair: '#2a1b12',
  hairLight: '#43291a',
  beard: '#2e1f15',
  shirt: '#243179',
  shirtShade: '#1a2460',
  tie: '#f1f5f9',
  lanyard: '#cf3a2e',
  headset: '#1f2937',
  iris: '#5a3520',
  mouth: '#7d2424',
  lip: '#e9a58b',
  blush: '#e8737a',
}

const spring = { type: 'spring', stiffness: 260, damping: 22 } as const
/** Lets motion rotate/scale SVG parts around their own centre. */
const own = { transformBox: 'fill-box', transformOrigin: '50% 50%' } as const

type Props = {
  emotion: Emotion
  /** Animate the mouth as if speaking (while a reply streams in). */
  talking?: boolean
  /** Show the thought bubble (waiting for a reply). */
  pondering?: boolean
  /** "bust" shows head and shoulders; "head" crops closer for small buttons. */
  crop?: 'bust' | 'head'
  className?: string
}

/** Rio: a code-drawn cartoon of Raees that reacts with facial expressions. */
export function RioAvatar({ emotion, talking = false, pondering = false, crop = 'bust', className }: Props) {
  const e = EXPRESSIONS[emotion]
  const reduce = useReducedMotion()
  const clipId = useId()
  const svgRef = useRef<SVGSVGElement>(null)
  const [scope, animate] = useAnimate<SVGGElement>()
  const [blink, setBlink] = useState(false)
  const [open, setOpen] = useState(0)

  // Eyes and head follow the visitor's pointer a little.
  const lookX = useMotionValue(0)
  const lookY = useMotionValue(0)
  const turn = useMotionValue(0)
  const eyeX = useSpring(lookX, { stiffness: 120, damping: 18 })
  const eyeY = useSpring(lookY, { stiffness: 120, damping: 18 })
  const headTurn = useSpring(turn, { stiffness: 80, damping: 16 })

  useEffect(() => {
    if (reduce) return
    let frame = 0
    const onMove = (ev: PointerEvent) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const box = svgRef.current?.getBoundingClientRect()
        if (!box) return
        const dx = (ev.clientX - (box.left + box.width / 2)) / 400
        const dy = (ev.clientY - (box.top + box.height / 2)) / 400
        const clamp = (v: number) => Math.max(-1, Math.min(1, v))
        lookX.set(clamp(dx) * 2.6)
        lookY.set(clamp(dy) * 2)
        turn.set(clamp(dx) * 4)
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
    }
  }, [reduce, lookX, lookY, turn])

  // Natural blinking every few seconds.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const schedule = () => {
      timer = setTimeout(() => {
        setBlink(true)
        timer = setTimeout(() => {
          setBlink(false)
          schedule()
        }, 140)
      }, 2400 + Math.random() * 3200)
    }
    schedule()
    return () => clearTimeout(timer)
  }, [])

  // Mouth flaps while Rio "speaks".
  useEffect(() => {
    if (!talking) return
    const id = setInterval(() => setOpen(Math.random()), 110)
    return () => {
      clearInterval(id)
      setOpen(0)
    }
  }, [talking])

  // A whole-body reaction when the emotion changes.
  useEffect(() => {
    if (reduce || !scope.current) return
    const moves: Partial<Record<Emotion, Parameters<typeof animate>[1]>> = {
      excited: { y: [0, -7, 0, -4, 0] },
      laughing: { rotate: [0, -3, 3, -3, 3, 0], y: [0, -2, 0, -2, 0] },
      surprised: { y: [0, -9, 0] },
      waving: { y: [0, -4, 0] },
      proud: { y: [0, -3, 0] },
    }
    const move = moves[emotion]
    if (move) animate(scope.current, move, { duration: 0.7, ease: 'easeInOut' })
  }, [emotion, reduce, animate, scope])

  const mouthOpen = talking ? 2 + open * 7 : 0
  const { l, r, upper, lower } = e.mouth
  const mouthD = `M ${l[0]} ${l[1]} Q 100 ${upper - (talking ? open * 1.5 : 0)} ${r[0]} ${r[1]} Q 100 ${lower + mouthOpen} ${l[0]} ${l[1]} Z`
  const showTeeth = e.teeth || mouthOpen > 5
  const brow = (side: 'L' | 'R') => {
    const [outer, arch, inner] = side === 'L' ? e.browL : e.browR
    return side === 'L' ? `M 73 ${outer} Q 83 ${arch} 94 ${inner}` : `M 106 ${inner} Q 117 ${arch} 127 ${outer}`
  }
  const eyeScale = (v: number) => (blink ? 0.08 : v)
  const thinkingBubble = pondering || emotion === 'thinking'
  const sparkle = emotion === 'proud' || emotion === 'excited'
  const waving = emotion === 'waving'

  return (
    <svg
      ref={svgRef}
      viewBox={crop === 'head' ? '38 30 124 124' : '0 0 200 200'}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clipId}>
          <m.path initial={false} animate={{ d: mouthD }} transition={spring} />
        </clipPath>
      </defs>

      {/* Idle breathing */}
      <m.g
        animate={reduce ? undefined : { y: [0, -1.6, 0] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <g ref={scope} style={{ transformBox: 'view-box', transformOrigin: '100px 190px' }}>
          {/* Shoulders: navy shirt, white tie, red lanyard */}
          <path d="M26 200 C28 170 56 153 100 151 C144 153 172 170 174 200 Z" fill={C.shirt} />
          <path d="M100 151 C80 152 64 158 52 168 C62 160 80 156 100 156 Z" fill={C.shirtShade} opacity="0.6" />
          <path d="M86 149 L100 165 L114 149 L114 156 L100 172 L86 156 Z" fill={C.shirtShade} />
          <path d="M94 160 L106 160 L104 168 L96 168 Z" fill={C.tie} />
          <path d="M96 168 L104 168 L108 200 L92 200 Z" fill={C.tie} />
          <path d="M80 152 C84 170 88 186 91 200" stroke={C.lanyard} strokeWidth="5" fill="none" />
          <path d="M120 152 C116 170 112 186 109 200" stroke={C.lanyard} strokeWidth="5" fill="none" />

          {/* Waving hand */}
          <m.g
            initial={false}
            animate={{ opacity: waving ? 1 : 0, y: waving ? 0 : 30 }}
            transition={spring}
          >
            <path d="M150 200 C152 182 158 166 166 150 L178 154 C172 170 168 186 168 200 Z" fill={C.shirt} />
            <m.g
              style={{ transformBox: 'view-box', transformOrigin: '172px 150px' }}
              animate={waving && !reduce ? { rotate: [0, 18, -8, 18, -8, 0] } : { rotate: 0 }}
              transition={{ duration: 1.4, ease: 'easeInOut' }}
            >
              <ellipse cx="172" cy="140" rx="10" ry="12" fill={C.skin} />
              <rect x="163" y="122" width="4.5" height="14" rx="2.2" fill={C.skin} />
              <rect x="168" y="119" width="4.5" height="16" rx="2.2" fill={C.skin} />
              <rect x="173" y="120" width="4.5" height="15" rx="2.2" fill={C.skin} />
              <rect x="178" y="124" width="4" height="12" rx="2" fill={C.skin} />
              <rect x="157" y="134" width="9" height="4.5" rx="2.2" fill={C.skin} transform="rotate(-30 161 136)" />
            </m.g>
          </m.g>

          {/* Neck */}
          <path d="M86 126 L114 126 L114 152 C108 156 92 156 86 152 Z" fill={C.skinShade} />

          {/* Head follows the pointer, then tilts with the emotion */}
          <m.g style={{ rotate: headTurn, transformBox: 'view-box', transformOrigin: '100px 140px' }}>
            <m.g
              initial={false}
              animate={{ rotate: e.tilt }}
              transition={spring}
              style={{ transformBox: 'view-box', transformOrigin: '100px 140px' }}
            >
              {/* Ears */}
              <ellipse cx="57" cy="103" rx="8" ry="12" fill={C.skin} />
              <ellipse cx="143" cy="103" rx="8" ry="12" fill={C.skin} />
              <ellipse cx="58" cy="103" rx="4" ry="7" fill={C.skinShade} />
              <ellipse cx="142" cy="103" rx="4" ry="7" fill={C.skinShade} />

              {/* Face */}
              <ellipse cx="100" cy="99" rx="43" ry="50" fill={C.skin} />

              {/* Beard and moustache */}
              <path
                d="M57 94 C56 128 74 152 100 155 C126 152 144 128 143 94 C139 110 132 118 123 121 C114 115 86 115 77 121 C68 118 61 110 57 94 Z"
                fill={C.beard}
              />
              <path
                d="M80 122 C88 115 97 116 100 119 C103 116 112 115 120 122 C113 121 106 122 100 124 C94 122 87 121 80 122 Z"
                fill={C.beard}
              />

              {/* Mouth (morphs between expressions, flaps while talking) */}
              <m.path
                initial={false}
                animate={{ d: mouthD }}
                transition={spring}
                fill={C.mouth}
                stroke={C.lip}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <m.rect
                x="84"
                width="32"
                height="5"
                fill="#ffffff"
                clipPath={`url(#${clipId})`}
                initial={false}
                animate={{ y: Math.min(e.mouth.l[1], e.mouth.r[1]) - 1, opacity: showTeeth ? 1 : 0 }}
                transition={spring}
              />

              {/* Nose */}
              <path d="M100 98 C98 108 95 113 99 115 C102 116 105 115 106 112" stroke={C.skinShade} strokeWidth="2.4" fill="none" strokeLinecap="round" />

              {/* Cheeks */}
              <m.ellipse cx="73" cy="112" rx="7" ry="4" fill={C.blush} initial={false} animate={{ opacity: e.blush }} />
              <m.ellipse cx="127" cy="112" rx="7" ry="4" fill={C.blush} initial={false} animate={{ opacity: e.blush }} />

              {/* Eyes */}
              <m.g initial={false} animate={{ opacity: e.smilingEyes ? 0 : 1 }}>
                {(['L', 'R'] as const).map((side) => {
                  const cx = side === 'L' ? 84 : 116
                  return (
                    <m.g
                      key={side}
                      style={own}
                      initial={false}
                      animate={{ scaleY: eyeScale(side === 'L' ? e.eyeL : e.eyeR) }}
                      transition={{ duration: blink ? 0.06 : 0.2 }}
                    >
                      <ellipse cx={cx} cy="96" rx="8.5" ry="6.2" fill="#ffffff" />
                      <m.g initial={false} animate={{ x: e.gaze[0], y: e.gaze[1] }} transition={spring}>
                        <m.g style={{ x: eyeX, y: eyeY }}>
                          <circle cx={cx} cy="96" r="4.4" fill={C.iris} />
                          <circle cx={cx} cy="96" r="2.1" fill="#140b06" />
                          <circle cx={cx + 1.4} cy="94.6" r="1.1" fill="#ffffff" />
                        </m.g>
                      </m.g>
                    </m.g>
                  )
                })}
              </m.g>
              {/* Closed eye for a wink */}
              <m.path
                d="M108 97 Q116 101 124 97"
                stroke={C.hair}
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                initial={false}
                animate={{ opacity: e.eyeR < 0.2 ? 1 : 0 }}
              />
              <m.g initial={false} animate={{ opacity: e.smilingEyes ? 1 : 0 }}>
                <path d="M76 98 Q84 90 92 98" stroke={C.hair} strokeWidth="3" fill="none" strokeLinecap="round" />
                <path d="M108 98 Q116 90 124 98" stroke={C.hair} strokeWidth="3" fill="none" strokeLinecap="round" />
              </m.g>

              {/* Eyebrows */}
              <m.path initial={false} animate={{ d: brow('L') }} transition={spring} stroke={C.hair} strokeWidth="4.6" strokeLinecap="round" fill="none" />
              <m.path initial={false} animate={{ d: brow('R') }} transition={spring} stroke={C.hair} strokeWidth="4.6" strokeLinecap="round" fill="none" />

              {/* Hair: swept back with volume */}
              <path
                d="M54 100 C48 60 70 36 102 36 C136 35 154 60 146 100 C145 86 141 76 135 70 C121 61 88 59 70 67 C62 73 57 86 54 100 Z"
                fill={C.hair}
              />
              <path d="M66 68 C72 46 104 34 134 46 C118 43 95 48 80 60 C75 63 70 66 66 68 Z" fill={C.hairLight} />
              <path d="M58 92 C56 80 58 72 64 66 C62 76 61 84 62 94 Z" fill={C.hair} />
              <path d="M142 94 C143 84 142 76 136 69 C140 77 141 85 139 95 Z" fill={C.hair} />

              {/* Speaker headset */}
              <path d="M52 100 C50 118 66 132 84 131" stroke={C.headset} strokeWidth="2" fill="none" strokeLinecap="round" />
              <ellipse cx="85" cy="131" rx="4.6" ry="3.2" fill={C.headset} />
              <circle cx="53" cy="101" r="3.2" fill={C.headset} />
            </m.g>
          </m.g>
        </g>

        {/* Thought bubble */}
        <m.g initial={false} animate={{ opacity: thinkingBubble ? 1 : 0, scale: thinkingBubble ? 1 : 0.6 }} style={own}>
          {[
            [150, 56, 3.5],
            [160, 42, 5],
            [174, 26, 8],
          ].map(([cx, cy, rr], i) => (
            <m.circle
              key={i}
              cx={cx}
              cy={cy}
              r={rr}
              fill="var(--bg-elevated, #fff)"
              stroke="var(--border, #cbd5e1)"
              strokeWidth="1.5"
              animate={thinkingBubble && !reduce ? { opacity: [0.4, 1, 0.4] } : { opacity: 1 }}
              transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </m.g>

        {/* Sparkles for proud and excited moments */}
        {[
          [36, 56, 0],
          [164, 72, 0.15],
          [44, 140, 0.3],
        ].map(([x, y, delay], i) => (
          <m.path
            key={i}
            d={`M ${x} ${y - 7} L ${x + 2} ${y - 2} L ${x + 7} ${y} L ${x + 2} ${y + 2} L ${x} ${y + 7} L ${x - 2} ${y + 2} L ${x - 7} ${y} L ${x - 2} ${y - 2} Z`}
            fill="#fbbf24"
            style={own}
            initial={false}
            animate={sparkle ? { opacity: [0, 1, 0.8], scale: [0.2, 1.2, 1] } : { opacity: 0, scale: 0.2 }}
            transition={{ duration: 0.6, delay: sparkle ? delay : 0 }}
          />
        ))}
      </m.g>
    </svg>
  )
}
