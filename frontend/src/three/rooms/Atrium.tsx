import { MeshReflectorMaterial } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useStore, type LightPreset } from '../../state/store'
import { Interactive } from '../Interactive'
import { useMetal, useWood } from '../materials'
import { LoungeChair } from '../models'
import { ArcLamp, LiveEdgeTable } from '../props'
import { travertineTexture } from '../textures'

const SUN: Record<LightPreset, [string, string]> = {
  day: ['#ffd9a8', '#f39a52'],
  dusk: ['#ffb26a', '#e0602a'],
  night: ['#e87a45', '#8f2e18'],
}

/** The big glowing disc behind the colonnade: a soft radial falloff in a tiny shader. */
function SunDisc() {
  const preset = useStore((s) => s.lighting.preset)
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { inner: { value: new THREE.Color() }, outer: { value: new THREE.Color() }, time: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform vec3 inner; uniform vec3 outer; uniform float time; varying vec2 vUv;
      void main(){
        float d = distance(vUv, vec2(0.5));
        float disc = smoothstep(0.5, 0.485, d);
        vec3 col = mix(inner, outer, smoothstep(0.0, 0.5, d + 0.03 * sin(vUv.y * 40.0 + time * 0.3)));
        gl_FragColor = vec4(col * 1.6, disc);
      }`,
    transparent: true,
    toneMapped: false,
  }), [])
  material.uniforms.inner.value.set(SUN[preset][0])
  material.uniforms.outer.value.set(SUN[preset][1])
  useFrame((_, delta) => {
    material.uniforms.time.value += delta
  })
  return (
    <mesh position={[0, 3.3, -7.4]} material={material}>
      <planeGeometry args={[7.2, 7.2]} />
    </mesh>
  )
}

/** A wall slab with an arched opening, extruded. */
function useArchGeometry(width = 2.2, height = 6.4, openingWidth = 1.36, springLine = 3.7, depth = 0.55) {
  return useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-width / 2, 0)
    shape.lineTo(width / 2, 0)
    shape.lineTo(width / 2, height)
    shape.lineTo(-width / 2, height)
    shape.closePath()
    const r = openingWidth / 2
    const hole = new THREE.Path()
    hole.moveTo(-r, 0)
    hole.lineTo(r, 0)
    hole.lineTo(r, springLine)
    hole.absarc(0, springLine, r, 0, Math.PI, false)
    hole.lineTo(-r, 0)
    shape.holes.push(hole)
    const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 40 })
    geometry.translate(0, 0, -depth / 2)
    return geometry
  }, [width, height, openingWidth, springLine, depth])
}

function Orb({ radius, ...props }: { radius: number; position: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = Math.sin(clock.elapsedTime * 0.6 + radius * 10) * 0.03
  })
  return (
    <group {...props}>
      <mesh ref={ref}>
        <sphereGeometry args={[radius, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#000" emissive="#ffb04e" emissiveIntensity={3.2} toneMapped={false} />
      </mesh>
    </group>
  )
}

export function Atrium() {
  const active = useStore((s) => s.roomIndex === 0 || s.phase !== 'explore')
  const quality = useStore((s) => s.quality)
  const arch = useArchGeometry()
  const sideArch = useArchGeometry(2.0, 6.0, 1.2, 3.4, 0.4)
  const chairsWood = useWood('atrium.table')
  const lampMetal = useMetal('atrium.lamp')
  const stone = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5a4b3d', map: travertineTexture(), roughness: 0.5 }), [])
  const shadowStone = useMemo(() => new THREE.MeshStandardMaterial({ color: '#241c16', roughness: 0.7 }), [])
  const archMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: '#17120f', roughness: 0.9 }), [])

  return (
    <group>
      {/* Polished dark floor. Reflections only render while the atrium is on screen. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[70, 50]} />
        {active ? (
          <MeshReflectorMaterial
            blur={[300, 80]}
            resolution={quality === 'high' ? 1024 : 256}
            mixBlur={1}
            mixStrength={1.8}
            roughness={0.9}
            depthScale={1.1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.3}
            color="#0d0a08"
            metalness={0.4}
            mirror={0.55}
          />
        ) : (
          <meshStandardMaterial color="#0d0a08" roughness={0.6} metalness={0.3} />
        )}
      </mesh>

      {/* Stepped plinth */}
      {[
        [4.4, 0.07],
        [3.85, 0.21],
        [3.3, 0.35],
      ].map(([radius, y], i) => (
        <mesh key={i} position={[0, y, 0]} material={i === 2 ? stone : shadowStone} receiveShadow castShadow>
          <cylinderGeometry args={[radius, radius + 0.03, 0.14, 96]} />
        </mesh>
      ))}

      {/* Colonnade against the sun */}
      <SunDisc />
      {[-4.4, -2.2, 0, 2.2, 4.4].map((x) => (
        <mesh key={x} geometry={arch} material={archMaterial} position={[x, 0, -5.2]} castShadow />
      ))}
      {[-7.4, 7.4].map((x) => (
        <mesh key={x} geometry={sideArch} material={archMaterial} position={[x, 0, -2.6]} rotation={[0, x < 0 ? 0.55 : -0.55, 0]} />
      ))}
      <mesh position={[0, 4, -9.5]}>
        <planeGeometry args={[40, 14]} />
        <meshStandardMaterial color="#0c0907" roughness={1} />
      </mesh>
      {/* Tall flanking walls frame the opening view and hide the house beyond. */}
      {[-10.5, 10.5].map((x) => (
        <mesh key={x} position={[x, 3.5, -3.9]} material={archMaterial}>
          <boxGeometry args={[1.2, 7, 16.2]} />
        </mesh>
      ))}

      {/* Furniture on the plinth */}
      <group position={[0, 0.42, 0]}>
        <Interactive id="atrium.chairs">
          <LoungeChair objectId="atrium.chairs" position={[-1.35, 0, 0.25]} rotation={[0, 0.42, 0]} scale={1.3} />
          <LoungeChair objectId="atrium.chairs" position={[1.35, 0, 0.25]} rotation={[0, -0.42, 0]} scale={1.3} />
        </Interactive>
        <Interactive id="atrium.table">
          <LiveEdgeTable wood={chairsWood} position={[0, 0, 0.5]} />
        </Interactive>
        <Interactive id="atrium.lamp">
          <ArcLamp metal={lampMetal} position={[1.75, 0, -1.25]} reach={1.55} height={2.0} />
        </Interactive>
      </group>

      <Orb radius={0.55} position={[-7.6, 0, 2.6]} />
      <Orb radius={0.38} position={[6.9, 0, 0.8]} />
    </group>
  )
}
