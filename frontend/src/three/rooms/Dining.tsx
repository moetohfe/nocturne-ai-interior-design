import { ContactShadows } from '@react-three/drei'
import { RoomShell } from '../Architecture'
import { Interactive } from '../Interactive'
import { useFabric, useMetal, useWood } from '../materials'
import { Plant, Vase } from '../models'
import { Artwork, DiningChair, DiningTable, Pendant, Sideboard } from '../props'
import { ROOM_HEIGHT } from '../../data/rooms'

const C = 30
const TABLE_Z = -1.4

export function DiningRoom() {
  const tableWood = useWood('dining.table')
  const sideboardWood = useWood('dining.sideboard')
  const fabric = useFabric('dining.chairs')
  const pendantMetal = useMetal('dining.pendants')
  return (
    <group>
      <RoomShell id="dining" center={C} backWindow={{ center: 0, width: 3.8, bottom: 0.6, top: 2.8 }} />
      <group position={[C, 0, 0]}>
        <Interactive id="dining.table">
          <DiningTable wood={tableWood} position={[0, 0, TABLE_Z]} />
          <Vase position={[0.25, 0.77, TABLE_Z]} scale={2.4} />
        </Interactive>
        <Interactive id="dining.chairs">
          {[-0.78, 0, 0.78].map((x) => (
            <group key={x}>
              <DiningChair fabric={fabric} wood={tableWood} position={[x, 0, TABLE_Z + 0.72]} rotation={[0, Math.PI, 0]} />
              <DiningChair fabric={fabric} wood={tableWood} position={[x, 0, TABLE_Z - 0.72]} />
            </group>
          ))}
        </Interactive>
        <Interactive id="dining.pendants">
          {[-0.75, 0, 0.75].map((x) => (
            <Pendant key={x} metal={pendantMetal} position={[x, ROOM_HEIGHT, TABLE_Z]} drop={1.22} />
          ))}
        </Interactive>
        <Interactive id="dining.sideboard">
          <Sideboard wood={sideboardWood} position={[-5.6, 0, -1.6]} rotation={[0, Math.PI / 2, 0]} />
        </Interactive>
        <Artwork seed={2} size={[1.2, 0.9]} position={[-5.88, 1.85, -1.6]} rotation={[0, Math.PI / 2, 0]} />
        <Plant position={[4.7, 0, -3.7]} scale={1.7} />
        <ContactShadows frames={1} position={[0, 0.013, -1.6]} scale={[11, 7]} opacity={0.5} blur={2.2} far={2.5} resolution={512} />
      </group>
    </group>
  )
}
