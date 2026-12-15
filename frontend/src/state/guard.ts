/**
 * Every design choice made while a brief is active is judged by the backend
 * (POST /api/v1/check-selection), never by the frontend. The frontend only
 * translates names; it does not decide what is allowed.
 */
import { checkSelection, type DesignBriefResponse } from '../api/client'
import { BRIEF_ALIASES, COLORS, FINISHES, STONES, WOODS, option, type CatalogOption } from '../data/catalog'
import { OBJECTS, objectById, type RoomId, type Slot } from '../data/rooms'
import { useStore } from './store'

const UNCHECKED_KINDS = new Set(['model', 'toggle'])

/** The phrase sent to the backend for a choice, e.g. "Charcoal sofa" or "Walnut dining table". */
export function itemFor(opt: CatalogOption, slot: Slot): string {
  return slot.noun ? `${opt.name} ${slot.noun}` : opt.name
}

async function checkInChunks(request: string, items: string[]): Promise<Record<string, string>> {
  const blocked: Record<string, string> = {}
  for (let i = 0; i < items.length; i += 150) {
    const response = await checkSelection(request, items.slice(i, i + 150))
    for (const r of response.results) if (!r.allowed && r.restriction) blocked[r.item] = r.restriction
  }
  return blocked
}

/** After a brief is generated: ask the backend which catalog choices its restrictions rule out. */
export async function activateBrief(response: DesignBriefResponse): Promise<void> {
  const { setActiveBrief, notify } = useStore.getState()
  const request = response.brief.request
  const restrictions = [
    ...response.brief.colors_to_avoid.explicit,
    ...response.brief.materials_and_finishes.prohibited_materials,
    ...response.brief.materials_and_finishes.prohibited_finishes,
    ...response.brief.furniture.restrictions,
  ]
  setActiveBrief({ request, restrictions, blocked: {}, checked: false })
  if (!restrictions.length) {
    setActiveBrief({ request, restrictions, blocked: {}, checked: true })
    return
  }
  const items = new Set<string>()
  for (const obj of OBJECTS)
    for (const slot of obj.slots)
      for (const opt of slot.options) if (!UNCHECKED_KINDS.has(opt.kind)) items.add(itemFor(opt, slot))
  try {
    const blocked = await checkInChunks(request, [...items])
    setActiveBrief({ request, restrictions, blocked, checked: true })
  } catch (error) {
    notify(`Could not load your restrictions from the design engine: ${(error as Error).message}`, 'error')
  }
}

/**
 * Apply one choice. With an active brief the backend must approve it first;
 * if the backend cannot be reached the change is not applied.
 */
export async function chooseOption(objectId: string, slotKey: string, optionId: string): Promise<boolean> {
  const { activeBrief, setOption, notify } = useStore.getState()
  const obj = objectById(objectId)
  const slot = obj?.slots.find((s) => s.key === slotKey)
  const opt = option(optionId)
  if (!obj || !slot) return false
  if (activeBrief && !UNCHECKED_KINDS.has(opt.kind)) {
    const item = itemFor(opt, slot)
    let restriction: string | undefined = activeBrief.blocked[item]
    if (restriction === undefined && !activeBrief.checked) {
      try {
        const response = await checkSelection(activeBrief.request, [item])
        restriction = response.results[0]?.restriction ?? undefined
      } catch (error) {
        notify(`Not applied: ${(error as Error).message}`, 'error')
        return false
      }
    }
    if (restriction) {
      notify(`${opt.name} is ruled out by your brief: ${restriction}.`, 'warning')
      return false
    }
  }
  setOption(objectId, slotKey, optionId)
  return true
}

// ---------------------------------------------------------------- brief -> room
const PICKABLE: CatalogOption[] = [...COLORS, ...WOODS, ...STONES, ...FINISHES]

