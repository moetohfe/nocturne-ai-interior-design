import { PerformanceMonitor, useProgress } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, Outline, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { Suspense, useEffect, useMemo } from 'react'
import { PCFShadowMap, type Mesh, type Object3D } from 'three'
import { ROOMS, objectById } from '../data/rooms'
import { interactiveRegistry } from './Interactive'
import { useStore } from '../state/store'
import { CameraRig, INTRO_START } from './CameraRig'
import { LightRig, StudioEnvironment, Sun } from './Lighting'
import { preloadHouseModels } from './models'
import { Atrium } from './rooms/Atrium'
import { Bedroom } from './rooms/Bedroom'
import { DiningRoom } from './rooms/Dining'
import { LivingRoom } from './rooms/Living'

/** Flips the app from "loading" to "intro" once the atrium (the first Suspense boundary) has rendered. */
/** Mirrors asset-loading progress into the app store for the loading curtain (lives outside the Canvas suspense). */
function ProgressBridge() {
  const progress = useProgress((s) => s.progress)
  useEffect(() => useStore.getState().setLoadProgress(progress), [progress])
  return null
}

/** Test hook (only with ?debug in the URL): exposes camera/renderer state for automated browser tests. */
function DebugHandle() {
  const get = useThree((s) => s.get)
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('debug')) return
    ;(window as unknown as Record<string, unknown>).__nocturne = { three: get, store: useStore }
  }, [get])
  return null
}

function ReadySignal() {
  const active = useProgress((s) => s.active)
  useEffect(() => {
    if (active) return
    const timer = window.setTimeout(() => {
      if (useStore.getState().phase === 'loading') useStore.getState().setPhase('intro')
      preloadHouseModels()
    }, 250)
    return () => window.clearTimeout(timer)
  }, [active])
  return null
}

/** The house rooms mount after the opening so the first frame arrives quickly. */
function HouseRooms() {
  const show = useStore((s) => s.phase !== 'loading')
  if (!show) return null
  return (
    <>
      <Suspense fallback={null}><LivingRoom /></Suspense>
      <Suspense fallback={null}><DiningRoom /></Suspense>
      <Suspense fallback={null}><Bedroom /></Suspense>
    </>
  )
}

/** Objects to outline: the selected piece, plus the hovered one (walls and floors only when selected). */
function useOutlineSelection(): Object3D[] {
  const hoveredId = useStore((s) => s.hoveredId)
  const selectedId = useStore((s) => s.selectedId)
  const room = useStore((s) => (s.phase === 'explore' ? ROOMS[s.roomIndex].id : null))
  const design = useStore((s) => s.design) // swapped models (e.g. sofa) bring new meshes
  return useMemo(() => {
    const ids = [selectedId, hoveredId].filter((id, i): id is string => Boolean(id) && objectById(id!)?.room === room
      && (i === 0 || !interactiveRegistry.get(id!)?.userData.surface))
    // The outline effect tags exactly the objects it is given, so hand it the meshes, not their parent groups.
    const meshes: Object3D[] = []
    for (const id of new Set(ids)) interactiveRegistry.get(id)?.traverse((o) => { if ((o as Mesh).isMesh) meshes.push(o) })
    return meshes
  }, [hoveredId, selectedId, room, design])
}

function Effects() {
  const quality = useStore((s) => s.quality)
  const selection = useOutlineSelection()
  return (
    <EffectComposer autoClear={false} multisampling={quality === 'high' ? 4 : 0}>
      <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.92} luminanceSmoothing={0.25} />
      <Outline selection={selection} blur edgeStrength={2.6} visibleEdgeColor={0xf2e4cc} hiddenEdgeColor={0x000000} xRay={false} />
      <Vignette offset={0.24} darkness={0.72} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}

export default function Experience() {
  const quality = useStore((s) => s.quality)
  const setQuality = useStore((s) => s.setQuality)
  return (
    <>
    <ProgressBridge />
    <Canvas
      style={{ position: 'fixed', inset: 0, overflow: 'clip' }}
      shadows={{ type: PCFShadowMap }}
      dpr={quality === 'high' ? [1, 1.75] : [0.75, 1]}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      camera={{ fov: 40, near: 0.05, far: 120, position: INTRO_START.camera }}
      onPointerMissed={() => useStore.getState().select(null)}
      aria-label="Interactive 3D house"
    >
      <color attach="background" args={['#0b0907']} />
      <fog attach="fog" args={['#0b0907', 20, 62]} />
      <PerformanceMonitor onDecline={() => setQuality('low')} flipflops={2} onFallback={() => setQuality('low')} />
      <Suspense fallback={null}>
        <StudioEnvironment />
        <LightRig />
        <Sun />
        <Atrium />
        <HouseRooms />
        <Effects />
        <ReadySignal />
      </Suspense>
      <CameraRig />
      <DebugHandle />
    </Canvas>
    </>
  )
}
