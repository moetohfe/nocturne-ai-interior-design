/**
 * Procedurally modeled furniture and fixtures. Sizes are real-world meters.
 */
import { RoundedBox } from '@react-three/drei'
import type { ThreeElements } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { useStore } from '../state/store'
import { kelvinToColor, metalMaterial } from './materials'

type GroupProps = ThreeElements['group']

/** Emissive "bulb" material that follows the lighting controls (warmth, dimmer, on/off). */
export function useBulbMaterial(strength = 6) {
  const { warmth, dimmer, lampsOn } = useStore((s) => s.lighting)
  return useMemo(() => {
    const color = kelvinToColor(warmth)
    return new THREE.MeshStandardMaterial({
      color: '#1a1410',
      emissive: color,
      emissiveIntensity: lampsOn ? strength * (0.25 + dimmer * 0.75) : 0,
      toneMapped: false,
    })
  }, [warmth, dimmer, lampsOn, strength])
}

const black = metalMaterial('matte-black')

// ------------------------------------------------------------------ lamps
export function ArcLamp({ metal, reach = 1.45, height = 2.05, ...props }: GroupProps & { metal: THREE.Material; reach?: number; height?: number }) {
  const bulb = useBulbMaterial(9)
  const arc = useMemo(() => {
    const curve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(0, 0.05, 0),
      new THREE.Vector3(0, height * 0.9, 0),
      new THREE.Vector3(-reach * 0.35, height * 1.18, 0),
      new THREE.Vector3(-reach, height * 0.98, 0),
    )
    return new THREE.TubeGeometry(curve, 80, 0.013, 10, false)
  }, [reach, height])
  return (
    <group {...props}>
      <mesh castShadow position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.2, 0.22, 0.06, 48]} />
        <meshPhysicalMaterial color="#e9e3d9" roughness={0.25} clearcoat={0.6} />
      </mesh>
      <mesh geometry={arc} material={metal} castShadow />
      <group position={[-reach, height * 0.98 - 0.05, 0]}>
        <mesh material={metal} castShadow>
          <sphereGeometry args={[0.23, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <mesh position={[0, -0.02, 0]} rotation={[Math.PI, 0, 0]}>
          <sphereGeometry args={[0.215, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#2a2018" side={THREE.BackSide} emissive="#ffb878" emissiveIntensity={0.25} />
        </mesh>
        <mesh position={[0, -0.07, 0]} material={bulb}>
          <sphereGeometry args={[0.075, 32, 16]} />
        </mesh>
      </group>
    </group>
  )
}

export function Pendant({ metal, drop = 1.25, ...props }: GroupProps & { metal: THREE.Material; drop?: number }) {
  const bulb = useBulbMaterial(7)
  return (
    <group {...props}>
      <mesh position={[0, -drop / 2, 0]} material={black}>
        <cylinderGeometry args={[0.004, 0.004, drop, 6]} />
      </mesh>
      <group position={[0, -drop, 0]}>
        <mesh material={metal} castShadow>
          <sphereGeometry args={[0.2, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <mesh position={[0, -0.05, 0]} material={bulb}>
          <sphereGeometry args={[0.06, 24, 12]} />
        </mesh>
      </group>
    </group>
  )
}

export function TableLamp(props: GroupProps) {
  const bulb = useBulbMaterial(2.2)
  const base = useMemo(() => {
    const points = [[0, 0], [0.09, 0], [0.11, 0.05], [0.1, 0.16], [0.06, 0.26], [0.02, 0.3], [0, 0.3]].map(([x, y]) => new THREE.Vector2(x, y))
    return new THREE.LatheGeometry(points, 40)
  }, [])
  return (
    <group {...props}>
      <mesh geometry={base} castShadow>
        <meshPhysicalMaterial color="#d9cdb8" roughness={0.35} clearcoat={0.4} />
      </mesh>
      <mesh position={[0, 0.42, 0]} material={bulb}>
        <cylinderGeometry args={[0.13, 0.17, 0.22, 40, 1, true]} />
      </mesh>
    </group>
  )
}

// ------------------------------------------------------------------ tables
export function LiveEdgeTable({ wood, ...props }: GroupProps & { wood: THREE.Material }) {
  const top = useMemo(() => {
    const geometry = new THREE.CylinderGeometry(0.62, 0.62, 0.075, 72, 1)
    const position = geometry.attributes.position
    const v = new THREE.Vector3()
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i)
      const angle = Math.atan2(v.z, v.x)
      const radius = Math.hypot(v.x, v.z)
      if (radius > 0.01) {
        const wobble = 1 + Math.sin(angle * 3) * 0.05 + Math.sin(angle * 7 + 1.3) * 0.025 + Math.sin(angle * 13) * 0.01
        v.x *= wobble * 1.15
        v.z *= wobble * 0.95
      }
      position.setXYZ(i, v.x, v.y, v.z)
    }
    geometry.computeVertexNormals()
    return geometry
  }, [])
  return (
    <group {...props}>
      <mesh geometry={top} material={wood} position={[0, 0.4, 0]} castShadow receiveShadow />
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.4
        return (
          <mesh key={i} material={black} position={[Math.cos(a) * 0.32, 0.18, Math.sin(a) * 0.28]} rotation={[Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18]}>
            <cylinderGeometry args={[0.012, 0.012, 0.4, 8]} />
          </mesh>
        )
      })}
    </group>
  )
}

