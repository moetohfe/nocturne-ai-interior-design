import { useStore } from '../state/store'

export function Toasts() {
  const notices = useStore((s) => s.notices)
  const dismiss = useStore((s) => s.dismiss)
  return (
    <div aria-live="polite" className="pointer-events-none fixed right-4 top-40 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2 sm:right-9">
      {notices.map((n) => (
        <div key={n.id} role={n.tone === 'info' ? 'status' : 'alert'}
          className={`panel pointer-events-auto flex items-start gap-3 border-l-2 px-4 py-3 text-[0.82rem] leading-snug ${n.tone === 'info' ? 'border-l-bone/60' : 'border-l-ember'}`}>
          <p className="flex-1">{n.text}</p>
          <button type="button" className="text-btn" aria-label="Dismiss" onClick={() => dismiss(n.id)}>×</button>
        </div>
      ))}
    </div>
  )
}
