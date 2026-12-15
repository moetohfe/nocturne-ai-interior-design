import { ContactShadows } from '@react-three/drei'
import { useMemo } from 'react'
import { useStore } from '../../state/store'
import { RoomShell } from '../Architecture'
import { Interactive } from '../Interactive'
import { useChoice, useRug, useTop } from '../materials'
import { LeatherSofa, LoungeChair, Plant, VelvetSofa } from '../models'
import { ArcLamp, Artwork, CoffeeTable, Rug } from '../props'
import { metalMaterial } from '../materials'

const C = 18

export function LivingRoom() {
  const sofaModel = useChoice('living.sofa', 'model')
  const plantVisible = useChoice('living.plant', 'visible') === 'show'
  const top = useTop('living.table')
  const rug = useRug('living.rug')
  const lampMetal = useMemo(() => metalMaterial('brass'), [])
  const shadowKey = useStore((s) => `${s.design['living.sofa'].model}-${s.design['living.plant'].visible}`)
  return (
    <group>
      <RoomShell id="living" center={C} backWindow={{ center: 1.9, width: 3.2, bottom: 0.55, top: 2.75 }} />
      <group position={[C, 0, 0]}>
        <Interactive id="living.rug" surface>
          <Rug material={rug} size={[3.8, 2.7]} position={[0, 0, -1.65]} />
        </Interactive>
        <Interactive id="living.sofa">
          {sofaModel === 'leather-sofa'
            ? <LeatherSofa objectId="living.sofa" position={[0, 0, -2.85]} scale={1.0} />
            : <VelvetSofa objectId="living.sofa" position={[0, 0, -2.75]} scale={1.18} />}
        </Interactive>
        <Interactive id="living.table">
          <CoffeeTable top={top} position={[0, 0, -1.25]} />
        </Interactive>
        <Interactive id="living.chair">
          <LoungeChair objectId="living.chair" position={[2.4, 0, -1.05]} rotation={[0, -0.95, 0]} scale={1.22} />
        </Interactive>
        {plantVisible && (
          <Interactive id="living.plant">
            <Plant position={[-3.0, 0, -3.6]} scale={1.9} />
          </Interactive>
        )}
        <ArcLamp metal={lampMetal} position={[-2.25, 0, -2.95]} rotation={[0, Math.PI, 0]} reach={1.3} height={1.95} />
        <Artwork seed={1} size={[1.1, 1.4]} position={[-5.88, 1.65, -1.7]} rotation={[0, Math.PI / 2, 0]} />
        <ContactShadows key={shadowKey} frames={1} position={[0, 0.013, -1.6]} scale={[9, 6]} opacity={0.55} blur={2.4} far={2.5} resolution={512} />
      </group>
    </group>
  )
}
