import { ContactShadows } from '@react-three/drei'
import { useMemo } from 'react'
import * as THREE from 'three'
import { RoomShell } from '../Architecture'
import { Interactive } from '../Interactive'
import { useFabric, useLinen, useWood } from '../materials'
import { Plant, TuftedChair } from '../models'
import { Artwork, Bed, Bedding, Bench, Nightstand, Rug } from '../props'
import { rugTexture } from '../textures'

const C = 42

export function Bedroom() {
  const nightstandWood = useWood('bedroom.nightstands')
  const headboard = useFabric('bedroom.headboard')
  const bedding = useLinen('bedroom.bedding')
  const bench = useFabric('bedroom.bench')
  const rug = useMemo(() => new THREE.MeshStandardMaterial({ color: '#cbbb9d', map: rugTexture(), roughness: 1 }), [])
  return (
    <group>
      <RoomShell id="bedroom" center={C} eastWindow={{ center: -1.5, width: 2.8, bottom: 0.5, top: 2.75 }} />
      <group position={[C, 0, 0]}>
        <Rug material={rug} size={[3.6, 3.0]} position={[0, 0, -2.6]} />
        <Interactive id="bedroom.headboard">
          <Bed wood={nightstandWood} headboard={headboard} position={[0, 0, -3.25]} />
        </Interactive>
        <Interactive id="bedroom.bedding">
          <Bedding material={bedding} position={[0, 0, -3.25]} />
        </Interactive>
        <Interactive id="bedroom.nightstands">
          <Nightstand wood={nightstandWood} position={[-1.45, 0, -3.95]} />
          <Nightstand wood={nightstandWood} position={[1.45, 0, -3.95]} />
        </Interactive>
        <Interactive id="bedroom.bench">
          <Bench fabric={bench} wood={nightstandWood} position={[0, 0, -1.8]} />
          <TuftedChair objectId="bedroom.bench" position={[3.7, 0, -1.2]} rotation={[0, -0.75, 0]} scale={1.2} />
        </Interactive>
        <Artwork seed={3} size={[1.5, 0.85]} position={[0, 2.3, -4.48]} />
        <Plant position={[4.8, 0, -3.8]} scale={1.8} />
        <ContactShadows frames={1} position={[0, 0.013, -2.4]} scale={[9, 6]} opacity={0.5} blur={2.2} far={2.5} resolution={512} />
      </group>
    </group>
  )
}
