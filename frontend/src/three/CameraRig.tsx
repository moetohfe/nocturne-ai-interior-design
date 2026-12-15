import { CameraControls } from '@react-three/drei'
import { CameraControlsImpl } from '@react-three/drei'
import gsap from 'gsap'
import { useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { PerspectiveCamera } from 'three'
import { ROOMS, type Vec3 } from '../data/rooms'
import { useStore } from '../state/store'

const { ACTION } = CameraControlsImpl
export const INTRO_START: { camera: Vec3; target: Vec3 } = { camera: [0.6, 5.2, 24], target: [0, 2.6, -6] }

// Keep timelines in real time even when frames are slow, so the camera and the titles stay in sync.
gsap.ticker.lagSmoothing(0)

/**
 * Camera behaviour:
 *  - intro: a scripted GSAP dolly from the distance to the atrium (skipped with reduced motion);
 *  - explore: damped travel between room "stations", then gentle orbiting within limits.
 * Room changes come from the store (buttons, arrow keys, scroll), never from here.
 */
/**
 * Narrow (portrait) screens get a wider lens and a camera pulled back along the same sight line,
 * so a room keeps roughly the same composition on a phone as on a desktop.
 */
export function useFraming() {
  const aspect = useThree((s) => s.size.width / s.size.height)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const fov = aspect < 0.8 ? 58 : aspect < 1.25 ? 48 : 40
  const pullBack = aspect < 0.8 ? 1.45 : aspect < 1.25 ? 1.15 : 1
  useEffect(() => {
    camera.fov = fov
    camera.updateProjectionMatrix()
  }, [camera, fov])
  return (position: Vec3, target: Vec3): Vec3 =>
    [0, 1, 2].map((i) => target[i] + (position[i] - target[i]) * pullBack) as Vec3
}

export function CameraRig() {
  const frame = useFraming()
  const controls = useRef<CameraControlsImpl>(null)
  const phase = useStore((s) => s.phase)
  const roomIndex = useStore((s) => s.roomIndex)
  const reducedMotion = useStore((s) => s.reducedMotion)

  useEffect(() => {
    const c = controls.current
    if (!c || phase !== 'intro') return
    const end = { camera: frame(ROOMS[0].camera, ROOMS[0].target), target: ROOMS[0].target }
    c.enabled = false
    if (reducedMotion) {
      c.setLookAt(...end.camera, ...end.target, false)
      c.enabled = true
      return
    }
    const proxy = { x: INTRO_START.camera[0], y: INTRO_START.camera[1], z: INTRO_START.camera[2], tx: INTRO_START.target[0], ty: INTRO_START.target[1], tz: INTRO_START.target[2] }
    c.setLookAt(proxy.x, proxy.y, proxy.z, proxy.tx, proxy.ty, proxy.tz, false)
    const tween = gsap.to(proxy, {
      x: end.camera[0], y: end.camera[1], z: end.camera[2], tx: end.target[0], ty: end.target[1], tz: end.target[2],
      duration: 6.2, ease: 'power3.inOut', delay: 0.4,
      onUpdate: () => void c.setLookAt(proxy.x, proxy.y, proxy.z, proxy.tx, proxy.ty, proxy.tz, false),
      onComplete: () => { c.enabled = true },
    })
    return () => {
      tween.kill()
      c.enabled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, reducedMotion])

  useEffect(() => {
    const c = controls.current
    if (!c || phase !== 'explore') return
    const room = ROOMS[roomIndex]
    c.enabled = true
    c.smoothTime = reducedMotion ? 0.05 : 0.9
    void c.setLookAt(...frame(room.camera, room.target), ...room.target, true).then(() => {
      c.smoothTime = 0.3
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, roomIndex, reducedMotion, frame(ROOMS[roomIndex].camera, ROOMS[roomIndex].target).join()])

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={1.6}
      maxDistance={12}
      minPolarAngle={0.75}
      maxPolarAngle={1.68}
      minAzimuthAngle={-0.85}
      maxAzimuthAngle={0.85}
      draggingSmoothTime={0.12}
      azimuthRotateSpeed={0.45}
      polarRotateSpeed={0.35}
      mouseButtons={{ left: ACTION.ROTATE, middle: ACTION.NONE, right: ACTION.NONE, wheel: ACTION.NONE }}
      touches={{ one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY, three: ACTION.NONE }}
    />
  )
}
