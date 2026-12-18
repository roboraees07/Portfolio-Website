import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { useInViewport } from '../../hooks/useInViewport'

gsap.registerPlugin(ScrollTrigger, useGSAP)

type StoryProgress = { value: number }

type Pose = {
  yaw: number
  explode: number
  shoulder: number
  elbow: number
  wrist: number
  grip: number
}

/** One pose per story stage: 0%, 25%, 50%, 75%, 100% of the scroll. */
const POSES: Pose[] = [
  { yaw: -0.75, explode: 0, shoulder: 0.35, elbow: -0.95, wrist: -0.45, grip: 0.6 }, // three-quarter hero
  { yaw: -1.57, explode: 0, shoulder: 0.15, elbow: -1.2, wrist: -0.2, grip: 0.3 }, // side view
  { yaw: -0.45, explode: 1, shoulder: 0.25, elbow: -0.8, wrist: -0.3, grip: 1 }, // exploded
  { yaw: 2.64, explode: 0, shoulder: 0.45, elbow: -0.7, wrist: -0.6, grip: 0.2 }, // back view
  { yaw: -0.25, explode: 0, shoulder: 0.3, elbow: -1.0, wrist: -0.4, grip: 0.6 }, // centred close
]

const smooth = (t: number) => t * t * (3 - 2 * t)

function poseAt(p: number, out: Pose) {
  const scaled = THREE.MathUtils.clamp(p, 0, 1) * (POSES.length - 1)
  const i = Math.min(Math.floor(scaled), POSES.length - 2)
  const t = smooth(scaled - i)
  const a = POSES[i]
  const b = POSES[i + 1]
  for (const key of Object.keys(out) as (keyof Pose)[]) {
    out[key] = THREE.MathUtils.lerp(a[key], b[key], t)
  }
  return out
}

/** How far each part moves away from the body in the exploded view. */
const EXPLODE = {
  board: new THREE.Vector3(-1.15, 0.15, 0.55),
  upper: new THREE.Vector3(0.0, 0.25, 0),
  fore: new THREE.Vector3(0.3, 0.32, 0),
  camera: new THREE.Vector3(0.75, 0.25, 0.25),
  gripper: new THREE.Vector3(0.15, 0.4, 0),
}

const PART_LABELS = ['Vision sensor', 'Edge AI compute', 'Actuated joints'] as const

function softShadowTexture() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(0,0,0,0.55)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(canvas)
}

