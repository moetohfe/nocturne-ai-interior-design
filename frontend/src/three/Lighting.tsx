import { Environment, Lightformer } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { ROOMS, type RoomLight } from '../data/rooms'
import { useStore, type LightPreset } from '../state/store'
import { kelvinToColor } from './materials'

interface PresetLook {
  window: string
  windowGain: number
  accentGain: number
  hemisphere: number
  environment: number
}

export const PRESETS: Record<LightPreset, PresetLook> = {
  day: { window: '#eef2f6', windowGain: 1.5, accentGain: 1.3, hemisphere: 0.85, environment: 0.75 },
  dusk: { window: '#ffa060', windowGain: 1.0, accentGain: 0.8, hemisphere: 0.32, environment: 0.45 },
  night: { window: '#4a5a8c', windowGain: 0.35, accentGain: 0.45, hemisphere: 0.12, environment: 0.25 },
}

const POOL = 3 // lights per room; two banks cross-fade between rooms so the light count never changes (no shader recompiles)

/**
 * Lights for the current room only. A fixed pool of 2 x 3 point lights is re-targeted and
 * cross-faded on every room change, which keeps per-pixel lighting cost constant.
 */
export function LightRig() {
  const lights = useRef<Array<THREE.PointLight | null>>([])
  const bank = useRef<{ active: 0 | 1; room: number[] }>({ active: 0, room: [0, 0] })
  const hemi = useRef<THREE.HemisphereLight>(null)
  const warm = new THREE.Color()

  useFrame((_, delta) => {
    const { roomIndex, lighting } = useStore.getState()
    const look = PRESETS[lighting.preset]
    const b = bank.current
    if (b.room[b.active] !== roomIndex) {
      b.active = b.active === 0 ? 1 : 0
      b.room[b.active] = roomIndex
    }
    const lampColor = kelvinToColor(lighting.warmth)
    const lampGain = lighting.lampsOn ? 0.15 + lighting.dimmer * 0.85 : 0
    for (let bankIndex = 0; bankIndex < 2; bankIndex++) {
      const room = ROOMS[b.room[bankIndex]]
      const fadeIn = bankIndex === b.active
      for (let i = 0; i < POOL; i++) {
        const light = lights.current[bankIndex * POOL + i]
        const spec: RoomLight | undefined = room.lights[i]
        if (!light) continue
        if (!spec) {
          light.intensity = 0
          continue
        }
        light.position.set(...spec.position)
        light.distance = spec.distance
        const target = !fadeIn ? 0
          : spec.kind === 'lamp' ? spec.intensity * lampGain
          : spec.kind === 'window' ? spec.intensity * look.windowGain
          : spec.intensity * look.accentGain
        light.color.copy(spec.kind === 'lamp' ? lampColor : spec.kind === 'window' ? warm.set(look.window) : warm.set('#ffdcb8'))
        light.intensity = THREE.MathUtils.damp(light.intensity, target, 2.2, delta)
      }
    }
    if (hemi.current) hemi.current.intensity = THREE.MathUtils.damp(hemi.current.intensity, look.hemisphere, 2, delta)
  })

  return (
    <>
      <hemisphereLight ref={hemi} args={['#ffe3c4', '#1a120c', 0.3]} />
      {Array.from({ length: POOL * 2 }, (_, i) => (
        <pointLight key={i} ref={(el) => { lights.current[i] = el }} intensity={0} decay={2} />
      ))}
    </>
  )
}

const SUN: Record<LightPreset, { color: string; intensity: number }> = {
  day: { color: '#fff1dc', intensity: 3.4 },
  dusk: { color: '#ff9b55', intensity: 2.8 },
  night: { color: '#6f80b8', intensity: 0.35 },
}
/** Where the sun sits for each room (relative to its center): outside the window, low and raking. */
const SUN_OFFSETS: Array<{ from: [number, number, number]; to: [number, number, number] }> = [
  { from: [1.5, 5.5, -15], to: [0, 0, 1] },        // atrium: behind the colonnade
  { from: [4.5, 4.3, -11], to: [1.2, 0, -0.5] },   // living: through the back window
  { from: [2.5, 4.3, -11], to: [0, 0, -0.8] },     // dining: through the back window
  { from: [12, 4.2, -2.6], to: [1.5, 0, -1.6] },   // bedroom: through the east window
]

/**
 * One shadow-casting sun that follows the visitor from room to room, so sunlight falls through
 * the actual window openings (walls and ceilings cast shadows) with soft PCF edges.
 */
export function Sun() {
  const light = useRef<THREE.DirectionalLight>(null)
  const quality = useStore((s) => s.quality)
  const goal = new THREE.Vector3()
  const aim = new THREE.Vector3()
  useFrame((_, delta) => {
    const l = light.current
    if (!l) return
    const { roomIndex, lighting } = useStore.getState()
    const room = ROOMS[roomIndex]
    const o = SUN_OFFSETS[roomIndex]
    goal.set(room.center + o.from[0], o.from[1], o.from[2])
    aim.set(room.center + o.to[0], o.to[1], o.to[2])
    l.position.lerp(goal, 1 - Math.exp(-2.5 * delta))
    l.target.position.lerp(aim, 1 - Math.exp(-2.5 * delta))
    l.target.updateMatrixWorld()
    const sun = SUN[lighting.preset]
    l.color.lerp(new THREE.Color(sun.color), 1 - Math.exp(-3 * delta))
    l.intensity = THREE.MathUtils.damp(l.intensity, sun.intensity, 3, delta)
  })
  const size = quality === 'high' ? 2048 : 1024
  return (
    <directionalLight
      ref={light}
      castShadow
      intensity={0}
      position={[1.5, 5.5, -15]}
      shadow-mapSize={[size, size]}
      shadow-bias={-0.0008}
      shadow-normalBias={0.06}
      shadow-radius={5}
      shadow-camera-left={-10}
      shadow-camera-right={10}
      shadow-camera-top={10}
      shadow-camera-bottom={-10}
      shadow-camera-near={1}
      shadow-camera-far={34}
    />
  )
}

/** Image-based lighting built from light panels, so no HDR file has to be downloaded. */
export function StudioEnvironment() {
  const preset = useStore((s) => s.lighting.preset)
  return (
    <Environment frames={1} resolution={128} environmentIntensity={PRESETS[preset].environment}>
      <Lightformer form="rect" intensity={2.2} color="#ffd2a4" scale={[12, 4, 1]} position={[0, 6, -6]} rotation-x={Math.PI / 2.4} />
      <Lightformer form="rect" intensity={1.1} color="#fff1e0" scale={[3, 10, 1]} position={[-8, 2, 2]} rotation-y={Math.PI / 2} />
      <Lightformer form="rect" intensity={0.8} color="#ffb37a" scale={[3, 10, 1]} position={[8, 2, -2]} rotation-y={-Math.PI / 2} />
      <Lightformer form="ring" intensity={1.6} color="#ff9a52" scale={4} position={[0, 3, -10]} />
    </Environment>
  )
}
