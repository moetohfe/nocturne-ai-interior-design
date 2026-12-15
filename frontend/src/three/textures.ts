/**
 * Procedural surface textures, generated once in the browser.
 * Each is near-white and neutral so a catalog color can tint it (material.color multiplies the map).
 */
import * as THREE from 'three'

type Painter = (x: number, y: number, size: number) => number // returns brightness 0..1

const cache = new Map<string, THREE.Texture>()

// Small, fast value noise (deterministic).
function hash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
function smooth(t: number) {
  return t * t * (3 - 2 * t)
}
function noise(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y)
  const xf = x - xi, yf = y - yi
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1)
  const u = smooth(xf), v = smooth(yf)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
function fbm(x: number, y: number, octaves = 4): number {
  let value = 0, amp = 0.5, freq = 1
  for (let i = 0; i < octaves; i++) {
    value += amp * noise(x * freq, y * freq)
    freq *= 2
    amp *= 0.5
  }
  return value
}

function paint(key: string, size: number, painter: Painter, repeat: [number, number], srgb = true): THREE.Texture {
  const cached = cache.get(key)
  if (cached) return cached
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = Math.max(0, Math.min(1, painter(x, y, size))) * 255
      const i = (y * size + x) * 4
      image.data[i] = image.data[i + 1] = image.data[i + 2] = v
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(...repeat)
  texture.anisotropy = 8
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace
  cache.set(key, texture)
  return texture
}

/** Long-grain wood for furniture. */
export const woodTexture = () =>
  paint('wood', 512, (x, y, s) => {
    const u = x / s, v = y / s
    const warp = fbm(u * 3, v * 0.6) * 5
    const rings = Math.sin((u * 26 + warp) * Math.PI) * 0.5 + 0.5
    const fine = fbm(u * 60, v * 4, 2)
    return 0.78 + rings * 0.14 + fine * 0.1
  }, [1, 1])

/** Plank floor: staggered boards with grain and seams. */
export const plankTexture = () =>
  paint('planks', 1024, (x, y, s) => {
    const boards = 6
    const v = y / s, u = x / s
    const row = Math.floor(v * boards)
    const offset = hash(row, 3) * 0.7
    const along = (u + offset) % 1
    const seamV = Math.abs((v * boards) % 1 - 0.5) > 0.493 ? 0.72 : 1
    const seamU = Math.abs(((along * 2.2) % 1) - 0.5) > 0.497 ? 0.75 : 1
    const tone = 0.84 + (hash(row, Math.floor(along * 2.2)) - 0.5) * 0.14
    const grain = Math.sin((v * boards * 9 + fbm(u * 4, v * 20) * 4) * Math.PI) * 0.04
    return (tone + grain + fbm(u * 40, v * 6, 2) * 0.05) * seamV * seamU
  }, [3, 3])

/** Travertine: horizontal bands and small pores. */
export const travertineTexture = () =>
  paint('travertine', 512, (x, y, s) => {
    const u = x / s, v = y / s
    const bands = Math.sin((v * 18 + fbm(u * 2, v * 6) * 3) * Math.PI) * 0.04
    const pores = fbm(u * 70, v * 30, 2) > 0.72 ? -0.18 : 0
    return 0.9 + bands + fbm(u * 8, v * 8) * 0.08 + pores
  }, [2, 2])

/** Marble: soft veins. */
export const marbleTexture = () =>
  paint('marble', 512, (x, y, s) => {
    const u = x / s, v = y / s
    const t = fbm(u * 3, v * 3, 5)
    const vein = 1 - Math.pow(Math.abs(Math.sin((u * 4 + v * 2 + t * 6) * Math.PI)), 0.18)
    return 0.97 - vein * 0.32 - fbm(u * 20, v * 20, 2) * 0.04
  }, [1, 1])

/** Concrete: mottled, low contrast. */
export const concreteTexture = () =>
  paint('concrete', 512, (x, y, s) => {
    const u = x / s, v = y / s
    return 0.86 + (fbm(u * 6, v * 6) - 0.5) * 0.2 + (hash(x, y) - 0.5) * 0.05
  }, [3, 3])

/** Plaster walls: very subtle trowel texture (also used as a bump map). */
export const plasterTexture = () =>
  paint('plaster', 512, (x, y, s) => {
    const u = x / s, v = y / s
    return 0.93 + (fbm(u * 5, v * 5) - 0.5) * 0.09 + (fbm(u * 40, v * 40, 2) - 0.5) * 0.03
  }, [2, 1])

