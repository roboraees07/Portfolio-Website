export const EMOTIONS = [
  'neutral', 'happy', 'excited', 'proud', 'thinking', 'laughing', 'curious', 'surprised', 'sympathetic', 'wink', 'waving',
  'grateful', 'confused', 'shy', 'cool', 'determined', 'nodding',
] as const

export type Emotion = (typeof EMOTIONS)[number]

type Brow = [number, number, number] // outer end y, arch control y, inner end y

export type Expression = {
  /** Mouth corners and lip control points; every shape uses the same path commands so they morph smoothly. */
  mouth: { l: [number, number]; r: [number, number]; upper: number; lower: number }
  teeth: boolean
  browL: Brow
  browR: Brow
  /** Eye openness: 1 = normal, 0.1 = closed. */
  eyeL: number
  eyeR: number
  /** Happy closed eyes (^ ^) instead of open eyes. */
  smilingEyes?: boolean
  /** Where the eyes look, in SVG units, added to cursor tracking. */
  gaze: [number, number]
  blush: number
  tilt: number
  /** Sunglasses slide down over the eyes. */
  sunglasses?: boolean
  /** A floating question mark. */
  question?: boolean
}

const base: Expression = {
  mouth: { l: [91, 130], r: [109, 130], upper: 131, lower: 134 },
  teeth: false,
  browL: [84, 80, 83],
  browR: [84, 80, 83],
  eyeL: 1,
  eyeR: 1,
  gaze: [0, 0],
  blush: 0,
  tilt: 0,
}

export const EXPRESSIONS: Record<Emotion, Expression> = {
  neutral: base,
  happy: {
    ...base,
    mouth: { l: [89, 128], r: [111, 128], upper: 131, lower: 137 },
    browL: [82, 77, 81],
    browR: [82, 77, 81],
    eyeL: 0.92,
    eyeR: 0.92,
    blush: 0.35,
  },
  excited: {
    ...base,
    mouth: { l: [87, 127], r: [113, 127], upper: 129, lower: 143 },
    teeth: true,
    browL: [77, 72, 76],
    browR: [77, 72, 76],
    eyeL: 1.15,
    eyeR: 1.15,
    blush: 0.45,
  },
  proud: {
    ...base,
    mouth: { l: [89, 129], r: [111, 127], upper: 131, lower: 137 },
    browL: [82, 78, 82],
    browR: [80, 76, 81],
    eyeL: 0.85,
    eyeR: 0.85,
    blush: 0.4,
    tilt: -3,
  },
  thinking: {
    ...base,
    mouth: { l: [94, 132], r: [107, 130], upper: 131, lower: 133 },
    browL: [84, 81, 83],
    browR: [78, 73, 78],
    eyeL: 0.85,
    eyeR: 0.9,
    gaze: [2.5, -3],
    tilt: -6,
  },
  laughing: {
    ...base,
    mouth: { l: [86, 126], r: [114, 126], upper: 128, lower: 145 },
    teeth: true,
    browL: [80, 74, 78],
    browR: [80, 74, 78],
    eyeL: 1,
    eyeR: 1,
    smilingEyes: true,
    blush: 0.6,
  },
  curious: {
    ...base,
    mouth: { l: [94, 131], r: [106, 131], upper: 129, lower: 136 },
    browL: [83, 80, 82],
    browR: [78, 73, 79],
    gaze: [-1.5, 0],
    tilt: 7,
  },
  surprised: {
    ...base,
    mouth: { l: [95, 129], r: [105, 129], upper: 124, lower: 141 },
    browL: [76, 69, 74],
    browR: [76, 69, 74],
    eyeL: 1.3,
    eyeR: 1.3,
  },
  sympathetic: {
    ...base,
    mouth: { l: [91, 132], r: [109, 132], upper: 131, lower: 134.5 },
    browL: [85, 80, 77],
    browR: [85, 80, 77],
    eyeL: 0.88,
    eyeR: 0.88,
    gaze: [0, 1.5],
    blush: 0.15,
    tilt: 5,
  },
  wink: {
    ...base,
    mouth: { l: [89, 129], r: [112, 126], upper: 130, lower: 137 },
    browL: [80, 76, 80],
    browR: [85, 83, 86],
    eyeR: 0.08,
    blush: 0.4,
    tilt: -4,
  },
  waving: {
    ...base,
    mouth: { l: [88, 127], r: [112, 127], upper: 129, lower: 140 },
    teeth: true,
    browL: [79, 74, 78],
    browR: [79, 74, 78],
    blush: 0.35,
    tilt: 4,
  },
  grateful: {
    ...base,
    mouth: { l: [89, 128], r: [111, 128], upper: 130.5, lower: 136 },
    browL: [83, 79, 81],
    browR: [83, 79, 81],
    smilingEyes: true,
    blush: 0.5,
  },
  confused: {
    ...base,
    mouth: { l: [92, 131.5], r: [108, 129], upper: 131, lower: 133.5 },
    browL: [80, 74, 79],
    browR: [86, 84, 84],
    eyeL: 1.1,
    eyeR: 0.85,
    gaze: [1.5, -1],
    tilt: 8,
    question: true,
  },
  shy: {
    ...base,
    mouth: { l: [93, 130], r: [107, 130], upper: 131, lower: 134.5 },
    browL: [84, 79, 80],
    browR: [84, 79, 80],
    eyeL: 0.8,
    eyeR: 0.8,
    gaze: [-2.6, 2],
    blush: 0.9,
    tilt: -5,
  },
  cool: {
    ...base,
    mouth: { l: [90, 129.5], r: [111, 127], upper: 130.5, lower: 134.5 },
    browL: [82, 79, 82],
    browR: [80, 77, 81],
    sunglasses: true,
    tilt: -3,
  },
  determined: {
    ...base,
    mouth: { l: [91, 130], r: [109, 130], upper: 131, lower: 134.5 },
    browL: [80, 80, 85],
    browR: [80, 80, 85],
    eyeL: 0.85,
    eyeR: 0.85,
  },
  nodding: {
    ...base,
    mouth: { l: [89, 128], r: [111, 128], upper: 130.5, lower: 137 },
    browL: [81, 77, 80],
    browR: [81, 77, 80],
    eyeL: 0.95,
    eyeR: 0.95,
    gaze: [0, 1],
    blush: 0.3,
  },
}

const TAG = new RegExp(`\\[(${EMOTIONS.join('|')})\\]\\s*`, 'gi')

/**
 * Splits a reply into visible text and the latest emotion tag it contains.
 * While streaming, a half-received tag at the end ("[exc") is hidden too.
 */
export function parseReply(raw: string, streaming = false): { text: string; emotion: Emotion | null } {
  let emotion: Emotion | null = null
  for (const match of raw.matchAll(TAG)) emotion = match[1].toLowerCase() as Emotion
  let text = raw.replace(TAG, '')
  if (streaming) text = text.replace(/\[[a-z]*$/i, '')
  return { text: text.trim(), emotion }
}