function Arm({
  progress,
  still,
  lite,
  accent,
  graphite,
  overlay,
}: {
  progress: RefObject<StoryProgress | null>
  still: boolean
  lite: boolean
  accent: string
  graphite: string
  overlay: RefObject<HTMLDivElement | null>
}) {
  const root = useRef<THREE.Group>(null!)
  const board = useRef<THREE.Group>(null!)
  const shoulder = useRef<THREE.Group>(null!)
  const upper = useRef<THREE.Group>(null!)
  const elbow = useRef<THREE.Group>(null!)
  const fore = useRef<THREE.Group>(null!)
  const wrist = useRef<THREE.Group>(null!)
  const camera = useRef<THREE.Group>(null!)
  const gripper = useRef<THREE.Group>(null!)
  const fingerL = useRef<THREE.Mesh>(null!)
  const fingerR = useRef<THREE.Mesh>(null!)
  const lean = useRef({ x: 0, y: 0 })
  const { size } = useThree()
  const getState = useThree((s) => s.get)

  const pose = useMemo<Pose>(() => ({ ...POSES[0] }), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])
  const shadow = useMemo(() => (lite ? null : softShadowTexture()), [lite])

  const mats = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: graphite, roughness: 0.78, metalness: 0.25 }),
      accent: new THREE.MeshStandardMaterial({
        color: accent,
        roughness: 0.4,
        metalness: 0.3,
        emissive: accent,
        emissiveIntensity: 0.25,
      }),
      lens: new THREE.MeshStandardMaterial({
        color: '#0b1220',
        roughness: 0.15,
        metalness: 0.6,
        emissive: accent,
        emissiveIntensity: 0.6,
      }),
    }),
    [accent, graphite],
  )

  useEffect(() => {
    if (still) return
    const onMove = (e: PointerEvent) => {
      lean.current.x = (e.clientX / window.innerWidth) * 2 - 1
      lean.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [still])

  // Fit the arm (including the exploded view) inside the canvas at any aspect ratio.
  useEffect(() => {
    const cam = getState().camera as THREE.PerspectiveCamera
    const aspect = size.width / Math.max(size.height, 1)
    const halfFov = THREE.MathUtils.degToRad(cam.fov / 2)
    const fitHeight = 2.6 / Math.tan(halfFov)
    const fitWidth = 1.9 / (Math.tan(halfFov) * aspect)
    cam.position.set(0, 0.45, Math.max(fitHeight, fitWidth) * 1.05)
    cam.updateProjectionMatrix()
  }, [getState, size.width, size.height])

  useFrame((state, delta) => {
    const d = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    poseAt(still ? 0 : progress.current?.value ?? 0, pose)

    const g = root.current
    const idleYaw = still ? 0 : Math.sin(t * 0.3) * 0.08
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, pose.yaw + idleYaw + lean.current.x * 0.25, 4, d)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, still ? 0 : lean.current.y * 0.08, 3, d)
    g.position.y = -1.85 + (still ? 0 : Math.sin(t * 0.8) * 0.06)

    shoulder.current.rotation.z = pose.shoulder
    elbow.current.rotation.z = pose.elbow
    wrist.current.rotation.z = pose.wrist
    const gap = 0.06 + pose.grip * 0.07
    fingerL.current.position.x = -gap
    fingerR.current.position.x = gap

    const e = pose.explode
    board.current.position.copy(EXPLODE.board).multiplyScalar(e).add(BOARD_BASE)
    upper.current.position.copy(EXPLODE.upper).multiplyScalar(e)
    fore.current.position.copy(EXPLODE.fore).multiplyScalar(e)
    camera.current.position.copy(EXPLODE.camera).multiplyScalar(e).add(CAMERA_BASE)
    gripper.current.position.copy(EXPLODE.gripper).multiplyScalar(e).add(GRIPPER_BASE)

    // Pin each label to its part; labels only appear in the exploded view.
    const labels = overlay.current?.children
    if (!labels) return
    const anchors = [camera.current, board.current, elbow.current]
    const cam = state.camera
    anchors.forEach((anchor, i) => {
      const el = labels[i] as HTMLElement | undefined
      if (!el) return
      anchor.getWorldPosition(tmp)
      tmp.project(cam)
      // Keep every label fully inside the canvas so it never spills past the screen edge.
      const x = THREE.MathUtils.clamp(
        (tmp.x * 0.5 + 0.5) * state.size.width,
        4,
        Math.max(4, state.size.width - el.offsetWidth - 4),
      )
      const y = THREE.MathUtils.clamp((-tmp.y * 0.5 + 0.5) * state.size.height, 12, state.size.height - 24)
      const visible = THREE.MathUtils.clamp((e - 0.35) / 0.5, 0, 1)
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      el.style.opacity = visible.toFixed(3)
    })
  })

  return (
    <group ref={root}>
      {/* Base with motor housing */}
      <mesh material={mats.body} position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.95, 1.05, 0.28, 40]} />
      </mesh>
      <mesh material={mats.accent} position={[0, 0.29, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.82, 0.025, 8, 48]} />
      </mesh>

      {/* Edge AI board */}
      <group ref={board}>
        <mesh material={mats.body}>
          <boxGeometry args={[0.75, 0.06, 0.5]} />
        </mesh>
        <mesh material={mats.accent} position={[0.08, 0.06, 0]}>
          <boxGeometry args={[0.26, 0.06, 0.26]} />
        </mesh>
        <mesh material={mats.body} position={[-0.22, 0.05, 0.12]}>
          <boxGeometry args={[0.16, 0.04, 0.12]} />
        </mesh>
      </group>

      {/* Turntable and pedestal */}
      <mesh material={mats.body} position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.32, 0.4, 0.65, 32]} />
      </mesh>

      <group ref={shoulder} position={[0, 1.0, 0]}>
        <mesh material={mats.body}>
          <sphereGeometry args={[0.3, 32, 16]} />
        </mesh>
        <mesh material={mats.accent} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.31, 0.03, 8, 40]} />
        </mesh>

        <group ref={upper}>
          <mesh material={mats.body} position={[0, 0.72, 0]}>
            <capsuleGeometry args={[0.16, 1.1, 6, 16]} />
          </mesh>

          <group ref={elbow} position={[0, 1.45, 0]}>
            <mesh material={mats.body}>
              <sphereGeometry args={[0.23, 28, 14]} />
            </mesh>
            <mesh material={mats.accent}>
              <torusGeometry args={[0.24, 0.025, 8, 36]} />
            </mesh>

            <group ref={fore}>
              <mesh material={mats.body} position={[0, 0.55, 0]}>
                <capsuleGeometry args={[0.12, 0.85, 6, 16]} />
              </mesh>

              <group ref={wrist} position={[0, 1.08, 0]}>
                <mesh material={mats.accent}>
                  <sphereGeometry args={[0.14, 24, 12]} />
                </mesh>

                {/* Camera module */}
                <group ref={camera}>
                  <mesh material={mats.body}>
                    <boxGeometry args={[0.3, 0.2, 0.24]} />
                  </mesh>
                  <mesh material={mats.lens} position={[0.17, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.07, 0.08, 0.08, 24]} />
                  </mesh>
                </group>

                {/* Gripper */}
                <group ref={gripper}>
                  <mesh material={mats.body}>
                    <boxGeometry args={[0.34, 0.1, 0.22]} />
                  </mesh>
                  <mesh ref={fingerL} material={mats.accent} position={[-0.1, 0.2, 0]}>
                    <boxGeometry args={[0.05, 0.3, 0.14]} />
                  </mesh>
                  <mesh ref={fingerR} material={mats.accent} position={[0.1, 0.2, 0]}>
                    <boxGeometry args={[0.05, 0.3, 0.14]} />
                  </mesh>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>

      {shadow && (
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.4, 3.4]} />
          <meshBasicMaterial map={shadow} transparent depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