/** Woven rug with a border. */
export const rugTexture = () =>
  paint('rug', 512, (x, y, s) => {
    const u = x / s, v = y / s
    const edge = Math.min(u, v, 1 - u, 1 - v)
    const border = edge < 0.06 ? 0.78 : edge < 0.075 ? 0.95 : 1
    const weave = ((x >> 1) + (y >> 1)) % 2 === 0 ? 0.97 : 0.9
    return border * weave * (0.9 + fbm(u * 10, v * 10) * 0.12)
  }, [1, 1])

/** Fabric micro texture for bump mapping (bouclé and linen). */
export const fabricBump = () =>
  paint('fabric-bump', 256, (x, y, s) => {
    const u = x / s, v = y / s
    return fbm(u * 48, v * 48, 3)
  }, [6, 6], false)

// ------------------------------------------------------------------ normal maps
/** Builds a tangent-space normal map from a height function (finite differences). */
function paintNormal(key: string, size: number, height: (x: number, y: number, s: number) => number, repeat: [number, number], strength: number): THREE.Texture {
  const cached = cache.get(key)
  if (cached) return cached
  const h = new Float32Array(size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height(x, y, size)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(size, size)
  const at = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)]
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength
      const len = Math.hypot(dx, dy, 1)
      const i = (y * size + x) * 4
      image.data[i] = ((-dx / len) * 0.5 + 0.5) * 255
      image.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255
      image.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(...repeat)
  texture.anisotropy = 8
  cache.set(key, texture)
  return texture
}

/** Plank floor grooves and grain, matching plankTexture(). */
export const plankNormal = () => paintNormal('planks-n', 1024, (x, y, s) => {
  const boards = 6, v = y / s, u = x / s
  const row = Math.floor(v * boards)
  const along = (u + hash(row, 3) * 0.7) % 1
  const seam = Math.abs((v * boards) % 1 - 0.5) > 0.49 || Math.abs(((along * 2.2) % 1) - 0.5) > 0.495 ? -1 : 0
  // Irregular grain only: a periodic ripple here catches low light as visible bands across the floor.
  return seam + fbm(u * 60, v * 10 + row * 7.3, 3) * 0.12
}, [3, 3], 1.6)

/** Furniture wood grain. */
export const woodNormal = () => paintNormal('wood-n', 512, (x, y, s) => {
  const u = x / s, v = y / s
  return Math.sin((u * 26 + fbm(u * 3, v * 0.6) * 5) * Math.PI) * 0.2 + fbm(u * 90, v * 6, 2) * 0.3
}, [1, 1], 1.6)

/** Hand-troweled plaster. */
export const plasterNormal = () => paintNormal('plaster-n', 512, (x, y, s) => {
  const u = x / s, v = y / s
  return fbm(u * 6, v * 6) * 0.6 + fbm(u * 30, v * 30, 3) * 0.25
}, [2, 1], 3.5)

/** Plain-weave fabric (linen, velvet base). */
export const weaveNormal = () => paintNormal('weave-n', 256, (x, y) => {
  const warp = Math.sin(x * 1.6) * 0.5 + 0.5, weft = Math.sin(y * 1.6) * 0.5 + 0.5
  return (((x >> 2) + (y >> 2)) % 2 ? warp : weft) * 0.6 + hash(x, y) * 0.15
}, [8, 8], 2.4)

/** Bouclé: dense irregular loops. */
export const boucleNormal = () => paintNormal('boucle-n', 256, (x, y, s) => {
  const u = x / s, v = y / s
  return Math.pow(fbm(u * 38, v * 38, 3), 1.4) + noise(u * 90, v * 90) * 0.35
}, [5, 5], 5.5)

/** Leather grain. */
export const leatherNormal = () => paintNormal('leather-n', 256, (x, y, s) => {
  const u = x / s, v = y / s
  return Math.abs(noise(u * 40, v * 40) - 0.5) * 0.8 + fbm(u * 12, v * 12) * 0.2
}, [4, 4], 2.2)

/** Rug pile. */
export const pileNormal = () => paintNormal('pile-n', 256, (x, y, s) => {
  const u = x / s, v = y / s
  return hash(x, y) * 0.5 + fbm(u * 24, v * 24, 2) * 0.5
}, [10, 10], 1.8)
