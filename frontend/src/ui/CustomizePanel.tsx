import { useState } from 'react'
import type { CatalogOption } from '../data/catalog'
import { OBJECTS, ROOMS, objectById, type DesignObject, type Slot } from '../data/rooms'
import { chooseOption, itemFor } from '../state/guard'
import { useStore, type LightPreset } from '../state/store'

function OptionButton({ object, slot, opt }: { object: DesignObject; slot: Slot; opt: CatalogOption }) {
  const current = useStore((s) => s.design[object.id]?.[slot.key])
  const restriction = useStore((s) => s.activeBrief?.blocked[itemFor(opt, slot)])
  const [busy, setBusy] = useState(false)
  const pressed = current === opt.id
  const onClick = async () => {
    setBusy(true)
    await chooseOption(object.id, slot.key, opt.id)
    setBusy(false)
  }
  const title = restriction ? `${opt.name} — ruled out by your brief (${restriction})` : opt.name
  if (opt.kind === 'color') {
    return (
      <button
        type="button"
        className="swatch"
        style={{ background: opt.hex }}
        aria-pressed={pressed}
        aria-label={title}
        title={title}
        data-blocked={Boolean(restriction)}
        disabled={busy}
        onClick={onClick}
      />
    )
  }
  return (
    <button
      type="button"
      aria-pressed={pressed}
      title={title}
      disabled={busy}
      onClick={onClick}
      className={`flex items-center gap-2 border px-2.5 py-1.5 text-[0.72rem] tracking-[0.08em] transition-colors ${pressed ? 'border-bone text-bone' : 'hairline text-ash hover:text-bone'} ${restriction ? 'line-through opacity-50' : ''}`}
    >
      {opt.kind !== 'finish' && opt.kind !== 'model' && opt.kind !== 'toggle' && (
        <span className="inline-block h-3 w-3 border border-white/20" style={{ background: opt.hex }} aria-hidden />
      )}
      {opt.name}
    </button>
  )
}

function ObjectEditor({ object }: { object: DesignObject }) {
  return (
    <div className="space-y-5">
      {object.slots.map((slot) => (
        <fieldset key={slot.key}>
          <legend className="eyebrow mb-2.5">{slot.label}</legend>
          <div className="flex flex-wrap gap-2">
            {slot.options.map((opt) => (
              <OptionButton key={opt.id} object={object} slot={slot} opt={opt} />
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  )
}

const PRESETS: Array<{ id: LightPreset; label: string }> = [
  { id: 'day', label: 'Day' },
  { id: 'dusk', label: 'Golden hour' },
  { id: 'night', label: 'Night' },
]

function LightingControls() {
  const lighting = useStore((s) => s.lighting)
  const setLighting = useStore((s) => s.setLighting)
  return (
    <section aria-labelledby="lighting-heading" className="space-y-4">
      <h3 id="lighting-heading" className="eyebrow">Lighting</h3>
      <div className="flex gap-2" role="radiogroup" aria-label="Time of day">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={lighting.preset === p.id}
            onClick={() => setLighting({ preset: p.id })}
            className={`flex-1 border px-2 py-1.5 text-[0.68rem] tracking-[0.14em] uppercase ${lighting.preset === p.id ? 'border-bone' : 'hairline text-ash hover:text-bone'}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <label className="block">
        <span className="flex justify-between text-[0.72rem] text-ash"><span>Warmth</span><span className="tabular-nums">{lighting.warmth} K</span></span>
        <input className="range mt-2.5" type="range" min={2200} max={5600} step={100} value={lighting.warmth}
          onChange={(e) => setLighting({ warmth: Number(e.target.value) })} />
      </label>
      <label className="block">
        <span className="flex justify-between text-[0.72rem] text-ash"><span>Lamps</span><span className="tabular-nums">{Math.round(lighting.dimmer * 100)}%</span></span>
        <input className="range mt-2.5" type="range" min={0} max={1} step={0.05} value={lighting.dimmer}
          onChange={(e) => setLighting({ dimmer: Number(e.target.value) })} disabled={!lighting.lampsOn} />
      </label>
      <label className="flex items-center justify-between text-[0.72rem] text-ash">
        <span>Lamps on</span>
        <input type="checkbox" className="h-3.5 w-3.5 accent-[#e0782f]" checked={lighting.lampsOn} onChange={(e) => setLighting({ lampsOn: e.target.checked })} />
      </label>
    </section>
  )
}

export function CustomizePanel() {
  const phase = useStore((s) => s.phase)
  const open = useStore((s) => s.customizeOpen)
  const roomIndex = useStore((s) => s.roomIndex)
  const selectedId = useStore((s) => s.selectedId)
  const { select, setPanel, resetRoom, resetAll, notify } = useStore.getState()
  if (phase !== 'explore' || !open) return null
  const room = ROOMS[roomIndex]
  const selected = selectedId ? objectById(selectedId) : undefined
  const roomObjects = OBJECTS.filter((o) => o.room === room.id)

  return (
    <aside data-panel className="panel fixed inset-x-3 bottom-20 z-30 max-sm:!bg-ink max-h-[55vh] overflow-y-auto p-5 sm:inset-x-auto sm:bottom-auto sm:left-9 sm:top-28 sm:max-h-[calc(100vh-14rem)] sm:w-[22rem]" aria-label="Customize room">
      <div className="mb-5 flex items-baseline justify-between">
        <div>
          <p className="eyebrow">Studio · {room.name}</p>
          <h3 className="display mt-1.5 text-2xl">{selected ? selected.name : 'The room'}</h3>
        </div>
        <button type="button" className="text-btn" onClick={() => (selected ? select(null) : setPanel('customize', false))}>
          {selected ? 'Back' : 'Close'}
        </button>
      </div>

      {selected ? (
        <ObjectEditor object={selected} />
      ) : (
        <div className="space-y-7">
          <section>
            <h3 className="eyebrow mb-2.5">Pieces in this room</h3>
            <ul className="flex flex-wrap gap-2">
              {roomObjects.map((o) => (
                <li key={o.id}>
                  <button type="button" onClick={() => select(o.id)} className="hairline border px-2.5 py-1.5 text-[0.72rem] text-ash hover:text-bone">
                    {o.name}
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <LightingControls />
          <div className="hairline flex gap-4 border-t pt-4">
            <button type="button" className="text-btn" onClick={() => { resetRoom(room.id); notify(`${room.name} reset to its original design.`) }}>
              Reset room
            </button>
            <button type="button" className="text-btn" onClick={() => { resetAll(); notify('Whole house reset, lighting included.') }}>
              Reset house
            </button>
          </div>
        </div>
      )}
    </aside>
  )
}