export function CoffeeTable({ top, ...props }: GroupProps & { top: THREE.Material }) {
  const slab = useMemo(() => {
    const profile = [[0, 0], [0.56, 0], [0.585, 0.01], [0.592, 0.03], [0.585, 0.05], [0.56, 0.058], [0, 0.058]].map(([x, y]) => new THREE.Vector2(x, y))
    return new THREE.LatheGeometry(profile, 96)
  }, [])
  const fluted = useMemo(() => {
    const geometry = new THREE.CylinderGeometry(0.27, 0.31, 0.33, 120, 1, false)
    const p = geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i)
      const a = Math.atan2(z, x)
      const r = Math.hypot(x, z)
      if (r > 0.05) {
        const k = 1 - Math.abs(Math.sin(a * 16)) * 0.035
        p.setX(i, x * k)
        p.setZ(i, z * k)
      }
    }
    geometry.computeVertexNormals()
    return geometry
  }, [])
  return (
    <group {...props}>
      <mesh geometry={slab} material={top} position={[0, 0.335, 0]} castShadow receiveShadow />
      <mesh geometry={fluted} material={black} position={[0, 0.17, 0]} castShadow receiveShadow />
    </group>
  )
}

export function DiningTable({ wood, ...props }: GroupProps & { wood: THREE.Material }) {
  return (
    <group {...props}>
      <RoundedBox args={[2.4, 0.06, 1.0]} radius={0.02} smoothness={3} material={wood} position={[0, 0.74, 0]} castShadow receiveShadow />
      {[-0.85, 0.85].map((x) => (
        <RoundedBox key={x} args={[0.08, 0.71, 0.78]} radius={0.015} material={wood} position={[x, 0.355, 0]} castShadow />
      ))}
    </group>
  )
}

