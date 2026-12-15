import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ApiError, generateBrief, type DesignBrief, type DesignBriefResponse } from '../api/client'
import { ROOMS } from '../data/rooms'
import { activateBrief, applyBriefToRoom, resolveBriefPhrase } from '../state/guard'
import { useStore } from '../state/store'

const EXAMPLES = [
  'I want a cozy modern living room. I hate gray, I like warm lighting, beige furniture, and natural wood.',
  'Japandi bedroom, low bed, earthy tones, nothing glossy, no metal bed frames.',
  'Use beige, but avoid all warm colors. Dining room for six.',
]

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="hairline border-t py-4">
      <h4 className="eyebrow mb-2">{title}</h4>
      <div className="text-[0.92rem] leading-relaxed text-bone/90">{children}</div>
    </section>
  )
}

function List({ items, empty = 'None stated' }: { items: string[]; empty?: string }) {
  if (!items.length) return <p className="text-ash">{empty}</p>
  return <ul className="space-y-1">{items.map((i) => <li key={i}>{i}</li>)}</ul>
}

function Tagged({ label, items }: { label: string; items: string[] }) {
  if (!items.length) return null
  return (
    <p className="mb-1.5">
      <span className="mr-2 text-[0.66rem] uppercase tracking-[0.2em] text-ash">{label}</span>
      {items.join(' · ')}
    </p>
  )
}

function Swatches({ phrases }: { phrases: string[] }) {
  return (
    <ul className="space-y-1.5">
      {phrases.map((p) => {
        const match = resolveBriefPhrase(p).find((o) => o.kind === 'color' || o.kind === 'wood')
        return (
          <li key={p} className="flex items-center gap-2.5">
            <span className="inline-block h-3.5 w-3.5 shrink-0 border border-white/20" style={{ background: match?.hex ?? 'transparent' }} aria-hidden />
            {p}
          </li>
        )
      })}
    </ul>
  )
}

function BriefView({ response }: { response: DesignBriefResponse }) {
  const b: DesignBrief = response.brief
  const avoid = b.colors_to_avoid
  const mats = b.materials_and_finishes
  return (
    <div>
      <Section title="Summary"><p>{b.summary}</p></Section>
      <Section title="Style">
        <p className="display text-xl">{b.style.primary ?? 'Not determined yet'}</p>
        <p className="mt-1 text-[0.8rem] text-ash">{b.style.basis === 'explicit' ? 'Named by you.' : b.style.basis === 'inferred' ? 'Inferred from the mood you described — a suggestion.' : 'Not enough information to choose a style.'}</p>
      </Section>
      <Section title="Colors to use">
        {b.colors_to_use.explicit.length > 0 && <><p className="mb-1 text-[0.66rem] uppercase tracking-[0.2em] text-ash">Yours</p><Swatches phrases={b.colors_to_use.explicit} /></>}
        {b.colors_to_use.suggested.length > 0 && <><p className="mb-1 mt-3 text-[0.66rem] uppercase tracking-[0.2em] text-ash">Suggested</p><Swatches phrases={b.colors_to_use.suggested} /></>}
        {!b.colors_to_use.explicit.length && !b.colors_to_use.suggested.length && <p className="text-ash">None yet</p>}
      </Section>
      <Section title="Colors to avoid">
        <List items={avoid.explicit} empty="No colors ruled out" />
        {avoid.related_not_blocked.length > 0 && <p className="mt-2 text-[0.8rem] text-ash">Similar but still allowed: {avoid.related_not_blocked.join(', ')}</p>}
        {avoid.inferred.length > 0 && <p className="mt-2 text-[0.8rem] text-ash">Likely to clash: {avoid.inferred.join('; ')}</p>}
      </Section>
      <Section title="Furniture">
        <Tagged label="Yours" items={b.furniture.explicit} />
        <Tagged label="Not wanted" items={b.furniture.restrictions} />
        <Tagged label="Suggested" items={b.furniture.suggested} />
        {!b.furniture.explicit.length && !b.furniture.suggested.length && !b.furniture.restrictions.length && <p className="text-ash">None stated</p>}
      </Section>
      <Section title="Materials">
        <Tagged label="Preferred" items={[...mats.preferred_materials, ...mats.preferred_finishes]} />
        <Tagged label="Not wanted" items={[...mats.prohibited_materials, ...mats.prohibited_finishes]} />
        <Tagged label="Suggested" items={mats.suggested} />
        {![...mats.preferred_materials, ...mats.preferred_finishes, ...mats.prohibited_materials, ...mats.prohibited_finishes, ...mats.suggested].length && <p className="text-ash">None stated</p>}
      </Section>
      <Section title="Mood">
        <Tagged label="Yours" items={b.atmosphere_mood.explicit} />
        <Tagged label="Inferred" items={b.atmosphere_mood.inferred} />
        {!b.atmosphere_mood.explicit.length && !b.atmosphere_mood.inferred.length && <p className="text-ash">None stated</p>}
      </Section>
      <Section title="Layout">
        <Tagged label="Yours" items={b.layout_space.explicit} />
        <Tagged label="Suggested" items={b.layout_space.suggested} />
        {!b.layout_space.explicit.length && !b.layout_space.suggested.length && <p className="text-ash">None stated</p>}
      </Section>
      <Section title="Conflicts">
        {b.potential_conflicts.length ? (
          <ul className="space-y-3">
            {b.potential_conflicts.map((c) => (
              <li key={c.description}>
                <p>{c.description}</p>
                <p className="mt-1 text-[0.8rem] text-ash">{c.resolution}</p>
              </li>
            ))}
          </ul>
        ) : <p className="text-ash">No contradictions found</p>}
      </Section>
      <Section title="Missing information">
        <List items={b.missing_information} empty="Nothing essential is missing" />
        {b.follow_up_questions.length > 0 && (
          <ol className="mt-3 list-decimal space-y-1 pl-4 text-[0.88rem]">
            {b.follow_up_questions.map((q) => <li key={q.question}>{q.question}</li>)}
          </ol>
        )}
      </Section>
      <p className="hairline border-t pt-3 text-[0.7rem] text-ash">
        {response.engine === 'deterministic+llm' ? 'Rule engine + language model' : 'Rule engine'} · {response.processing_time_ms.toFixed(0)} ms
        {response.validation.issues_fixed.length > 0 && ` · validator fixed ${response.validation.issues_fixed.length} item(s)`}
        {response.llm_note ? ` · ${response.llm_note}` : ''}
      </p>
    </div>
  )
}

