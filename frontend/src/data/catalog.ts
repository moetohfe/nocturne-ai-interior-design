/**
 * Everything the visitor can choose in the 3D house.
 *
 * Color names deliberately match the backend's color knowledge base (main.py, section 3),
 * so the backend's restriction engine can judge every choice: "Charcoal" is a gray,
 * "Terracotta" is a warm orange, and so on.
 */

export type OptionKind = 'color' | 'wood' | 'stone' | 'metal' | 'finish' | 'floor' | 'model' | 'toggle'

export interface CatalogOption {
  id: string
  name: string
  kind: OptionKind
  hex: string
  /** Where a color reads well when a brief is applied automatically. */
  roles?: Array<'wall' | 'fabric' | 'linen' | 'rug'>
  /** Rendering hints for finishes. */
  roughness?: number
  sheen?: number
  metalness?: number
}

const color = (name: string, hex: string, roles: CatalogOption['roles']): CatalogOption => ({
  id: name.toLowerCase().replace(/\s+/g, '-'),
  name,
  kind: 'color',
  hex,
  roles,
})

export const COLORS: CatalogOption[] = [
  color('Warm white', '#ece4d6', ['wall', 'linen']),
  color('Ivory', '#e6d9bf', ['wall', 'linen', 'fabric']),
  color('Cream', '#e3d6bf', ['wall', 'fabric', 'linen', 'rug']),
  color('Oatmeal', '#d3c3a6', ['wall', 'fabric', 'linen', 'rug']),
  color('Sand', '#c9b18c', ['wall', 'fabric', 'rug']),
  color('Taupe', '#968572', ['wall', 'fabric', 'rug']),
  color('Camel', '#b2834f', ['fabric', 'rug']),
  color('Cognac', '#8a4a26', ['fabric']),
  color('Terracotta', '#b0583a', ['wall', 'fabric', 'rug']),
  color('Rust', '#8c3d22', ['fabric', 'rug']),
  color('Mustard', '#c4952b', ['fabric', 'rug']),
  color('Ochre', '#b9852f', ['wall', 'fabric']),
  color('Blush', '#d6b0a2', ['wall', 'fabric', 'linen']),
  color('Dusty rose', '#b98a83', ['wall', 'fabric', 'rug']),
  color('Burgundy', '#5c1d29', ['fabric', 'rug']),
  color('Plum', '#4b2839', ['fabric', 'wall']),
  color('Sage green', '#9aa486', ['wall', 'fabric', 'linen', 'rug']),
  color('Olive', '#6b6a3f', ['wall', 'fabric', 'rug']),
  color('Emerald green', '#1f5a43', ['wall', 'fabric']),
  color('Forest green', '#24392d', ['wall', 'fabric']),
  color('Teal', '#1f5c63', ['fabric', 'wall']),
  color('Navy', '#1f2a44', ['wall', 'fabric', 'rug']),
  color('Dove gray', '#b8b1a7', ['wall', 'fabric', 'linen', 'rug']),
  color('Slate', '#4b5159', ['wall', 'fabric', 'rug']),
  color('Charcoal', '#333131', ['wall', 'fabric', 'rug']),
  color('Black', '#191817', ['fabric']),
]

export const WOODS: CatalogOption[] = [
  { id: 'light-oak', name: 'Light oak', kind: 'wood', hex: '#c8a679', roughness: 0.62 },
  { id: 'oak', name: 'Oak', kind: 'wood', hex: '#a37a48', roughness: 0.6 },
  { id: 'walnut', name: 'Walnut', kind: 'wood', hex: '#5a3a24', roughness: 0.5 },
  { id: 'teak', name: 'Teak', kind: 'wood', hex: '#87572f', roughness: 0.55 },
  { id: 'ebony', name: 'Ebony', kind: 'wood', hex: '#221915', roughness: 0.42 },
]