export function DiningChair({ fabric, wood, ...props }: GroupProps & { fabric: THREE.Material; wood: THREE.Material }) {
  const back = useMemo(() => {
    const shape = new THREE.Shape()
    const r1 = 0.36, r2 = 0.405, span = 0.78
    shape.absarc(0, 0, r2, Math.PI / 2 - span / 2, Math.PI / 2 + span / 2, false)
    shape.absarc(0, 0, r1, Math.PI / 2 + span / 2, Math.PI / 2 - span / 2, true)
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 4, curveSegments: 32 })
    geometry.rotateX(-Math.PI / 2)
    geometry.translate(0, 0, 0.2)
    return geometry
  }, [])
  return (
    <group {...props}>
      <RoundedBox args={[0.47, 0.075, 0.45]} radius={0.035} smoothness={5} material={fabric} position={[0, 0.48, 0.01]} castShadow />
      <mesh geometry={back} material={fabric} position={[0, 0.62, -0.42]} castShadow />
      {[[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.19], [0.19, 0.19]].map(([x, z]) => (
        <mesh key={`${x}${z}`} material={wood} position={[x, 0.22, z]} rotation={[z < 0 ? 0.06 : -0.04, 0, x < 0 ? -0.03 : 0.03]} castShadow>
          <cylinderGeometry args={[0.019, 0.012, 0.45, 12]} />
        </mesh>
      ))}
      {[-0.18, 0.19].map((z) => (
        <mesh key={z} material={wood} position={[0, 0.12, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.008, 0.008, 0.38, 8]} />
        </mesh>
      ))}
    </group>
  )
}

export function Sideboard({ wood, ...props }: GroupProps & { wood: THREE.Material }) {
  return (
    <group {...props}>
      <RoundedBox args={[1.9, 0.62, 0.46]} radius={0.015} material={wood} position={[0, 0.47, 0]} castShadow receiveShadow />
      {[-0.475, 0, 0.475].map((x) => (
        <mesh key={x} position={[x, 0.47, 0.232]}>
          <boxGeometry args={[0.006, 0.58, 0.004]} />
          <meshStandardMaterial color="#120d0a" />
        </mesh>
      ))}
      {[[-0.85, -0.18], [0.85, -0.18], [-0.85, 0.18], [0.85, 0.18]].map(([x, z]) => (
        <mesh key={`${x}${z}`} material={black} position={[x, 0.08, z]}>
          <cylinderGeometry args={[0.015, 0.015, 0.16, 8]} />
        </mesh>
      ))}
      <Vessel position={[-0.5, 0.78, 0]} />
      <group position={[0.45, 0.78, 0]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, 0.02 + i * 0.035, 0]} rotation={[0, i * 0.12, 0]}>
            <boxGeometry args={[0.28, 0.03, 0.2]} />
            <meshStandardMaterial color={['#c9b79a', '#3b2c22', '#8a6a4a'][i]} roughness={0.8} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export function Vessel(props: GroupProps) {
  const geometry = useMemo(() => {
    const profile = [[0, 0], [0.07, 0], [0.11, 0.06], [0.12, 0.14], [0.08, 0.26], [0.05, 0.3], [0.055, 0.33]].map(([x, y]) => new THREE.Vector2(x, y))
    return new THREE.LatheGeometry(profile, 48)
  }, [])
  return (
    <mesh geometry={geometry} castShadow {...props}>
      <meshPhysicalMaterial color="#2c2620" roughness={0.55} clearcoat={0.3} side={THREE.DoubleSide} />
    </mesh>
  )
}

export function Rug({ material, size, ...props }: GroupProps & { material: THREE.Material; size: [number, number] }) {
  return (
    <group {...props}>
      <RoundedBox args={[size[0], 0.012, size[1]]} radius={0.005} material={material} position={[0, 0.006, 0]} receiveShadow />
    </group>
  )
}

// ------------------------------------------------------------------ bedroom
/** Duvet that drapes over the mattress edges with soft folds (a displaced, subdivided sheet). */
function useDrape(width: number, length: number, drop: number, seed: number) {
  return useMemo(() => {
    const geometry = new THREE.PlaneGeometry(width + drop * 2, length + drop, 96, 64)
    geometry.rotateX(-Math.PI / 2)
    const p = geometry.attributes.position
    const halfW = width / 2
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i)
      const over = Math.max(0, Math.abs(x) - halfW)               // past the side edge
      const overFoot = Math.max(0, z - (length / 2 - drop / 2))  // past the foot edge
      const hang = Math.min(drop, over + overFoot)
      const wrinkle = Math.sin(x * 9 + seed) * Math.sin(z * 4.3 + seed * 2) * 0.012 + Math.sin(z * 11 + x * 3) * 0.005
      const fold = hang > 0 ? Math.sin(z * 14 + seed) * 0.02 * (hang / drop) : 0
      const y = hang > 0 ? -hang * 0.95 : wrinkle + Math.cos((x / halfW) * Math.PI * 0.5) * 0.025
      p.setXYZ(i, Math.sign(x) * (Math.min(Math.abs(x), halfW) + over * 0.12 + fold), y, Math.min(z, length / 2 - drop / 2) + overFoot * 0.12)
    }
    geometry.computeVertexNormals()
    return geometry
  }, [width, length, drop, seed])
}