export function AssistantPanel({ inline = false }: { inline?: boolean }) {
  const open = useStore((s) => s.assistantOpen)
  const brief = useStore((s) => s.brief)
  const roomIndex = useStore((s) => s.roomIndex)
  const phase = useStore((s) => s.phase)
  const activeBrief = useStore((s) => s.activeBrief)
  const { setBrief, setPanel, notify } = useStore.getState()
  const [text, setText] = useState('')
  const [applying, setApplying] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (open) window.setTimeout(() => field.current?.focus(), 350)
  }, [open])

  const submit = async (request: string) => {
    const trimmed = request.trim()
    if (!trimmed) return
    setBrief({ status: 'loading', response: brief.response, error: null })
    try {
      const response = await generateBrief(trimmed)
      setBrief({ status: 'ready', response, error: null })
      await activateBrief(response)
    } catch (error) {
      setBrief({ status: 'error', response: brief.response, error: error instanceof ApiError ? error.message : 'Something went wrong.' })
    }
  }

  const room = ROOMS[roomIndex]
  const canApply = phase === 'explore' && room.id !== 'atrium'
  const apply = async () => {
    if (!brief.response) return
    setApplying(true)
    try {
      const report = await applyBriefToRoom(brief.response, room.id)
      if (report.applied.length) notify(`Applied to the ${room.name.toLowerCase()}: ${report.applied.join(', ')}.`)
      else notify('Nothing in this brief maps onto the pieces in this room yet.', 'warning')
      if (report.blocked.length) notify(`Kept out by your restrictions: ${report.blocked.join(', ')}.`, 'warning')
    } catch (error) {
      notify(`Not applied: ${(error as Error).message}`, 'error')
    } finally {
      setApplying(false)
    }
  }

  if (!inline && !open) return null
  return (
    <aside
      data-panel
      aria-label="Design assistant"
      className={inline
        ? 'mx-auto w-full max-w-xl'
        : 'panel fixed inset-0 z-40 overflow-y-auto p-6 max-sm:!bg-ink sm:bottom-4 sm:left-auto sm:right-4 sm:top-24 sm:w-[min(30rem,calc(100vw-2rem))] sm:p-8'}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="eyebrow">AI design assistant</p>
          <h2 className="display mt-2 text-3xl">Describe your <span className="serif-italic text-ember">room</span></h2>
        </div>
        {!inline && <button type="button" className="text-btn mt-1" onClick={() => setPanel('assistant', false)}>Close</button>}
      </div>
      <form className="mt-6" onSubmit={(e) => { e.preventDefault(); void submit(text) }}>
        <label htmlFor="brief-request" className="sr-only">Describe the room you want</label>
        <textarea
          id="brief-request"
          ref={field}
          rows={4}
          maxLength={2000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. A calm bedroom, no gray, lots of natural light, linen bedding…"
          className="hairline w-full resize-none border bg-transparent p-3 text-[0.95rem] leading-relaxed placeholder:text-ash/60 focus:border-bone/60 focus:outline-none"
        />
        <div className="mt-3 flex items-center justify-between gap-4">
          <span className="text-[0.7rem] text-ash tabular-nums">{text.length}/2000</span>
          <button type="submit" className="rule-btn" disabled={!text.trim() || brief.status === 'loading'}>
            {brief.status === 'loading' ? 'Reading…' : 'Generate brief'}
          </button>
        </div>
      </form>
      {brief.status === 'idle' && (
        <div className="mt-6">
          <p className="eyebrow mb-2">Try</p>
          <ul className="space-y-2">
            {EXAMPLES.map((example) => (
              <li key={example}>
                <button type="button" className="text-left text-[0.88rem] leading-snug text-ash hover:text-bone" onClick={() => { setText(example); void submit(example) }}>
                  “{example}”
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {brief.status === 'loading' && (
        <div className="mt-6 h-px overflow-hidden bg-line" role="progressbar" aria-label="Generating brief">
          <div className="progress-line h-px w-1/3 bg-ember" />
        </div>
      )}
      {brief.status === 'error' && (
        <p role="alert" className="mt-6 border-l border-ember pl-3 text-[0.9rem]">{brief.error}</p>
      )}
      {brief.response && brief.status !== 'loading' && (
        <div className="mt-6">
          <div className="mb-2 flex flex-wrap items-center gap-3">
            <button type="button" className="rule-btn !py-2.5" onClick={apply} disabled={!canApply || applying}>
              {applying ? 'Checking…' : canApply ? `Apply palette to ${room.name}` : 'Enter a room to apply'}
            </button>
            {activeBrief && <span className="text-[0.72rem] text-ash">Your restrictions now guard every choice in the studio.</span>}
          </div>
          <BriefView response={brief.response} />
        </div>
      )}
    </aside>
  )
}