export const STONES: CatalogOption[] = [
  { id: 'travertine', name: 'Travertine', kind: 'stone', hex: '#d8c8ae', roughness: 0.55 },
  { id: 'marble', name: 'Marble', kind: 'stone', hex: '#e8e3db', roughness: 0.22 },
  { id: 'black-marble', name: 'Black marble', kind: 'stone', hex: '#1d1b1a', roughness: 0.18 },
  { id: 'walnut-top', name: 'Walnut', kind: 'wood', hex: '#5a3a24', roughness: 0.5 },
]

export const METALS: CatalogOption[] = [
  { id: 'brass', name: 'Brass', kind: 'metal', hex: '#b08d57', roughness: 0.32, metalness: 1 },
  { id: 'bronze', name: 'Bronze', kind: 'metal', hex: '#6b4a2e', roughness: 0.4, metalness: 1 },
  { id: 'matte-black', name: 'Matte black', kind: 'metal', hex: '#1c1b1a', roughness: 0.6, metalness: 0.6 },
  { id: 'chrome', name: 'Chrome', kind: 'metal', hex: '#d0d3d8', roughness: 0.08, metalness: 1 },
]

export const FINISHES: CatalogOption[] = [
  { id: 'velvet', name: 'Velvet', kind: 'finish', hex: '#000', roughness: 0.82, sheen: 1 },
  { id: 'linen', name: 'Linen', kind: 'finish', hex: '#000', roughness: 0.96, sheen: 0.15 },
  { id: 'boucle', name: 'Boucle', kind: 'finish', hex: '#000', roughness: 1, sheen: 0.45 },
  { id: 'leather', name: 'Leather', kind: 'finish', hex: '#000', roughness: 0.42, sheen: 0 },
]

export const FLOORS: CatalogOption[] = [
  { id: 'light-oak-floor', name: 'Light oak', kind: 'floor', hex: '#c4a377', roughness: 0.55 },
  { id: 'walnut-floor', name: 'Walnut', kind: 'floor', hex: '#6a4630', roughness: 0.62 },
  { id: 'travertine-floor', name: 'Travertine', kind: 'floor', hex: '#d3c2a6', roughness: 0.5 },
  { id: 'concrete-floor', name: 'Concrete', kind: 'floor', hex: '#86827c', roughness: 0.7 },
]

export const SOFA_MODELS: CatalogOption[] = [
  { id: 'velvet-sofa', name: 'Velvet sofa', kind: 'model', hex: '#000' },
  { id: 'leather-sofa', name: 'Wood and leather sofa', kind: 'model', hex: '#000' },
]

export const TOGGLES: CatalogOption[] = [
  { id: 'show', name: 'Show', kind: 'toggle', hex: '#000' },
  { id: 'hide', name: 'Hide', kind: 'toggle', hex: '#000' },
]

const ALL = [...COLORS, ...WOODS, ...STONES, ...METALS, ...FINISHES, ...FLOORS, ...SOFA_MODELS, ...TOGGLES]
const BY_ID = new Map(ALL.map((o) => [o.id, o]))

export function option(id: string): CatalogOption {
  const found = BY_ID.get(id)
  if (!found) throw new Error(`Unknown catalog option: ${id}`)
  return found
}

export const colorHex = (id: string) => option(id).hex

/**
 * Words the backend may use in a brief, mapped to the nearest catalog color or wood.
 * Only used to translate a backend-validated brief into scene choices; every result
 * is re-checked by the backend before it is applied.
 */
export const BRIEF_ALIASES: Record<string, string> = {
  'natural wood': 'oak', 'warm wood': 'oak', 'light wood': 'light-oak', 'pale oak': 'light-oak',
  'light oak': 'light-oak', 'warm oak': 'oak', 'dark wood': 'walnut', wood: 'oak', oak: 'oak',
  walnut: 'walnut', teak: 'teak', beige: 'sand', greige: 'dove-gray', gray: 'dove-gray',
  'off-white': 'warm-white', white: 'warm-white', 'soft white': 'warm-white', green: 'sage-green',
  sage: 'sage-green', blue: 'navy', 'navy blue': 'navy', pink: 'blush', red: 'burgundy',
  orange: 'terracotta', yellow: 'mustard', brown: 'cognac', caramel: 'camel', clay: 'terracotta',
}