/** A real pillow shape: squared-off, plump middle, pinched seams. */
function usePillow(w: number, h: number, d: number) {
  return useMemo(() => {
    const geometry = new THREE.SphereGeometry(1, 40, 24)
    const p = geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
      const sx = Math.sign(x) * Math.pow(Math.abs(x), 0.45)
      const sz = Math.sign(z) * Math.pow(Math.abs(z), 0.45)
      const edge = Math.max(Math.abs(sx), Math.abs(sz))
      p.setXYZ(i, sx * w / 2, y * (h / 2) * (1 - Math.pow(edge, 6) * 0.85), sz * d / 2)
    }
    geometry.computeVertexNormals()
    return geometry
  }, [w, h, d])
}

export function Bed({ wood, headboard, ...props }: GroupProps & { wood: THREE.Material; headboard: THREE.Material }) {
  const mattress = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#f1ece2', roughness: 0.95, sheen: 0.4, sheenColor: '#ffffff' }), [])
  const channels = 9
  return (
    <group {...props}>
      {/* Plinth frame with a shadow gap */}
      <RoundedBox args={[1.98, 0.22, 2.18]} radius={0.025} material={wood} position={[0, 0.2, 0]} castShadow receiveShadow />
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[1.86, 0.1, 2.06]} />
        <meshStandardMaterial color="#0d0907" />
      </mesh>
      {/* Mattress with a piped edge */}
      <RoundedBox args={[1.82, 0.26, 2.02]} radius={0.09} smoothness={5} material={mattress} position={[0, 0.43, 0.02]} castShadow receiveShadow />
      <mesh position={[0, 0.51, 0.02]}>
        <boxGeometry args={[1.835, 0.012, 2.035]} />
        <meshStandardMaterial color="#d8cfbf" roughness={0.9} />
      </mesh>
      {/* Channel-tufted headboard */}
      <group position={[0, 0.98, -1.13]}>
        <RoundedBox args={[2.26, 1.34, 0.08]} radius={0.03} material={wood} position={[0, 0, -0.06]} castShadow />
        {Array.from({ length: channels }, (_, i) => (
          <RoundedBox key={i} args={[2.16 / channels - 0.008, 1.24, 0.13]} radius={0.06} smoothness={6} material={headboard}
            position={[-1.08 + (2.16 / channels) * (i + 0.5), 0, 0.02]} castShadow />
        ))}
      </group>
    </group>
  )
}

