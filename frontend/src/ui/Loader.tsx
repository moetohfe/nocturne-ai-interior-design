import { useEffect, useState } from 'react'
import { useStore } from '../state/store'

/** Full-screen loading curtain with real asset progress; lifts when the atrium is ready. */
export function Loader() {
  const phase = useStore((s) => s.phase)
  const progress = useStore((s) => s.loadProgress)
  const [gone, setGone] = useState(false)
  const lifted = phase !== 'loading'

  useEffect(() => {
    if (!lifted) return
    const t = window.setTimeout(() => setGone(true), 1600)
    return () => window.clearTimeout(t)
  }, [lifted])

  if (gone) return null
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink transition-opacity duration-[1400ms] ease-out ${lifted ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
    >
      <p className="display text-[clamp(2.2rem,6vw,4.5rem)] tracking-[0.18em]">Nocturne</p>
      <p className="serif-italic mt-2 text-xl text-ash">an interior atelier</p>
      <div className="mt-14 h-px w-[min(60vw,22rem)] bg-line">
        <div className="h-px bg-bone transition-[width] duration-500 ease-out" style={{ width: `${Math.max(4, progress)}%` }} />
      </div>
      <p className="eyebrow mt-4 tabular-nums">{lifted ? 'Welcome' : `Preparing the house · ${Math.round(progress)}%`}</p>
    </div>
  )
}
