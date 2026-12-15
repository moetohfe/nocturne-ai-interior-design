import type { ThreeElements } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { ROOM_DEPTH, ROOM_HEIGHT, ROOM_WIDTH, type RoomId } from '../data/rooms'
import { useStore, type LightPreset } from '../state/store'
import { Interactive } from './Interactive'
import { useFloor, useWall } from './materials'

type GroupProps = ThreeElements['group']

export interface Opening {
  /** Center along the wall, in the wall's local x. */
  center: number
  width: number
  bottom: number
  top: number
}

const THICKNESS = 0.2
const trim = new THREE.MeshStandardMaterial({ color: '#16110d', roughness: 0.5 })

/** A wall built from boxes around one optional opening (door or window). */
export function Wall({ length, height = ROOM_HEIGHT, opening, material, ...props }: GroupProps & {
  length: number; height?: number; opening?: Opening; material: THREE.Material
}) {
  const pieces = useMemo(() => {
    const half = length / 2
    if (!opening) return [{ x: 0, y: height / 2, w: length, h: height }]
    const left = opening.center - opening.width / 2
    const right = opening.center + opening.width / 2
    return [
      { x: (-half + left) / 2, y: height / 2, w: left + half, h: height },
      { x: (right + half) / 2, y: height / 2, w: half - right, h: height },
      { x: opening.center, y: (opening.top + height) / 2, w: opening.width, h: height - opening.top },
      ...(opening.bottom > 0 ? [{ x: opening.center, y: opening.bottom / 2, w: opening.width, h: opening.bottom }] : []),
    ].filter((p) => p.w > 0.001 && p.h > 0.001)
  }, [length, height, opening])
  return (
    <group {...props}>
      {pieces.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, 0]} material={material} receiveShadow castShadow>
          <boxGeometry args={[p.w, p.h, THICKNESS]} />
        </mesh>
      ))}
      <mesh position={[0, 0.05, THICKNESS / 2 + 0.006]} material={trim}>
        <boxGeometry args={[length, 0.1, 0.012]} />
      </mesh>
    </group>
  )
}

const WINDOW_GLOW: Record<LightPreset, { color: string; intensity: number }> = {
  day: { color: '#e9eef2', intensity: 2.4 },
  dusk: { color: '#ff9a52', intensity: 2.2 },
  night: { color: '#24314f', intensity: 0.9 },
}

/** Window frame and mullions plus a glowing "outside" panel that follows the lighting preset. */
export function WindowFrame({ opening, ...props }: GroupProps & { opening: Opening }) {
  const preset = useStore((s) => s.lighting.preset)
  const glow = WINDOW_GLOW[preset]
  const w = opening.width, h = opening.top - opening.bottom
  const cy = (opening.top + opening.bottom) / 2
  const bar = (x: number, y: number, bw: number, bh: number, key: string) => (
    <mesh key={key} position={[x, y, 0]} material={trim}>
      <boxGeometry args={[bw, bh, THICKNESS + 0.04]} />
    </mesh>
  )
  return (
    <group {...props}>
      <group position={[opening.center, 0, 0]}>
        {bar(0, opening.top, w + 0.08, 0.06, 't')}
        {bar(0, opening.bottom, w + 0.08, 0.06, 'b')}
        {bar(-w / 2, cy, 0.06, h, 'l')}
        {bar(w / 2, cy, 0.06, h, 'r')}
        {bar(0, cy, 0.035, h, 'm')}
        {bar(0, opening.bottom + h * 0.7, w, 0.03, 'x')}
        <mesh position={[0, cy, -0.9]}>
          <planeGeometry args={[w * 1.6, h * 1.6]} />
          <meshBasicMaterial color={glow.color} toneMapped={false} />
        </mesh>
        <mesh position={[0, cy, 0]}>
          <planeGeometry args={[w, h]} />
          <meshPhysicalMaterial color="#cfd8d6" transparent opacity={0.08} roughness={0.05} />
        </mesh>
      </group>
    </group>
  )
}

const ceilingMaterial = new THREE.MeshStandardMaterial({ color: '#2b241e', roughness: 0.95, side: THREE.DoubleSide })
const doorOpening: Opening = { center: -2.7, width: 2.6, bottom: 0, top: 2.75 }

/**
 * The shell of one room: floor, back wall (optionally with a window), west wall with a doorway,
 * optional east wall (last room), ceiling with a warm cove light. The front stays open toward the camera.
 */
export function RoomShell({ id, center, backWindow, eastWindow }: {
  id: RoomId; center: number; backWindow?: Opening; eastWindow?: Opening
}) {
  const wall = useWall(`${id}.walls`)
  const floor = useFloor(`${id}.floor`)
  const halfW = ROOM_WIDTH / 2, halfD = ROOM_DEPTH / 2
  return (
    <group position={[center, 0, 0]}>
      <Interactive id={`${id}.floor`} surface>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={floor} receiveShadow>
          <planeGeometry args={[ROOM_WIDTH, ROOM_DEPTH]} />
        </mesh>
      </Interactive>
      <Interactive id={`${id}.walls`} surface>
        <Wall length={ROOM_WIDTH} position={[0, 0, -halfD - THICKNESS / 2]} material={wall} opening={backWindow} />
        <Wall length={ROOM_DEPTH} position={[-halfW - THICKNESS / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={wall} opening={doorOpening} />
        {eastWindow && (
          <Wall length={ROOM_DEPTH} position={[halfW + THICKNESS / 2, 0, 0]} rotation={[0, -Math.PI / 2, 0]} material={wall} opening={eastWindow} />
        )}
      </Interactive>
      {backWindow && <WindowFrame opening={backWindow} position={[0, 0, -halfD - THICKNESS / 2]} />}
      {eastWindow && <WindowFrame opening={eastWindow} position={[halfW + THICKNESS / 2, 0, 0]} rotation={[0, -Math.PI / 2, 0]} />}
      <group position={[-halfW - THICKNESS / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[doorOpening.center, doorOpening.top + 0.04, 0]} material={trim}>
          <boxGeometry args={[doorOpening.width + 0.1, 0.08, THICKNESS + 0.04]} />
        </mesh>
      </group>
      <mesh position={[0, ROOM_HEIGHT, 0]} rotation={[Math.PI / 2, 0, 0]} material={ceilingMaterial} />
      {/* Shadow-only roof slab: a thick block that overlaps the wall tops, so low sunlight can't streak
          through the seam between a paper-thin ceiling and the walls. It never draws, only blocks light. */}
      <mesh position={[0, ROOM_HEIGHT + 0.2, 0]} castShadow>
        <boxGeometry args={[ROOM_WIDTH + 1.2, 0.4, ROOM_DEPTH + 1.2]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
      <CoveLight width={ROOM_WIDTH - 0.6} position={[0, ROOM_HEIGHT - 0.06, -halfD + 0.12]} />
    </group>
  )
}

function CoveLight({ width, ...props }: GroupProps & { width: number }) {
  const lampsOn = useStore((s) => s.lighting.lampsOn)
  const dimmer = useStore((s) => s.lighting.dimmer)
  return (
    <mesh {...props}>
      <boxGeometry args={[width, 0.02, 0.05]} />
      <meshStandardMaterial color="#000" emissive="#ffc58f" emissiveIntensity={lampsOn ? 1.2 + dimmer * 1.6 : 0.05} toneMapped={false} />
    </mesh>
  )
}