/** Layered bedding: draped duvet, folded-back sheet, throw blanket, euro shams, sleeping pillows, accent cushion. */
export function Bedding({ material, ...props }: GroupProps & { material: THREE.Material }) {
  const duvet = useDrape(1.86, 1.62, 0.3, 1.3)
  const throwBlanket = useDrape(1.92, 0.5, 0.34, 4.1)
  const euro = usePillow(0.66, 0.2, 0.62)
  const sleeping = usePillow(0.7, 0.17, 0.46)
  const accent = usePillow(0.5, 0.14, 0.3)
  const sheet = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#f4efe6', roughness: 0.95, sheen: 0.5, sheenColor: '#ffffff' }), [])
  const throwMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#8b6a4c', roughness: 1, sheen: 0.6, sheenColor: '#d9b48c' }), [])
  const accentMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#b0583a', roughness: 0.85, sheen: 0.8, sheenColor: '#f0a27c' }), [])
  return (
    <group {...props}>
      <mesh geometry={duvet} material={material} position={[0, 0.575, 0.33]} castShadow receiveShadow />
      <RoundedBox args={[1.84, 0.035, 0.32]} radius={0.015} smoothness={3} material={sheet} position={[0, 0.6, -0.42]} castShadow />
      <mesh geometry={throwBlanket} material={throwMat} position={[0, 0.605, 0.72]} castShadow />
      {[-0.46, 0.46].map((x) => (
        <mesh key={`e${x}`} geometry={euro} material={material} position={[x, 0.86, -0.84]} rotation={[-1.2, 0, 0]} castShadow />
      ))}
      {[-0.44, 0.44].map((x) => (
        <mesh key={`s${x}`} geometry={sleeping} material={sheet} position={[x, 0.73, -0.64]} rotation={[-0.75, 0, 0]} castShadow />
      ))}
      <mesh geometry={accent} material={accentMat} position={[0, 0.7, -0.46]} rotation={[-0.55, 0, 0]} castShadow />
    </group>
  )
}

export function Nightstand({ wood, ...props }: GroupProps & { wood: THREE.Material }) {
  return (
    <group {...props}>
      <RoundedBox args={[0.52, 0.48, 0.42]} radius={0.015} material={wood} position={[0, 0.3, 0]} castShadow />
      <mesh position={[0, 0.34, 0.212]}>
        <boxGeometry args={[0.44, 0.005, 0.004]} />
        <meshStandardMaterial color="#120d0a" />
      </mesh>
      {[[-0.22, -0.17], [0.22, -0.17], [-0.22, 0.17], [0.22, 0.17]].map(([x, z]) => (
        <mesh key={`${x}${z}`} material={black} position={[x, 0.03, z]}>
          <cylinderGeometry args={[0.012, 0.012, 0.06, 8]} />
        </mesh>
      ))}
      <TableLamp position={[0.05, 0.54, -0.02]} />
    </group>
  )
}

export function Bench({ fabric, wood, ...props }: GroupProps & { fabric: THREE.Material; wood: THREE.Material }) {
  return (
    <group {...props}>
      <RoundedBox args={[1.35, 0.14, 0.42]} radius={0.05} smoothness={4} material={fabric} position={[0, 0.44, 0]} castShadow />
      {[-0.55, 0.55].map((x) => (
        <RoundedBox key={x} args={[0.06, 0.38, 0.36]} radius={0.01} material={wood} position={[x, 0.19, 0]} castShadow />
      ))}
    </group>
  )
}

// ------------------------------------------------------------------ art
function useArtTexture(seed: number) {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 640
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = seed % 2 ? '#d9cbb2' : '#e4dccd'
    ctx.fillRect(0, 0, 512, 640)
    ctx.fillStyle = seed % 2 ? '#b0583a' : '#2b2622'
    ctx.beginPath()
    ctx.arc(256, seed % 2 ? 250 : 300, seed % 2 ? 150 : 120, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = seed % 2 ? '#2b2622' : '#a37a48'
    ctx.fillRect(0, seed % 2 ? 420 : 380, 512, 220)
    ctx.globalAlpha = 0.06
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? '#000' : '#fff'
      ctx.fillRect(Math.random() * 512, Math.random() * 640, 2, 2)
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [seed])
}

export function Artwork({ seed = 1, size = [1.0, 1.25], ...props }: GroupProps & { seed?: number; size?: [number, number] }) {
  const map = useArtTexture(seed)
  return (
    <group {...props}>
      <mesh castShadow>
        <boxGeometry args={[size[0] + 0.06, size[1] + 0.06, 0.04]} />
        <meshStandardMaterial color="#1a1512" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.021]}>
        <planeGeometry args={size} />
        <meshStandardMaterial map={map} roughness={0.9} />
      </mesh>
    </group>
  )
}
