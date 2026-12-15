import { create } from 'zustand'
import type { DesignBriefResponse } from '../api/client'
import { OBJECTS, ROOMS, defaultDesign, type RoomId } from '../data/rooms'

export type Phase = 'loading' | 'intro' | 'explore'
export type LightPreset = 'day' | 'dusk' | 'night'
export type Design = Record<string, Record<string, string>>

export interface Lighting {
  preset: LightPreset
  warmth: number // Kelvin, 2200 (candle) .. 5600 (daylight)
  dimmer: number // 0..1 lamp brightness
  lampsOn: boolean
}

export interface Notice {
  id: number
  text: string
  tone: 'info' | 'warning' | 'error'
}

/** Restrictions from the visitor's latest brief, as judged by the backend. */
export interface ActiveBrief {
  request: string
  restrictions: string[]
  /** "Charcoal sofa" -> "Gray (all shades)". Filled from /api/v1/check-selection. */
  blocked: Record<string, string>
  checked: boolean
}

export const DEFAULT_LIGHTING: Lighting = { preset: 'dusk', warmth: 2900, dimmer: 0.8, lampsOn: true }

interface State {
  phase: Phase
  roomIndex: number
  selectedId: string | null
  hoveredId: string | null
  design: Design
  lighting: Lighting
  customizeOpen: boolean
  assistantOpen: boolean
  brief: { status: 'idle' | 'loading' | 'ready' | 'error'; response: DesignBriefResponse | null; error: string | null }
  activeBrief: ActiveBrief | null
  quality: 'high' | 'low'
  notices: Notice[]
  reducedMotion: boolean
  loadProgress: number

  setPhase: (phase: Phase) => void
  goToRoom: (index: number) => void
  step: (delta: number) => void
  select: (id: string | null) => void
  hover: (id: string | null) => void
  setOption: (objectId: string, slot: string, optionId: string) => void
  applyDesign: (changes: Array<{ objectId: string; slot: string; optionId: string }>) => void
  resetRoom: (room: RoomId) => void
  resetAll: () => void
  setLighting: (patch: Partial<Lighting>) => void
  setPanel: (panel: 'customize' | 'assistant', open: boolean) => void
  setBrief: (brief: State['brief']) => void
  setActiveBrief: (active: ActiveBrief | null) => void
  setQuality: (quality: 'high' | 'low') => void
  notify: (text: string, tone?: Notice['tone']) => void
  dismiss: (id: number) => void
  setLoadProgress: (progress: number) => void
}

let noticeId = 0

export const useStore = create<State>()((set, get) => ({
  phase: 'loading',
  roomIndex: 0,
  selectedId: null,
  hoveredId: null,
  design: defaultDesign(),
  lighting: DEFAULT_LIGHTING,
  customizeOpen: false,
  assistantOpen: false,
  brief: { status: 'idle', response: null, error: null },
  activeBrief: null,
  quality: 'high',
  notices: [],
  loadProgress: 0,
  reducedMotion: typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,

  setPhase: (phase) => set({ phase }),
  goToRoom: (index) => {
    const clamped = Math.max(0, Math.min(ROOMS.length - 1, index))
    if (clamped === get().roomIndex && get().phase === 'explore') return
    set({ roomIndex: clamped, selectedId: null, hoveredId: null, phase: 'explore' })
  },
  step: (delta) => get().goToRoom(get().roomIndex + delta),
  select: (id) => set({ selectedId: id, customizeOpen: id ? true : get().customizeOpen, assistantOpen: id ? false : get().assistantOpen }),
  hover: (id) => set({ hoveredId: id }),
  setOption: (objectId, slot, optionId) =>
    set((s) => ({ design: { ...s.design, [objectId]: { ...s.design[objectId], [slot]: optionId } } })),
  applyDesign: (changes) =>
    set((s) => {
      const design = { ...s.design }
      for (const { objectId, slot, optionId } of changes) design[objectId] = { ...design[objectId], [slot]: optionId }
      return { design }
    }),
  resetRoom: (room) =>
    set((s) => {
      const fresh = defaultDesign()
      const design = { ...s.design }
      for (const o of OBJECTS) if (o.room === room) design[o.id] = fresh[o.id]
      return { design }
    }),
  resetAll: () => set({ design: defaultDesign(), lighting: DEFAULT_LIGHTING, selectedId: null }),
  setLighting: (patch) => set((s) => ({ lighting: { ...s.lighting, ...patch } })),
  // One side panel at a time keeps the scene visible.
  setPanel: (panel, open) => set(panel === 'customize' ? { customizeOpen: open, ...(open ? { assistantOpen: false } : {}) } : { assistantOpen: open, ...(open ? { customizeOpen: false } : {}) }),
  setBrief: (brief) => set({ brief }),
  setActiveBrief: (activeBrief) => set({ activeBrief }),
  setQuality: (quality) => set({ quality }),
  notify: (text, tone = 'info') => {
    const id = ++noticeId
    set((s) => ({ notices: [...s.notices.slice(-2), { id, text, tone }] }))
    window.setTimeout(() => get().dismiss(id), tone === 'info' ? 4200 : 7000)
  },
  dismiss: (id) => set((s) => ({ notices: s.notices.filter((n) => n.id !== id) })),
  setLoadProgress: (loadProgress) => set({ loadProgress }),
}))

export const currentRoom = () => ROOMS[useStore.getState().roomIndex]
