/**
 * Real furniture models (glTF binary), optimized with gltf-transform (meshopt + WebP, 1024px).
 * Sources: Khronos glTF Sample Assets. Licenses and credits: see /models/CREDITS.md.
 */
import { useGLTF } from '@react-three/drei'
import type { ThreeElements } from '@react-three/fiber'
import { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFabric } from './materials'

export const MODEL_URLS = {
  chair: '/models/SheenChair.glb',
  velvetSofa: '/models/GlamVelvetSofa.glb',
  leatherSofa: '/models/SheenWoodLeatherSofa.glb',
  plant: '/models/DiffuseTransmissionPlant.glb',
  vase: '/models/GlassVaseFlowers.glb',
  damask: '/models/DamaskChair.glb',
} as const

type GroupProps = ThreeElements['group']

/** A per-instance copy of a model whose matching materials are replaced. */
function useInstance(url: string, replace: (mesh: THREE.Mesh) => THREE.Material | null) {
  const { scene } = useGLTF(url)
  const instance = useMemo(() => scene.clone(true), [scene])
  useLayoutEffect(() => {
    instance.traverse((child) => {
      const mesh = child as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true
      const next = replace(mesh)
      if (next) mesh.material = next
    })
  })
  return instance
}

const materialName = (mesh: THREE.Mesh) => (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material).name.toLowerCase()

export function LoungeChair({ objectId, ...props }: GroupProps & { objectId: string }) {
  const fabric = useFabric(objectId)
  const instance = useInstance(MODEL_URLS.chair, (mesh) => {
    const name = materialName(mesh)
    if (name.startsWith('label')) mesh.visible = false
    return name.startsWith('fabric') ? fabric : null
  })
  return <primitive object={instance} {...props} />
}

export function VelvetSofa({ objectId, ...props }: GroupProps & { objectId: string }) {
  const fabric = useFabric(objectId)
  const instance = useInstance(MODEL_URLS.velvetSofa, (mesh) => (mesh.name.toLowerCase().includes('fabric') ? fabric : null))
  return <primitive object={instance} {...props} />
}

export function LeatherSofa({ objectId, ...props }: GroupProps & { objectId: string }) {
  const fabric = useFabric(objectId)
  const instance = useInstance(MODEL_URLS.leatherSofa, (mesh) => (materialName(mesh) === 'brown' ? fabric : null))
  return <primitive object={instance} {...props} />
}

export function TuftedChair({ objectId, ...props }: GroupProps & { objectId: string }) {
  const fabric = useFabric(objectId)
  const instance = useInstance(MODEL_URLS.damask, (mesh) => {
    const name = materialName(mesh)
    if (name.startsWith('label')) mesh.visible = false
    return name.startsWith('fabric') ? fabric : null
  })
  return <primitive object={instance} {...props} />
}

export function Plant(props: GroupProps) {
  const instance = useInstance(MODEL_URLS.plant, () => null)
  return <primitive object={instance} {...props} />
}

const glass = new THREE.MeshPhysicalMaterial({ color: '#dfe6e3', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28, clearcoat: 1 })

export function Vase(props: GroupProps) {
  const instance = useInstance(MODEL_URLS.vase, (mesh) => (materialName(mesh).startsWith('glass') ? glass : null))
  return <primitive object={instance} {...props} />
}

/** Start downloading the furniture for the rooms behind the atrium once the opening has rendered. */
export function preloadHouseModels() {
  useGLTF.preload(MODEL_URLS.velvetSofa)
  useGLTF.preload(MODEL_URLS.leatherSofa)
  useGLTF.preload(MODEL_URLS.plant)
  useGLTF.preload(MODEL_URLS.vase)
  useGLTF.preload(MODEL_URLS.damask)
}