const BOARD_BASE = new THREE.Vector3(0.55, 0.33, 0.55)
const CAMERA_BASE = new THREE.Vector3(0.12, 0.02, 0.24)
const GRIPPER_BASE = new THREE.Vector3(0, 0.18, 0)

/**
 * Code-built robotic arm for the scroll story. Low poly, three lights,
 * no textures or model files, pauses offscreen, and holds still under reduced motion.
 */
export default function RobotArm({
  trigger,
  still,
  lite,
  theme,
}: {
  trigger: RefObject<HTMLElement | null>
  still: boolean
  lite: boolean
  theme: 'light' | 'dark'
}) {
  const wrapper = useRef<HTMLDivElement>(null)
  const progress = useRef<StoryProgress>({ value: 0 })

  // Scroll through the story section drives the pose; scrub 1 smooths jumps between stages.
  useGSAP(
    () => {
      if (still || !trigger.current) return
      gsap.to(progress.current, {
        value: 1,
        ease: 'none',
        scrollTrigger: { trigger: trigger.current, start: 'top top', end: 'bottom bottom', scrub: 1 },
      })
    },
    { dependencies: [still, trigger], revertOnUpdate: true },
  )
  const overlay = useRef<HTMLDivElement>(null)
  const inView = useInViewport(wrapper)
  const accent = theme === 'dark' ? '#38bdf8' : '#0284c7'
  const graphite = theme === 'dark' ? '#454d5a' : '#3b414b'

  return (
    <div ref={wrapper} className="relative h-full w-full">
      <Canvas
        dpr={lite ? 1 : [1, 1.5]}
        frameloop={inView && !still ? 'always' : 'demand'}
        camera={{ position: [0, 0.45, 8.6], fov: 35 }}
        gl={{ alpha: true, antialias: !lite, powerPreference: 'low-power' }}
        aria-hidden="true"
      >
        <hemisphereLight args={['#e2e8f0', '#0b0f17', 0.7]} />
        <directionalLight position={[4, 6, 5]} intensity={1.7} />
        <directionalLight position={[-4, 3, -4]} intensity={2.4} color={accent} />
        <Arm
          progress={progress}
          still={still}
          lite={lite}
          accent={accent}
          graphite={graphite}
          overlay={overlay}
        />
      </Canvas>
      <div ref={overlay} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {PART_LABELS.map((label) => (
          <span
            key={label}
            className="absolute left-0 top-0 flex items-center gap-2 whitespace-nowrap text-xs font-semibold sm:text-sm"
            style={{ opacity: 0, color: 'var(--text)' }}
          >
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: 'var(--accent)' }} />
            <span
              className="rounded-full border px-2.5 py-1"
              style={{
                borderColor: 'var(--border)',
                background: 'color-mix(in srgb, var(--bg-elevated) 88%, transparent)',
              }}
            >
              {label}
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}
