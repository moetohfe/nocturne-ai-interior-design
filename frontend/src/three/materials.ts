import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { option } from '../data/catalog'
import { useStore } from '../state/store'
import {
  boucleNormal, concreteTexture, leatherNormal, marbleTexture, pileNormal, plankNormal, plankTexture, plasterNormal, plasterTexture,
  rugTexture, travertineTexture, weaveNormal, woodNormal, woodTexture,
} from './textures'

/** The current choice for one slot of one object. */
export function useChoice(objectId: string, slot: string): string {
  return useStore((s) => s.design[objectId]?.[slot])
}

function useDisposable<T extends THREE.Material>(material: T): T {
  useEffect(() => () => material.dispose(), [material])
  return material
}

export function fabricMaterial(colorId: string, finishId: string): THREE.MeshPhysicalMaterial {
  const color = new THREE.Color(option(colorId).hex)
  const finish = option(finishId)
  const material = new THREE.MeshPhysicalMaterial({
    color,
    roughness: finish.roughness ?? 0.9,
    sheen: finish.sheen ?? 0,
    sheenRoughness: finishId === 'velvet' ? 0.35 : 0.7,
    sheenColor: color.clone().lerp(new THREE.Color('#ffffff'), 0.35),
  })
  // Every finish gets a real normal map: weave for linen and velvet, loops for bouclé, grain for leather.
  // Velvet reads as smooth pile with sheen, so it gets no weave texture.
  material.normalMap = finishId === 'boucle' ? boucleNormal() : finishId === 'leather' ? leatherNormal() : finishId === 'linen' ? weaveNormal() : null
  material.normalScale.setScalar(finishId === 'boucle' ? 1 : finishId === 'velvet' ? 0.25 : finishId === 'leather' ? 0.35 : 0.6)
  if (finishId === 'leather') {
    material.clearcoat = 0.3
    material.clearcoatRoughness = 0.45
  }
  return material
}

export function useFabric(objectId: string) {
  const colorId = useChoice(objectId, 'color')
  const finishId = useChoice(objectId, 'finish') ?? 'linen'
  return useDisposable(useMemo(() => fabricMaterial(colorId, finishId), [colorId, finishId]))
}

export function useLinen(objectId: string) {
  const colorId = useChoice(objectId, 'color')
  return useDisposable(useMemo(() => fabricMaterial(colorId, 'linen'), [colorId]))
}

export function woodMaterial(optionId: string): THREE.MeshStandardMaterial {
  const o = option(optionId)
  return new THREE.MeshPhysicalMaterial({ color: o.hex, map: woodTexture(), normalMap: woodNormal(), normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: o.roughness ?? 0.55, clearcoat: 0.18, clearcoatRoughness: 0.35 })
}

export function useWood(objectId: string, slot = 'material') {
  const id = useChoice(objectId, slot)
  return useDisposable(useMemo(() => woodMaterial(id), [id]))
}

/** Stone or wood table tops. */
export function useTop(objectId: string) {
  const id = useChoice(objectId, 'material')
  return useDisposable(useMemo(() => {
    const o = option(id)
    if (o.kind === 'wood') return woodMaterial(id)
    const map = id === 'travertine' ? travertineTexture() : marbleTexture()
    return new THREE.MeshPhysicalMaterial({ color: o.hex, map, roughness: o.roughness ?? 0.3, clearcoat: id === 'travertine' ? 0 : 0.6, clearcoatRoughness: 0.2 })
  }, [id]))
}

export function metalMaterial(optionId: string): THREE.MeshStandardMaterial {
  const o = option(optionId)
  return new THREE.MeshStandardMaterial({ color: o.hex, roughness: o.roughness ?? 0.3, metalness: o.metalness ?? 1 })
}

export function useMetal(objectId: string) {
  const id = useChoice(objectId, 'material')
  return useDisposable(useMemo(() => metalMaterial(id), [id]))
}

export function useWall(objectId: string) {
  const id = useChoice(objectId, 'color')
  return useDisposable(useMemo(() => {
    const map = plasterTexture()
    return new THREE.MeshStandardMaterial({ color: option(id).hex, map, normalMap: plasterNormal(), normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.9 })
  }, [id]))
}

export function useFloor(objectId: string) {
  const id = useChoice(objectId, 'material')
  return useDisposable(useMemo(() => {
    const o = option(id)
    const base = id.includes('oak') || id.includes('walnut') ? plankTexture() : id.includes('travertine') ? travertineTexture() : concreteTexture()
    const map = base.clone()
    map.repeat.set(id.includes('travertine') ? 5 : 3, id.includes('travertine') ? 4 : 3)
    map.needsUpdate = true
    const planks = id.includes('oak') || id.includes('walnut')
    return new THREE.MeshPhysicalMaterial({ color: o.hex, map, roughness: o.roughness ?? 0.6,
      normalMap: planks ? plankNormal() : null, normalScale: new THREE.Vector2(0.35, 0.35),
      clearcoat: planks ? 0.25 : 0.1, clearcoatRoughness: 0.4 })
  }, [id]))
}

export function useRug(objectId: string) {
  const id = useChoice(objectId, 'color')
  return useDisposable(useMemo(() => new THREE.MeshStandardMaterial({ color: option(id).hex, map: rugTexture(), normalMap: pileNormal(), roughness: 1 }), [id]))
}

/** Approximate color of a black-body light source (Tanner Helland's fit), for the warmth slider. */
export function kelvinToColor(kelvin: number): THREE.Color {
  const t = kelvin / 100
  const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592)
  const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492)
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307
  const clamp = (v: number) => Math.max(0, Math.min(255, v)) / 255
  return new THREE.Color().setRGB(clamp(r), clamp(g), clamp(b), THREE.SRGBColorSpace)
}
