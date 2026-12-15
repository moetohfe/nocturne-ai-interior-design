import { useEffect } from 'react'
import { useStore } from '../state/store'

/**
 * Scroll moves between rooms (one room per gesture), arrow keys too, Escape closes things.
 * Input inside panels (data-panel) is left alone so panels can scroll normally.
 */
export function useNavigationInput() {
  useEffect(() => {
    let accumulated = 0
    let lockedUntil = 0

    const onWheel = (event: WheelEvent) => {
      const target = event.target as HTMLElement | null
      if (target?.closest('[data-panel]')) return
      const { phase, step, goToRoom } = useStore.getState()
      if (phase === 'loading') return
      const now = performance.now()
      if (now < lockedUntil) return
      accumulated += event.deltaY
      if (Math.abs(accumulated) < 60) return
      const direction = Math.sign(accumulated)
      accumulated = 0
      lockedUntil = now + 1300
      if (phase === 'intro') {
        if (direction > 0) goToRoom(1)
        return
      }
      step(direction)
    }

    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      const { phase, step, goToRoom, selectedId, select, assistantOpen, setPanel } = useStore.getState()
      if (event.key === 'Escape') {
        if (selectedId) select(null)
        else if (assistantOpen) setPanel('assistant', false)
        else setPanel('customize', false)
        return
      }
      if (phase === 'loading') return
      if (event.key === 'ArrowRight' || event.key === 'PageDown') {
        event.preventDefault()
        if (phase === 'intro') goToRoom(1)
        else step(1)
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault()
        step(-1)
      }
    }

    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
    }
  }, [])
}
