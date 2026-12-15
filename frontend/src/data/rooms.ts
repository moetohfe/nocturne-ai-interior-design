import { COLORS, FINISHES, FLOORS, METALS, SOFA_MODELS, STONES, TOGGLES, WOODS, type CatalogOption } from './catalog'

export type Vec3 = [number, number, number]

export interface Slot {
  key: string
  label: string
  options: CatalogOption[]
  /** What this slot is, for backend checks ("Charcoal" + " sofa" -> "Charcoal sofa"). */
  noun?: string
}

export interface DesignObject {
  id: string
  room: RoomId
  name: string
  slots: Slot[]
  defaults: Record<string, string>
  /** Hotspot position in the room group's local space (rooms are offset along x; atrium furniture sits on the 0.42 m plinth). */
  hotspot?: Vec3
}

export type RoomId = 'atrium' | 'living' | 'dining' | 'bedroom'

export interface RoomLight {
  position: Vec3
  kind: 'lamp' | 'window' | 'accent'
  intensity: number
  distance: number
}

export interface Room {
  id: RoomId
  index: number
  name: string
  kicker: string
  center: number
  camera: Vec3
  target: Vec3
  lights: RoomLight[]
}

/** Rooms are laid out along +x. Each interior spans x = center ± 6, z = -4.5..4.5, height 3.4. */
export const ROOM_WIDTH = 12
export const ROOM_DEPTH = 9
export const ROOM_HEIGHT = 3.4

export const ROOMS: Room[] = [
  {
    id: 'atrium', index: 0, name: 'Atrium', kicker: 'Arrival', center: 0,
    camera: [0, 1.75, 7.4], target: [0, 1.15, -0.7],
    lights: [
      { position: [0.25, 2.2, -1.25], kind: 'lamp', intensity: 11, distance: 8 },
      { position: [0, 3.2, -6.2], kind: 'window', intensity: 42, distance: 18 },
      { position: [-2.6, 3.6, 5.2], kind: 'accent', intensity: 10, distance: 15 },
    ],
  },
  {
    id: 'living', index: 1, name: 'Living Room', kicker: 'Gather', center: 18,
    camera: [18, 1.6, 3.7], target: [18, 1.0, -1.4],
    lights: [
      { position: [17.0, 1.85, -2.9], kind: 'lamp', intensity: 8, distance: 8 },
      { position: [19.5, 2.2, -4.0], kind: 'window', intensity: 10, distance: 9 },
      { position: [18, 2.9, 2.2], kind: 'accent', intensity: 6, distance: 11 },
    ],
  },
  {
    id: 'dining', index: 2, name: 'Dining Room', kicker: 'Host', center: 30,
    camera: [30, 1.65, 3.7], target: [30, 0.95, -1.4],
    lights: [
      { position: [30, 2.05, -1.4], kind: 'lamp', intensity: 8, distance: 7 },
      { position: [30, 2.2, -4.0], kind: 'window', intensity: 9, distance: 9 },
      { position: [29, 2.9, 2.2], kind: 'accent', intensity: 6, distance: 11 },
    ],
  },
  {
    id: 'bedroom', index: 3, name: 'Bedroom', kicker: 'Rest', center: 42,
    camera: [42, 1.6, 3.8], target: [42, 0.85, -1.6],
    lights: [
      { position: [40.6, 1.15, -3.8], kind: 'lamp', intensity: 5, distance: 6 },
      { position: [43.4, 1.15, -3.8], kind: 'lamp', intensity: 5, distance: 6 },
      { position: [47.2, 2.0, -1.5], kind: 'window', intensity: 10, distance: 10 },
    ],
  },
]

export const roomById = (id: RoomId) => ROOMS.find((r) => r.id === id)!

const fabric = (noun: string): Slot[] => [
  { key: 'color', label: 'Color', options: COLORS.filter((c) => c.roles?.includes('fabric')), noun },
  { key: 'finish', label: 'Fabric', options: FINISHES },
]
const wallSlot: Slot[] = [{ key: 'color', label: 'Wall color', options: COLORS.filter((c) => c.roles?.includes('wall')), noun: 'walls' }]
const floorSlot: Slot[] = [{ key: 'material', label: 'Floor', options: FLOORS, noun: 'floor' }]

