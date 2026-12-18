import { useEffect, useId, useRef, useState } from 'react'
import { m, useAnimate, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { EXPRESSIONS, type Emotion } from './emotions'

const C = {
  skin: '#e2ad87',
  skinShade: '#c68e69',
  skinDeep: '#b07a57',
  hair: '#1d140f',
  hairMid: '#2c1e16',
  hairLight: '#4a3324',
  brow: '#1a120d',
  suit: '#1e2a47',
  suitShade: '#141d33',
  suitLight: '#2a3a5f',
  shirt: '#f8fafc',
  shirtShade: '#dfe5ee',
  tie: '#14171f',
  iris: '#4a2d1c',
  lid: '#1c120c',
  mouth: '#5e2220',
  lipTop: '#a85e52',
  stubble: '#3b2a1f',
  lip: '#bf7466',
  blush: '#e48a80',
  flagGreen: '#01411c',
}

/** Almond eye outline centred on (cx, 96.5). */
const eyeShape = (cx: number) =>
  `M ${cx - 9} 96.5 Q ${cx} 88.5 ${cx + 9} 96.5 Q ${cx} 102.5 ${cx - 9} 96.5 Z`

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
      nodding: { y: [0, 3, 0, 3, 0] },
      grateful: { y: [0, 2.5, 0] },
      confused: { rotate: [0, 2, -1, 0] },
      shy: { x: [0, -2, 0] },
    }
    const move = moves[emotion]
    if (move) animate(scope.current, move, { duration: 0.7, ease: 'easeInOut' })
  }, [emotion, reduce, animate, scope])

  const mouthOpen = talking ? 2 + open * 7 : 0
  const { l, r, upper, lower } = e.mouth
  const top = upper - (talking ? open * 1.5 : 0)
  const bottom = lower + mouthOpen
  const mouthD = `M ${l[0]} ${l[1]} Q 100 ${top} ${r[0]} ${r[1]} Q 100 ${bottom} ${l[0]} ${l[1]} Z`
  // Upper lip with a cupid's bow, and a fuller lower lip, both following the mouth corners.
  const upperLipD = `M ${l[0]} ${l[1]} Q ${(l[0] + 100) / 2} ${top - 3.6} 97.5 ${top - 2.6} Q 100 ${top - 1.6} 102.5 ${top - 2.6} Q ${(r[0] + 100) / 2} ${top - 3.6} ${r[0]} ${r[1]} Q 100 ${top + 0.4} ${l[0]} ${l[1]} Z`
  const lowerLipD = `M ${l[0] + 1} ${l[1] + 0.4} Q 100 ${bottom + 4.6} ${r[0] - 1} ${r[1] + 0.4} Q 100 ${bottom - 0.2} ${l[0] + 1} ${l[1] + 0.4} Z`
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
        {/* Very light stubble: strongest along the jaw, fading toward the cheeks */}
        <linearGradient id={`${clipId}-stubble`} x1="0" y1="98" x2="0" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.stubble} stopOpacity="0" />
          <stop offset="0.45" stopColor={C.stubble} stopOpacity="0.14" />
          <stop offset="1" stopColor={C.stubble} stopOpacity="0.22" />
        </linearGradient>
        <radialGradient id={`${clipId}-skin`} cx="96" cy="88" r="62" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#eab994" />
          <stop offset="0.7" stopColor={C.skin} />
          <stop offset="1" stopColor={C.skinShade} />
        </radialGradient>
        <linearGradient id={`${clipId}-hair`} x1="80" y1="30" x2="120" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.hairLight} />
          <stop offset="0.45" stopColor={C.hairMid} />
          <stop offset="1" stopColor={C.hair} />
        </linearGradient>
        <pattern id={`${clipId}-dots`} width="4.5" height="4.5" patternUnits="userSpaceOnUse">
          <rect width="4.5" height="4.5" fill={C.tie} />
          <circle cx="2.25" cy="2.25" r="0.75" fill="#e5e7eb" />
        </pattern>
        {(['L', 'R'] as const).map((side) => (
          <clipPath key={side} id={`${clipId}-eye${side}`}>
            <path d={eyeShape(side === 'L' ? 84 : 116)} />
          </clipPath>
        ))}
      </defs>

      {/* Idle breathing */}
      <m.g
        animate={reduce ? undefined : { y: [0, -1.6, 0] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <g ref={scope} style={{ transformBox: 'view-box', transformOrigin: '100px 190px' }}>
          {/* Suit: navy jacket, white shirt, dotted tie, Pakistan flag pin */}
          <path d="M24 200 C26 171 52 156 100 153 C148 156 174 171 176 200 Z" fill={C.suit} />
          <path d="M100 153 C76 155 58 160 46 170 C58 163 78 159 100 158 Z" fill={C.suitLight} opacity="0.5" />
          {/* Shirt and collar */}
          <path d="M84 150 L116 150 L112 200 L88 200 Z" fill={C.shirt} />
          <path d="M86 148 L100 162 L93 168 L82 154 Z" fill={C.shirt} stroke={C.shirtShade} strokeWidth="0.8" />
          <path d="M114 148 L100 162 L107 168 L118 154 Z" fill={C.shirt} stroke={C.shirtShade} strokeWidth="0.8" />
          {/* Tie */}
          <path d="M95.5 161 L104.5 161 L103 168 L97 168 Z" fill={`url(#${clipId}-dots)`} />
          <path d="M97 168 L103 168 L107.5 196 L100 203 L92.5 196 Z" fill={`url(#${clipId}-dots)`} />
          {/* Lapels */}
          <path d="M82 154 L72 160 L86 176 L80 180 L96 200 L88 200 L64 166 Z" fill={C.suitShade} />
          <path d="M82 154 L93 170 L96 200 L86 200 L78 182 L84 176 L72 160 Z" fill={C.suitLight} />
          <path d="M118 154 L128 160 L114 176 L120 180 L104 200 L112 200 L136 166 Z" fill={C.suitShade} />
          <path d="M118 154 L107 170 L104 200 L114 200 L122 182 L116 176 L128 160 Z" fill={C.suitLight} />
          {/* Pakistan flag pin */}
          <g transform="translate(118 178) rotate(-8)">
            <rect x="0" y="0" width="9" height="6" rx="0.8" fill={C.flagGreen} stroke="#e5e7eb" strokeWidth="0.4" />
            <rect x="0" y="0" width="2.3" height="6" fill="#ffffff" />
            <circle cx="5.8" cy="3" r="1.7" fill="#ffffff" />
            <circle cx="6.4" cy="2.7" r="1.45" fill={C.flagGreen} />
            <circle cx="7.3" cy="2.2" r="0.45" fill="#ffffff" />
          </g>

          {/* Waving hand */}
          <m.g
            initial={false}
            animate={{ opacity: waving ? 1 : 0, y: waving ? 0 : 30 }}
            transition={spring}
          >
            <path d="M148 200 C150 182 157 166 165 151 L179 156 C173 171 169 187 169 200 Z" fill={C.suit} />
            <path d="M164 152 L180 157 L178 162 L162 157 Z" fill={C.shirt} />
            <m.g
              style={{ transformBox: 'view-box', transformOrigin: '172px 150px' }}
              animate={waving && !reduce ? { rotate: [0, 18, -8, 18, -8, 0] } : { rotate: 0 }}
              transition={{ duration: 1.4, ease: 'easeInOut' }}
            >
              <ellipse cx="172" cy="141" rx="9.5" ry="11" fill={C.skin} />
              <rect x="163.5" y="123" width="4.4" height="14" rx="2.2" fill={C.skin} />
              <rect x="168.3" y="120" width="4.4" height="16" rx="2.2" fill={C.skin} />
              <rect x="173.1" y="121" width="4.4" height="15" rx="2.2" fill={C.skin} />
              <rect x="177.6" y="125" width="4" height="12" rx="2" fill={C.skin} />
              <rect x="157" y="135" width="9" height="4.4" rx="2.2" fill={C.skin} transform="rotate(-30 161 137)" />
            </m.g>
          </m.g>

          {/* Neck */}
          <path d="M88 128 L112 128 L113 152 C107 157 93 157 87 152 Z" fill={C.skinShade} />
          <path d="M88 134 C94 142 106 142 112 134 L112 140 C106 146 94 146 88 140 Z" fill={C.skinDeep} opacity="0.55" />

          {/* Head follows the pointer, then tilts with the emotion */}
          <m.g style={{ rotate: headTurn, transformBox: 'view-box', transformOrigin: '100px 140px' }}>
            <m.g
              initial={false}
              animate={{ rotate: e.tilt }}
              transition={spring}
              style={{ transformBox: 'view-box', transformOrigin: '100px 140px' }}
            >
              {/* Ears */}
              <path d="M62 94 C54 90 52 102 55 110 C57 116 61 117 64 115 Z" fill={C.skin} />
              <path d="M138 94 C146 90 148 102 145 110 C143 116 139 117 136 115 Z" fill={C.skin} />
              <path d="M61 99 C57 99 57 108 60 111" stroke={C.skinShade} strokeWidth="1.6" fill="none" strokeLinecap="round" />
              <path d="M139 99 C143 99 143 108 140 111" stroke={C.skinShade} strokeWidth="1.6" fill="none" strokeLinecap="round" />

              {/* Face: oval with a defined jaw */}
              <path
                d="M100 48 C122 48 138 62 139 86 C140 102 137 115 132 125 C126 137 114 147 100 149 C86 147 74 137 68 125 C63 115 60 104 61 86 C62 62 78 48 100 48 Z"
                fill={`url(#${clipId}-skin)`}
              />

              {/* Light stubble along the jaw, fading out on the cheeks */}
              <path
                d="M62 96 C62 110 64 118 68 125 C74 137 86 147 100 149 C114 147 126 137 132 125 C136 118 138 110 138 96 C135 106 131 113 125 117 C118 120 110 118 100 118 C90 118 82 120 75 117 C69 113 65 106 62 96 Z"
                fill={`url(#${clipId}-stubble)`}
              />
              {/* Full, groomed moustache in the same tone as the stubble */}
              <path
                d="M80.5 126.5 C82 119.5 90 115 100 117.6 C110 115 118 119.5 119.5 126.5 C117 123.6 112.5 121.8 107 122 C103.6 122.2 101.6 123 100 123.8 C98.4 123 96.4 122.2 93 122 C87.5 121.8 83 123.6 80.5 126.5 Z"
                fill={C.stubble}
                opacity="0.62"
              />
              <path
                d="M84 124.2 C87 120 93 118.4 98.6 119.6 M101.4 119.6 C107 118.4 113 120 116 124.2"
                stroke={C.stubble}
                strokeWidth="0.8"
                fill="none"
                strokeLinecap="round"
                opacity="0.5"
              />

              {/* Mouth (morphs between expressions, flaps while talking) */}
              <m.path
                initial={false}
                animate={{ d: mouthD }}
                transition={spring}
                fill={C.mouth}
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

              {/* Lips */}
              <m.path initial={false} animate={{ d: upperLipD }} transition={spring} fill={C.lipTop} />
              <m.path initial={false} animate={{ d: lowerLipD }} transition={spring} fill={C.lip} />

              {/* Nose: soft shading only */}
              <path d="M102 98 C102.5 104 104 109 105 112" stroke={C.skinShade} strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.8" />
              <path d="M94.5 113 C97 115.5 103 115.5 105.5 113" stroke={C.skinDeep} strokeWidth="1.8" fill="none" strokeLinecap="round" />

              {/* Cheeks */}
              <m.ellipse cx="74" cy="108" rx="6.5" ry="3.5" fill={C.blush} initial={false} animate={{ opacity: e.blush * 0.8 }} />
              <m.ellipse cx="126" cy="108" rx="6.5" ry="3.5" fill={C.blush} initial={false} animate={{ opacity: e.blush * 0.8 }} />

              {/* Eyes: almond shaped with a defined upper lid */}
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
                      <path d={eyeShape(cx)} fill="#fbfaf8" />
                      <g clipPath={`url(#${clipId}-eye${side})`}>
                        <m.g initial={false} animate={{ x: e.gaze[0], y: e.gaze[1] }} transition={spring}>
                          <m.g style={{ x: eyeX, y: eyeY }}>
                            <circle cx={cx} cy="96.5" r="4.6" fill={C.iris} />
                            <circle cx={cx} cy="96.5" r="2.2" fill="#120a05" />
                            <circle cx={cx + 1.5} cy="95" r="1.1" fill="#ffffff" />
                          </m.g>
                        </m.g>
                      </g>
                      <path d={`M ${cx - 9} 96.5 Q ${cx} 88.5 ${cx + 9} 96.5`} stroke={C.lid} strokeWidth="2" fill="none" strokeLinecap="round" />
                    </m.g>
                  )
                })}
              </m.g>
              {/* Closed eye for a wink */}
              <m.path
                d="M107 97 Q116 101 125 97"
                stroke={C.lid}
                strokeWidth="2.4"
                fill="none"
                strokeLinecap="round"
                initial={false}
                animate={{ opacity: e.eyeR < 0.2 ? 1 : 0 }}
              />
              <m.g initial={false} animate={{ opacity: e.smilingEyes ? 1 : 0 }}>
                <path d="M76 98 Q84 91 92 98" stroke={C.lid} strokeWidth="2.6" fill="none" strokeLinecap="round" />
                <path d="M108 98 Q116 91 124 98" stroke={C.lid} strokeWidth="2.6" fill="none" strokeLinecap="round" />
              </m.g>

              {/* Eyebrows: thick and straight */}
              <m.path initial={false} animate={{ d: brow('L') }} transition={spring} stroke={C.brow} strokeWidth="5" strokeLinecap="round" fill="none" />
              <m.path initial={false} animate={{ d: brow('R') }} transition={spring} stroke={C.brow} strokeWidth="5" strokeLinecap="round" fill="none" />

              {/* Sunglasses for cool moments */}
              <m.g
                initial={false}
                animate={{ opacity: e.sunglasses ? 1 : 0, y: e.sunglasses ? 0 : -16 }}
                transition={spring}
              >
                <path d="M62 94 L74 93.5 M126 93.5 L138 94 M95 94 Q100 91.5 105 94" stroke="#0b0f19" strokeWidth="2" fill="none" strokeLinecap="round" />
                <rect x="72.5" y="88" width="23" height="15.5" rx="6" fill="#0b0f19" />
                <rect x="104.5" y="88" width="23" height="15.5" rx="6" fill="#0b0f19" />
                <path d="M77 92 L84 92 M109 92 L116 92" stroke="#94a3b8" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
              </m.g>

              {/* Hair: short sides, textured top swept up and to the side */}
              <path d="M61 98 C58 84 59 72 65 64 L70 70 C66 78 64 88 63.5 99 Z" fill={C.hair} opacity="0.9" />
              <path d="M139 98 C142 84 141 72 135 64 L130 70 C134 78 136 88 136.5 99 Z" fill={C.hair} opacity="0.9" />
              <path
                d="M63 80 C59 54 78 35 103 34 C127 33 144 49 138 80 C135 69 128 62 119 59 C108 56 98 60 89 58 C79 59 69 66 63 80 Z"
                fill={`url(#${clipId}-hair)`}
              />
              <path
                d="M74 60 C78 42 98 28 120 33 C133 36 141 46 140 58 C134 48 123 42 110 42 C97 42 85 49 74 60 Z"
                fill={C.hairLight}
                opacity="0.85"
              />
              <path d="M84 50 C94 40 110 36 124 40" stroke="#5c4130" strokeWidth="1.3" fill="none" strokeLinecap="round" opacity="0.8" />
              <path d="M80 56 C90 47 104 44 116 46" stroke="#5c4130" strokeWidth="1.1" fill="none" strokeLinecap="round" opacity="0.6" />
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

        {/* Question mark when confused */}
        <m.text
          x="152"
          y="62"
          fontSize="30"
          fontWeight="800"
          fontFamily="system-ui, sans-serif"
          fill="var(--accent, #0369a1)"
          style={own}
          initial={false}
          animate={e.question ? { opacity: 1, scale: 1, rotate: 12 } : { opacity: 0, scale: 0.4, rotate: 0 }}
          transition={spring}
        >
          ?
        </m.text>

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
