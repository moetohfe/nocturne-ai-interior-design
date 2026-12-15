import { Html } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { useEffect, useRef, type ReactNode } from 'react'
import type { Group } from 'three'
import { objectById, ROOMS } from '../data/rooms'
import { useStore } from '../state/store'

/** id -> scene object, so the outline effect can target objects without re-rendering the scene graph. */
export const interactiveRegistry = new Map<string, Group>()

interface Props {
  id: string
  children: ReactNode
  /** Walls and floors are selectable but get no hotspot and a softer hover. */
  surface?: boolean
}

/** Makes part of the scene hoverable (outline), clickable (selects it for customization) and keyboard reachable (hotspot). */
export function Interactive({ id, children, surface = false }: Props) {
  const hovered = useStore((s) => s.hoveredId === id)
  const selected = useStore((s) => s.selectedId === id)
  const active = useStore((s) => s.phase === 'explore' && ROOMS[s.roomIndex].id === objectById(id)?.room)
  const { hover, select } = useStore.getState()
  const ref = useRef<Group>(null)

  useEffect(() => {
    const group = ref.current
    if (!group) return
    interactiveRegistry.set(id, group)
    return () => {
      if (interactiveRegistry.get(id) === group) interactiveRegistry.delete(id)
    }
  }, [id])

  useEffect(() => {
    if (!hovered) return
    document.body.style.cursor = 'pointer'
    return () => {
      document.body.style.cursor = ''
    }
  }, [hovered])

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    if (!active) return
    e.stopPropagation()
    hover(id)
  }
  const onOut = () => {
    if (useStore.getState().hoveredId === id) hover(null)
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!active) return
    e.stopPropagation()
    select(id)
  }

  return (
    <group ref={ref} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick} userData={{ surface }}>
      {children}
      {!surface && active && <Hotspot id={id} selected={selected} />}
    </group>
  )
}

function Hotspot({ id, selected }: { id: string; selected: boolean }) {
  const object = objectById(id)
  if (!object?.hotspot) return null
  return (
    <Html position={object.hotspot} center zIndexRange={[20, 0]}>
      <button
        type="button"
        className={`hotspot ${selected ? 'is-selected' : ''}`}
        aria-label={`Customize ${object.name}`}
        aria-pressed={selected}
        onClick={(e) => {
          e.stopPropagation()
          useStore.getState().select(id)
        }}
      >
        <span className="hotspot-label">{object.name}</span>
      </button>
    </Html>
  )
}
