import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AssistantPanel } from './AssistantPanel'

export function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

/** Shown when the browser cannot render 3D: the AI assistant still works in full. */
export function NoWebGL({ reason }: { reason: string }) {
  return (
    <main className="h-full overflow-y-auto px-6 py-14 sm:px-12">
      <div className="mx-auto max-w-xl">
        <p className="display text-3xl tracking-[0.2em]">Nocturne</p>
        <p className="serif-italic text-lg text-ash">an interior atelier</p>
        <p className="mt-10 border-l border-ember pl-4 text-[0.95rem] leading-relaxed">
          {reason} The 3D house needs WebGL, but the design assistant below works without it.
        </p>
      </div>
      <div className="mt-12">
        <AssistantPanel inline />
      </div>
    </main>
  )
}

export class SceneErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('3D scene failed to render', error, info.componentStack)
  }
  render() {
    return this.state.failed ? <NoWebGL reason="The 3D scene could not be rendered on this device." /> : this.props.children
  }
}