/** Find catalog entries named in a brief phrase ("Soft terracotta accents" -> Terracotta). */
export function resolveBriefPhrase(phrase: string): CatalogOption[] {
  const text = phrase.toLowerCase().replace(/\[.*?\]|\(.*?\)/g, ' ')
  const found: CatalogOption[] = []
  const byLength = [...PICKABLE].sort((a, b) => b.name.length - a.name.length)
  let rest = ` ${text} `
  for (const opt of byLength) {
    const needle = ` ${opt.name.toLowerCase()} `
    if (rest.includes(needle) || rest.includes(` ${opt.name.toLowerCase()}s `)) {
      found.push(opt)
      rest = rest.replace(needle, ' ')
    }
  }
  if (!found.length) {
    const alias = Object.keys(BRIEF_ALIASES).sort((a, b) => b.length - a.length).find((k) => rest.includes(` ${k} `))
    if (alias) found.push(option(BRIEF_ALIASES[alias]))
  }
  return found
}

export interface ApplyReport { applied: string[]; blocked: string[]; unmatched: string[] }

/** Turn the backend's (already validated) palette into choices for one room, then re-check them with the backend. */
export async function applyBriefToRoom(response: DesignBriefResponse, room: RoomId): Promise<ApplyReport> {
  const brief = response.brief
  const phrases = [...brief.colors_to_use.explicit, ...brief.colors_to_use.suggested,
    ...brief.materials_and_finishes.preferred_materials, ...brief.materials_and_finishes.preferred_finishes]
  const unmatched: string[] = []
  const picks: CatalogOption[] = []
  for (const phrase of phrases) {
    const resolved = resolveBriefPhrase(phrase)
    if (!resolved.length) unmatched.push(phrase)
    for (const r of resolved) if (!picks.some((p) => p.id === r.id)) picks.push(r)
  }

  const colors = picks.filter((p) => p.kind === 'color')
  const woods = picks.filter((p) => p.kind === 'wood')
  const stones = picks.filter((p) => p.kind === 'stone')
  const finishes = picks.filter((p) => p.kind === 'finish')
  const used = new Set<string>()
  const proposals: Array<{ objectId: string; slot: Slot; opt: CatalogOption }> = []
  const take = (role: NonNullable<CatalogOption['roles']>[number], options: CatalogOption[]) => {
    const fresh = colors.find((c) => c.roles?.includes(role) && !used.has(c.id) && options.some((o) => o.id === c.id))
    const any = fresh ?? colors.find((c) => c.roles?.includes(role) && options.some((o) => o.id === c.id))
    if (any) used.add(any.id)
    return any
  }

  for (const obj of OBJECTS.filter((o) => o.room === room)) {
    for (const slot of obj.slots) {
      let opt: CatalogOption | undefined
      if (slot.key === 'color') {
        const role = obj.id.endsWith('walls') ? 'wall' : obj.id.endsWith('rug') ? 'rug' : obj.id.endsWith('bedding') ? 'linen' : 'fabric'
        opt = take(role, slot.options)
      } else if (slot.key === 'material') {
        opt = slot.options.find((o) => woods.some((w) => w.name === o.name) || stones.some((s) => s.name === o.name))
      } else if (slot.key === 'finish') {
        opt = slot.options.find((o) => finishes.some((f) => f.id === o.id))
      }
      if (opt) proposals.push({ objectId: obj.id, slot, opt })
    }
  }
  if (!proposals.length) return { applied: [], blocked: [], unmatched }

  const items = proposals.map((p) => itemFor(p.opt, p.slot))
  const blockedMap = await checkInChunks(brief.request, items)
  const allowed = proposals.filter((p) => !blockedMap[itemFor(p.opt, p.slot)])
  useStore.getState().applyDesign(allowed.map((p) => ({ objectId: p.objectId, slot: p.slot.key, optionId: p.opt.id })))
  return {
    applied: allowed.map((p) => `${objectById(p.objectId)!.name}: ${p.opt.name}`),
    blocked: proposals.filter((p) => blockedMap[itemFor(p.opt, p.slot)]).map((p) => `${p.opt.name} (${blockedMap[itemFor(p.opt, p.slot)]})`),
    unmatched,
  }
}
