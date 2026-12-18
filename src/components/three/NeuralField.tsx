import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { useReducedMotion } from 'motion/react'
import * as THREE from 'three'
import { useTheme } from '../../context/ThemeContext'
import { useInViewport } from '../../hooks/useInViewport'

type Pointer = MutableRefObject<{ x: number; y: number }>

const PALETTE = {
  dark: { node: '#7dd3fc', link: '#818cf8', pulse: '#e0f2fe' },
  light: { node: '#0284c7', link: '#6366f1', pulse: '#0369a1' },
}

/** Deterministic pseudo-random generator so the network looks the same on every visit. */
function seeded(seed: number) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

function buildNetwork(count: number) {
  const rand = seeded(11)
  const points: THREE.Vector3[] = []
  for (let i = 0; i < count; i++) {
    points.push(
      new THREE.Vector3((rand() - 0.5) * 10, (rand() - 0.5) * 6, (rand() - 0.5) * 4),
    )
  }

  const nodePositions = new Float32Array(count * 3)
  points.forEach((p, i) => p.toArray(nodePositions, i * 3))

  const edges: [number, number][] = []
  for (let i = 0; i < count; i++) {
    for (let j = i + 1; j < count; j++) {
      if (points[i].distanceTo(points[j]) < 1.55) edges.push([i, j])
    }
  }
  const linkPositions = new Float32Array(edges.length * 6)
  edges.forEach(([a, b], k) => {
    points[a].toArray(linkPositions, k * 6)
    points[b].toArray(linkPositions, k * 6 + 3)
  })

  return { points, edges, nodePositions, linkPositions }
}

const PULSES = 14

function Network({
  count,
  animate,
  pointer,
  colors,
}: {
  count: number
  animate: boolean
  pointer: Pointer
  colors: (typeof PALETTE)['dark']
}) {
  const group = useRef<THREE.Group>(null!)
  const pulseGeo = useRef<THREE.BufferGeometry>(null!)
  const { points, edges, nodePositions, linkPositions } = useMemo(
    () => buildNetwork(count),
    [count],
  )

  // Signals that travel along random edges, like activations flowing through a network.
  const pulses = useMemo(() => {
    const rand = seeded(29)
    return Array.from({ length: PULSES }, () => ({
      edge: Math.floor(rand() * edges.length),
      t: rand(),
      speed: 0.25 + rand() * 0.35,
    }))
  }, [edges.length])
  const pulsePositions = useMemo(() => new Float32Array(PULSES * 3), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, delta) => {
    const g = group.current
    const d = Math.min(delta, 0.05)
    if (animate) g.rotation.y += d * 0.035
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pointer.current.y * 0.18, 2.5, d)
    g.position.x = THREE.MathUtils.damp(g.position.x, pointer.current.x * 0.35, 2.5, d)

    if (!edges.length) return
    pulses.forEach((p, i) => {
      if (animate) {
        p.t += d * p.speed
        if (p.t > 1) {
          p.t = 0
          p.edge = (p.edge * 7 + 13) % edges.length
        }
      }
      const [a, b] = edges[p.edge]
      tmp.lerpVectors(points[a], points[b], p.t).toArray(pulsePositions, i * 3)
    })
    const attr = pulseGeo.current.getAttribute('position') as THREE.BufferAttribute
    attr.needsUpdate = true
  })

  return (
    <group ref={group}>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[linkPositions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={colors.link} transparent opacity={0.28} depthWrite={false} />
      </lineSegments>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[nodePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color={colors.node}
          size={0.075}
          sizeAttenuation
          transparent
          opacity={0.95}
          depthWrite={false}
        />
      </points>
      <points>
        <bufferGeometry ref={pulseGeo}>
          <bufferAttribute attach="attributes-position" args={[pulsePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color={colors.pulse}
          size={0.13}
          sizeAttenuation
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  )
}

/**
 * Decorative 3D neural-network field for the hero background.
 * Renders only while on screen, clamps DPR, and holds still under reduced motion.
 */
export default function NeuralField() {
  const wrapper = useRef<HTMLDivElement>(null)
  const inView = useInViewport(wrapper)
  const reduceMotion = useReducedMotion() ?? false
  const { theme } = useTheme()
  const pointer = useRef({ x: 0, y: 0 })
  const count = typeof window !== 'undefined' && window.innerWidth < 768 ? 70 : 130

  useEffect(() => {
    if (reduceMotion) return
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [reduceMotion])

  return (
    <div ref={wrapper} className="h-full w-full" aria-hidden="true">
      <Canvas
        dpr={[1, 2]}
        frameloop={inView && !reduceMotion ? 'always' : 'demand'}
        camera={{ position: [0, 0, 6.5], fov: 50 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        style={{ pointerEvents: 'none' }}
      >
        <Network
          count={count}
          animate={!reduceMotion}
          pointer={pointer}
          colors={PALETTE[theme]}
        />
      </Canvas>
    </div>
  )
}