export const OBJECTS: DesignObject[] = [
  // Atrium
  { id: 'atrium.chairs', room: 'atrium', name: 'Lounge chairs', slots: fabric('chairs'),
    defaults: { color: 'terracotta', finish: 'velvet' }, hotspot: [-1.35, 0.65, 0.25] },
  { id: 'atrium.table', room: 'atrium', name: 'Live-edge table', slots: [{ key: 'material', label: 'Wood', options: WOODS, noun: 'table' }],
    defaults: { material: 'walnut' }, hotspot: [0.05, 0.5, 0.55] },
  { id: 'atrium.lamp', room: 'atrium', name: 'Arc floor lamp', slots: [{ key: 'material', label: 'Finish', options: METALS, noun: 'lamp' }],
    defaults: { material: 'matte-black' }, hotspot: [1.75, 1.5, -1.25] },
  // Living room
  { id: 'living.walls', room: 'living', name: 'Walls', slots: wallSlot, defaults: { color: 'oatmeal' } },
  { id: 'living.floor', room: 'living', name: 'Floor', slots: floorSlot, defaults: { material: 'light-oak-floor' } },
  { id: 'living.sofa', room: 'living', name: 'Sofa',
    slots: [{ key: 'model', label: 'Model', options: SOFA_MODELS }, ...fabric('sofa')],
    defaults: { model: 'velvet-sofa', color: 'cream', finish: 'velvet' }, hotspot: [0, 1.05, -2.6] },
  { id: 'living.chair', room: 'living', name: 'Reading chair', slots: fabric('chair'),
    defaults: { color: 'cognac', finish: 'velvet' }, hotspot: [2.4, 0.95, -1.05] },
  { id: 'living.table', room: 'living', name: 'Coffee table', slots: [{ key: 'material', label: 'Top', options: STONES, noun: 'coffee table' }],
    defaults: { material: 'travertine' }, hotspot: [0, 0.55, -1.25] },
  { id: 'living.rug', room: 'living', name: 'Rug',
    slots: [{ key: 'color', label: 'Color', options: COLORS.filter((c) => c.roles?.includes('rug')), noun: 'rug' }],
    defaults: { color: 'sand' } },
  { id: 'living.plant', room: 'living', name: 'Plant', slots: [{ key: 'visible', label: 'Plant', options: TOGGLES }],
    defaults: { visible: 'show' }, hotspot: [-3.0, 1.55, -3.6] },
  // Dining room
  { id: 'dining.walls', room: 'dining', name: 'Walls', slots: wallSlot, defaults: { color: 'warm-white' } },
  { id: 'dining.floor', room: 'dining', name: 'Floor', slots: floorSlot, defaults: { material: 'walnut-floor' } },
  { id: 'dining.table', room: 'dining', name: 'Dining table', slots: [{ key: 'material', label: 'Wood', options: WOODS, noun: 'dining table' }],
    defaults: { material: 'oak' }, hotspot: [0.9, 0.95, -1.4] },
  { id: 'dining.chairs', room: 'dining', name: 'Dining chairs', slots: fabric('dining chairs'),
    defaults: { color: 'olive', finish: 'linen' }, hotspot: [-0.78, 1.05, -0.68] },
  { id: 'dining.pendants', room: 'dining', name: 'Pendant lights', slots: [{ key: 'material', label: 'Finish', options: METALS, noun: 'pendants' }],
    defaults: { material: 'brass' }, hotspot: [-0.75, 2.3, -1.4] },
  { id: 'dining.sideboard', room: 'dining', name: 'Sideboard', slots: [{ key: 'material', label: 'Wood', options: WOODS, noun: 'sideboard' }],
    defaults: { material: 'walnut' }, hotspot: [-5.6, 1.05, -1.6] },
  // Bedroom
  { id: 'bedroom.walls', room: 'bedroom', name: 'Walls', slots: wallSlot, defaults: { color: 'sage-green' } },
  { id: 'bedroom.floor', room: 'bedroom', name: 'Floor', slots: floorSlot, defaults: { material: 'light-oak-floor' } },
  { id: 'bedroom.headboard', room: 'bedroom', name: 'Headboard', slots: fabric('headboard'),
    defaults: { color: 'camel', finish: 'boucle' }, hotspot: [0, 1.35, -4.35] },
  { id: 'bedroom.bedding', room: 'bedroom', name: 'Bedding',
    slots: [{ key: 'color', label: 'Linen', options: COLORS.filter((c) => c.roles?.includes('linen')), noun: 'bedding' }],
    defaults: { color: 'ivory' }, hotspot: [0.55, 0.75, -2.9] },
  { id: 'bedroom.nightstands', room: 'bedroom', name: 'Nightstands', slots: [{ key: 'material', label: 'Wood', options: WOODS, noun: 'nightstands' }],
    defaults: { material: 'oak' }, hotspot: [-1.45, 0.7, -3.95] },
  { id: 'bedroom.bench', room: 'bedroom', name: 'Bench and armchair', slots: fabric('bench'),
    defaults: { color: 'rust', finish: 'velvet' }, hotspot: [0, 0.62, -1.8] },
]

export const objectById = (id: string) => OBJECTS.find((o) => o.id === id)

export function defaultDesign(): Record<string, Record<string, string>> {
  return Object.fromEntries(OBJECTS.map((o) => [o.id, { ...o.defaults }]))
}
