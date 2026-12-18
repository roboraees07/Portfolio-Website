import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useReducedMotion } from 'motion/react'
import * as THREE from 'three'
import { skillGroups } from '../../data/site'
import { useTheme } from '../../context/ThemeContext'
import { useInViewport } from '../../hooks/useInViewport'

const RADIUS = 2.15

const SKILLS = skillGroups.flatMap((group, groupIndex) =>
  group.skills.map((label) => ({ label, groupIndex })),
)

/** Evenly spread points on a sphere (Fibonacci lattice). */
const BASE_POSITIONS = SKILLS.map((_, i) => {
  const n = SKILLS.length
  const y = 1 - (i / (n - 1)) * 2
  const r = Math.sqrt(1 - y * y)
  const theta = Math.PI * (3 - Math.sqrt(5)) * i
  return new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r).multiplyScalar(RADIUS)
})

function Globe({
  overlay,
  activeGroup,
  autoRotate,
  wire,
}: {
  overlay: RefObject<HTMLDivElement | null>
  activeGroup: number | null
  autoRotate: boolean
  wire: string
}) {
  const group = useRef<THREE.Group>(null!)
  const rotation = useRef({ x: -0.25, y: 0, dragging: false })
  const { camera, size, gl } = useThree()

  // Drag to rotate (mouse, pen, or a horizontal swipe; vertical swipes still scroll the page).
  useEffect(() => {
    const el = gl.domElement
    let lastX = 0
    let lastY = 0
    const down = (e: PointerEvent) => {
      rotation.current.dragging = true
      lastX = e.clientX
      lastY = e.clientY
      el.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      const r = rotation.current
      if (!r.dragging) return
      r.y += (e.clientX - lastX) * 0.008
      r.x = THREE.MathUtils.clamp(r.x + (e.clientY - lastY) * 0.006, -1.1, 1.1)
      lastX = e.clientX
      lastY = e.clientY
    }
    const up = () => {
      rotation.current.dragging = false
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
  }, [gl])

  // Pull the camera back on narrow screens so every label stays inside the frame.
  const getState = useThree((state) => state.get)
  useEffect(() => {
    const cam = getState().camera
    cam.position.z = size.width < 520 ? 7.8 : size.width < 900 ? 6.6 : 5.6
    cam.updateProjectionMatrix()
  }, [getState, size.width])
  const v = useMemo(() => new THREE.Vector3(), [])
  const dots = useMemo(() => {
    const arr = new Float32Array(BASE_POSITIONS.length * 3)
    BASE_POSITIONS.forEach((p, i) => p.toArray(arr, i * 3))
    return arr
  }, [])

  useFrame((_, delta) => {
    const d = Math.min(delta, 0.05)
    const rot = rotation.current
    if (autoRotate && !rot.dragging) rot.y += d * 0.18
    const g = group.current
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, rot.y, 6, d)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, rot.x, 6, d)
    g.updateMatrixWorld()

    // Project each skill onto the overlay so labels stay crisp, selectable DOM text.
    const labels = overlay.current?.children
    if (!labels) return
    BASE_POSITIONS.forEach((base, i) => {
      const el = labels[i] as HTMLElement | undefined
      if (!el) return
      v.copy(base).applyMatrix4(g.matrixWorld)
      const depth = (v.z + RADIUS) / (2 * RADIUS) // 0 = back, 1 = front
      v.project(camera)
      const x = (v.x * 0.5 + 0.5) * size.width
      const y = (-v.y * 0.5 + 0.5) * size.height
      const dimmed =
        activeGroup !== null && SKILLS[i].groupIndex !== activeGroup
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${(0.72 + depth * 0.38).toFixed(3)})`
      el.style.opacity = String(dimmed ? 0.12 : 0.22 + depth * 0.78)
      el.style.zIndex = String(Math.round(depth * 100))
    })
  })

  return (
    <group ref={group}>
      <mesh>
        <icosahedronGeometry args={[RADIUS * 0.98, 2]} />
        <meshBasicMaterial color={wire} wireframe transparent opacity={0.12} />
      </mesh>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dots, 3]} />
        </bufferGeometry>
        <pointsMaterial color={wire} size={0.07} sizeAttenuation transparent opacity={0.7} />
      </points>
    </group>
  )
}

/**
 * Interactive 3D sphere of skills. Decorative duplicate of the grouped skill list,
 * so it is hidden from assistive tech; drag (mouse, pen or horizontal swipe) rotates it.
 */
export default function SkillSphere({
  activeGroup,
  groupColors,
}: {
  activeGroup: number | null
  groupColors: string[]
}) {
  const wrapper = useRef<HTMLDivElement>(null)
  const inView = useInViewport(wrapper)
  const reduceMotion = useReducedMotion() ?? false
  const { theme } = useTheme()
  const overlay = useRef<HTMLDivElement>(null)

  return (
    <div
      ref={wrapper}
      aria-hidden="true"
      className="relative h-[360px] w-full cursor-grab select-none active:cursor-grabbing sm:h-[440px]"
      style={{ touchAction: 'pan-y' }}
    >
      <Canvas
        dpr={[1, 2]}
        frameloop={inView ? 'always' : 'never'}
        camera={{ position: [0, 0, 5.6], fov: 45 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
      >
        <Globe
          overlay={overlay}
          activeGroup={activeGroup}
          autoRotate={!reduceMotion}
          wire={theme === 'dark' ? '#38bdf8' : '#0284c7'}
        />
      </Canvas>
      <div ref={overlay} className="pointer-events-none absolute inset-0 overflow-hidden">
        {SKILLS.map((skill) => (
          <span
            key={skill.label}
            className="absolute left-0 top-0 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium sm:text-sm"
            style={{
              color: groupColors[skill.groupIndex],
              borderColor: 'var(--border)',
              background: 'color-mix(in srgb, var(--bg-elevated) 82%, transparent)',
              willChange: 'transform, opacity',
              opacity: 0,
            }}
          >
            {skill.label}
          </span>
        ))}
      </div>
    </div>
  )
}
