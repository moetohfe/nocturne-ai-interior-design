import { lazy, Suspense, useMemo } from 'react'
import { AssistantPanel } from './ui/AssistantPanel'
import { CustomizePanel } from './ui/CustomizePanel'
import { hasWebGL, NoWebGL, SceneErrorBoundary } from './ui/Fallbacks'
import { Hud } from './ui/Hud'
import { Loader } from './ui/Loader'
import { Toasts } from './ui/Toasts'
import { useNavigationInput } from './ui/useNavigationInput'

// The whole 3D stack (three.js, R3F, postprocessing) is a separate chunk, loaded behind the curtain.
const Experience = lazy(() => import('./three/Experience'))

export default function App() {
  const webgl = useMemo(hasWebGL, [])
  useNavigationInput()
  if (!webgl) return <NoWebGL reason="This browser or device does not support WebGL." />
  return (
    <SceneErrorBoundary>
      <Suspense fallback={null}>
        <Experience />
      </Suspense>
      <Loader />
      <Hud />
      <CustomizePanel />
      <AssistantPanel />
      <Toasts />
    </SceneErrorBoundary>
  )
}
