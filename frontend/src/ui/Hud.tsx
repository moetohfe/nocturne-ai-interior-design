import gsap from 'gsap'

gsap.ticker.lagSmoothing(0)
import { useEffect, useRef } from 'react'
import { ROOMS } from '../data/rooms'
import { useStore } from '../state/store'

function TopBar() {
  const phase = useStore((s) => s.phase)
  const roomIndex = useStore((s) => s.roomIndex)
  const assistantOpen = useStore((s) => s.assistantOpen)
  const activeBrief = useStore((s) => s.activeBrief)
  const { goToRoom, setPanel, setActiveBrief, notify } = useStore.getState()
  return (
    <header className={`fixed inset-x-0 top-0 z-30 flex items-start justify-between px-5 pt-5 transition-opacity duration-700 sm:px-9 sm:pt-7 ${phase === 'loading' ? 'opacity-0' : 'opacity-100'}`}>
      <button type="button" onClick={() => goToRoom(0)} className="text-left" aria-label="Nocturne, back to the atrium">
        <span className="display block text-xl tracking-[0.22em] sm:text-2xl">Nocturne</span>
        <span className="serif-italic block text-sm text-ash">interior atelier</span>
      </button>
      <nav aria-label="Rooms and tools" className="flex items-center gap-5 sm:gap-8">
        <ul className="hidden items-center gap-6 md:flex">
          {ROOMS.map((room) => (
            <li key={room.id}>
              <button
                type="button"
                className="text-btn"
                aria-current={phase === 'explore' && roomIndex === room.index}
                onClick={() => goToRoom(room.index)}
              >
                {room.name}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="rule-btn !py-2.5" aria-expanded={assistantOpen} onClick={() => setPanel('assistant', !assistantOpen)}>
          Design assistant
        </button>
      </nav>
      {activeBrief && !assistantOpen && (
        <div className="panel absolute right-5 top-[5.5rem] flex items-center gap-3 whitespace-nowrap px-3 py-2 text-[0.62rem] tracking-[0.16em] uppercase sm:right-9 sm:top-24">
          <span className="h-1.5 w-1.5 rounded-full bg-ember" aria-hidden />
          <span>Brief rules active · {activeBrief.restrictions.length} restriction{activeBrief.restrictions.length === 1 ? '' : 's'}</span>
          <button
            type="button"
            className="text-btn !text-[0.62rem]"
            onClick={() => {
              setActiveBrief(null)
              notify('Brief rules cleared. All choices are open again.')
            }}
          >
            Clear
          </button>
        </div>
      )}
    </header>
  )
}

function IntroCopy() {
  const phase = useStore((s) => s.phase)
  const reduced = useStore((s) => s.reducedMotion)
  const root = useRef<HTMLDivElement>(null)
  const visible = phase === 'intro'

  useEffect(() => {
    if (!visible || !root.current) return
    const lines = root.current.querySelectorAll('.reveal-line > span')
    const fades = root.current.querySelectorAll('[data-fade]')
    const ctx = gsap.context(() => {
      gsap.from(lines, { yPercent: 110, duration: reduced ? 0.01 : 1.4, ease: 'expo.out', stagger: 0.09, delay: reduced ? 0 : 2.6 })
      gsap.from(fades, { opacity: 0, y: 12, duration: reduced ? 0.01 : 1.2, ease: 'power2.out', delay: reduced ? 0 : 3.6, stagger: 0.15 })
    }, root)
    return () => ctx.revert()
  }, [visible, reduced])

  if (!visible) return null
  return (
    <div ref={root} className="pointer-events-none fixed inset-0 z-20">
      <h1 className="display absolute left-5 top-[34%] text-[clamp(2rem,4.6vw,4.4rem)] sm:left-9">
        <span className="reveal-line"><span>Where architecture</span></span>
        <span className="reveal-line"><span>becomes</span></span>
        <span className="reveal-line"><span className="serif-italic text-[1.15em] text-ember">atmosphere</span></span>
      </h1>
      <p className="display absolute right-9 top-[34%] hidden text-right text-[clamp(1.4rem,2.6vw,2.6rem)] lg:block">
        <span className="reveal-line"><span>A house to walk</span></span>
        <span className="reveal-line"><span>through, shape,</span></span>
        <span className="reveal-line"><span>and brief.</span></span>
      </p>
      <div className="pointer-events-auto absolute inset-x-0 bottom-10 flex flex-col items-center gap-5" data-fade>
        <button type="button" className="rule-btn" onClick={() => useStore.getState().goToRoom(1)}>
          Enter the house
        </button>
        <div className="flex flex-col items-center gap-2">
          <span className="eyebrow">or scroll</span>
          <span className="scroll-cue" aria-hidden />
        </div>
      </div>
    </div>
  )
}

function ExploreControls() {
  const phase = useStore((s) => s.phase)
  const roomIndex = useStore((s) => s.roomIndex)
  const customizeOpen = useStore((s) => s.customizeOpen)
  const { step, setPanel } = useStore.getState()
  if (phase !== 'explore') return null
  const room = ROOMS[roomIndex]
  return (
    <>
      <div className={`pointer-events-none fixed bottom-24 left-5 z-20 sm:bottom-9 sm:left-9 ${customizeOpen ? 'max-sm:hidden' : ''}`} aria-live="polite">
        <p className="eyebrow">{String(roomIndex + 1).padStart(2, '0')} · {room.kicker}</p>
        <h2 className="display mt-2 text-[clamp(1.8rem,3.6vw,3.2rem)]">{room.name}</h2>
      </div>
      <div className="fixed bottom-6 left-3 z-20 flex items-center gap-4 sm:bottom-9 sm:left-1/2 sm:-translate-x-1/2 sm:gap-5">
        <button type="button" className="text-btn px-2 py-1 text-base" onClick={() => step(-1)} disabled={roomIndex === 0} aria-label="Previous room">
          ←
        </button>
        <div className="hidden items-center gap-2 sm:flex" aria-hidden>
          {ROOMS.map((r) => (
            <span key={r.id} className={`h-px transition-all duration-500 ${r.index === roomIndex ? 'w-10 bg-bone' : 'w-5 bg-line'}`} />
          ))}
        </div>
        <button type="button" className="text-btn px-2 py-1 text-base" onClick={() => step(1)} disabled={roomIndex === ROOMS.length - 1} aria-label="Next room">
          →
        </button>
      </div>
      <div className="fixed bottom-6 right-5 z-20 flex flex-col items-end gap-3 sm:bottom-9 sm:right-9">
        <p className="eyebrow hidden text-right lg:block">Drag to look · Scroll or ← → to move · Click a point to customize</p>
        <button type="button" className="rule-btn !py-2.5" aria-expanded={customizeOpen} onClick={() => setPanel('customize', !customizeOpen)}>
          {customizeOpen ? 'Close studio' : 'Customize room'}
        </button>
      </div>
    </>
  )
}

export function Hud() {
  return (
    <>
      <TopBar />
      <IntroCopy />
      <ExploreControls />
    </>
  )
}
