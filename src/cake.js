import * as THREE from 'three'
import { Forms, finish, TAU } from './cake-form.js'
import { enamel, wickFire } from './cake-enamel.js'

const { sin, cos, PI } = Math
const gold = finish(0xe58d37, 0.225, 0.88, 0.069)
const gilt = finish(0xffc35f, 0.164, 0.86, 0.136)
const brass = finish(0x843a1d, 0.31, 0.82, 0.07)
const dark = finish(0x062035, 0.31, 0.4, 0.13, 4)
const inlay = finish(0x06423f, 0.27, 0.45, 0.07, 1)
const light = finish(0xffad54, 0.23, 0.21, 2.42)
const mint = finish(0x56ffea, 0.22, 0.26, 1.72)
const glaze = finish(0xffe7d0, 0.44, 0.01, 0.074)
const bed = finish(0xf3c4a6, 0.48, 0.01, 0.033, 3)
const sugar = finish(0xffe2bd, 0.46, 0.01, 0.067)
const pearl = finish(0xffd6b0, 0.16, 0.2, 0.3)
const rose = finish(0xf79790, 0.34, 0.03, 0.16)
const peach = finish(0xf5c8a5, 0.42, 0.02, 0.061)
const currant = finish(0x9e0527, 0.154, 0.07, 0.1)
const berry = finish(0xd60c29, 0.203, 0.04, 0.112, 2)
const leaf = finish(0x509446, 0.34, 0.04, 0.08)
const coal = finish(0x392538, 0.74, 0.04)

// Height is local, with zero at the upper mechanism's datum. Each next tier
// is inset a little into its bed of icing to avoid gaps during low-angle shots.
const tiers = [
  { r: 4.08, y: 0.36, h: 1.72, count: 12, icing: peach, start: 0.19, end: 0.52, flower: 0.47, repeat: 4 },
  { r: 2.92, y: 2.02, h: 1.76, count: 9, icing: peach, start: 0.38, end: 0.72, flower: -0.78, repeat: 3 },
  { r: 1.76, y: 3.72, h: 1.72, count: 6, icing: peach, start: 0.56, end: 0.87, flower: -0.35, repeat: 3 }
]

function star(b, radius, depth, paint, tips = 5, twist = 0) {
  function corner(i) {
    const a = twist + i * PI / tips
    const r = (i % 2 ? 0.47 : 1) * radius
    return [r * sin(a), r * cos(a), 0, i % 2 ? 0.72 : 1]
  }
  for (let i = 0; i < 2 * tips; i++) {
    const a = corner(i), c = corner(i + 1)
    b.facet(paint, [0, 0, depth], c, a)
    b.facet(paint, [0, 0, -depth], a, c)
  }
}

function rosette(b, mobile) {
  // A piped buttercream rosette. Six ridges twist into a hooked peak.
  const shape = mobile
    ? [[0.23, -0.04], [0.346, 0.055], [0.33, 0.22], [0.224, 0.4], [0.16, 0.51], [0.08, 0.6], [0.002, 0.68]]
    : [[0.18, -0.04], [0.3, 0.005], [0.346, 0.065], [0.35, 0.142], [0.32, 0.226],
      [0.28, 0.32], [0.225, 0.399], [0.19, 0.46], [0.166, 0.508], [0.134, 0.55],
      [0.09, 0.591], [0.05, 0.625], [0.02, 0.656], [0.002, 0.68]]
  b.grid(mobile ? 12 : 24, shape.length - 1, (u, v, i, j) => {
    const [radius, h] = shape[j]
    const a = TAU * u + h * 2.7
    const curl = Math.max(0, (h - 0.4) / 0.28)
    const flute = cos(TAU * u * 6)
    const r = radius * (1 + 0.16 * flute)
    const shade = (0.91 + 0.115 * flute) * Math.min(1, 0.63 + 2 * h)
    return [r * sin(a) + 0.123 * curl ** 2, h, r * cos(a) + 0.055 * curl, sugar, shade]
  })
}

function strawberry(b, mobile) {
  const shape = mobile
    ? [[0.14, -0.03], [0.25, 0.04], [0.286, 0.19], [0.237, 0.37], [0.143, 0.56], [0.064, 0.637], [0.002, 0.65]]
    : [[0.12, -0.03], [0.213, 0.014], [0.26, 0.065], [0.285, 0.14], [0.286, 0.2],
      [0.266, 0.286], [0.223, 0.394], [0.167, 0.495], [0.128, 0.564],
      [0.084, 0.624], [0.047, 0.646], [0.002, 0.653]]
  b.grid(mobile ? 10 : 18, shape.length - 1, (u, v, i, j) => {
    const [radius, h] = shape[j]
    const r = radius * (1 + 0.018 * cos(u * TAU * 5))
    return [r * sin(u * TAU) + h * h * 0.09, h, r * cos(u * TAU), berry, 0.66 + h * 0.72, u, h * 1.49]
  }, false, true)
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5
    const p = (d, height, width, shade = 1) => [d * sin(a) + width * cos(a), height, d * cos(a) - width * sin(a), shade]
    const base = p(0.13, 0.008, 0, 0.5)
    const spine = p(0.295, 0.087, 0)
    const tip = p(0.378, 0.096 + 0.047 * sin(a * 2), -0.03)
    const l = p(0.28, 0.038, -0.072, 0.7)
    const r = p(0.28, 0.038, 0.072, 0.8)
    b.facet(leaf, base, l, spine)
    b.facet(leaf, base, spine, r)
    b.facet(leaf, l, tip, spine)
    b.facet(leaf, spine, tip, r)
  }
}

function ganache(b, { r, h, count, icing }, mobile) {
  const n = count * (mobile ? 6 : 10)
  b.lathe(n, icing, [
    [0.001, 0, 0.41], [r - 0.1, 0, 0.45], [r - 0.023, 0.05, 0.64],
    [r, 0.15, 0.72], [r, 0.38, 0.82], [r, 0.592, 0.94], [r, 0.768],
    [r, 1.22, 0.79], [r - 0.06, h - 0.135, 0.52]
  ])
  const steps = count * (mobile ? 10 : 18)
  const arch = a => {
    const aperture = Math.max(0, cos(count * a))
    return (r > 3 ? 0.762 : 0.485) + (r > 3 ? 0.37 : 0.62) * Math.sqrt(aperture)
  }
  b.grid(steps, 1, (u, v) => {
    const a = u * TAU
    const y = v ? arch(a) : 0.094
    return [(r + 0.014) * sin(a), y, (r + 0.014) * cos(a), dark, v ? 0.78 : 0.53,
      u * count + (count % 2) * 0.5, y * 0.54]
  }, false, true)
  b.grid(steps, mobile ? 3 : 5, (u, v) => {
    const a = u * TAU
    const d = r + 0.031 + 0.024 * cos(v * TAU)
    return [d * sin(a), arch(a) + 0.024 * sin(v * TAU), d * cos(a), gold]
  })
  // Turn the icing back under itself three times. A fractional exponent
  // pinches the folds to their anchors and keeps the swags round at the foot.
  const cap = [
    [-0.036, 0.09, 0.53], [0.053, 0.009, 0.78], [0.101, 0, 0.87],
    [0.126, 0.038, 0.95], [0.148, 0.128, 1.04], [0.131, 0.24, 0.77],
    [0.082, 0.306, 0.38], [0.137, 0.342, 0.78], [0.169, 0.46, 1.05],
    [0.141, 0.544, 0.82], [0.1, 0.615, 0.36], [0.15, 0.648, 0.74],
    [0.17, 0.752, 1.02], [0.14, 0.938, 0.82], [0.108, 1, 0.52]
  ]
  const outline = mobile ? cap.filter((p, i) => ![1, 3, 5, 7, 9, 11, 13].includes(i)) : cap
  const drape = a => h - 0.336 - 0.56 * Math.abs(sin(0.5 * a * count)) ** 0.72
  b.grid(steps, outline.length - 1, (u, v, i, j) => {
    const a = u * TAU
    const tip = drape(a)
    const [offset, lift, shade] = outline[j]
    const radius = r + offset
    return [radius * sin(a), tip + (h - 0.14 - tip) * lift, radius * cos(a), glaze, shade]
  })
  b.grid(steps, mobile ? 3 : 5, (u, v) => {
    const a = u * TAU
    const d = r + 0.099 + 0.026 * cos(v * TAU)
    return [d * sin(a), drape(a) + 0.027 * sin(v * TAU), d * cos(a), gilt]
  })
  b.lathe(n, glaze, [
    [r + 0.049, h - 0.21, 0.74], [r + 0.128, h - 0.14, 0.84],
    [r + 0.128, h - 0.052, 1], [r + 0.092, h - 0.012, 0.92],
    [r + 0.016, h, 0.87]
  ])
  b.grid(n, 2, (u, v) => {
    const radius = (r + 0.016) * (1 - 0.99999 * v)
    return [radius * sin(u * TAU), h, radius * cos(u * TAU), bed, 0.86, u * count, r - radius]
  }, false, true)
  b.band(n, inlay, r + 0.152, h - 0.17, h - 0.043, count * 2, 0.395, 0.605)
  b.hoop(n, gilt, r + 0.151, h - 0.037, 0.031, mobile ? 4 : 6)
  b.hoop(n, gold, r + 0.148, h - 0.175, 0.033, mobile ? 4 : 6)
  b.lathe(n, gold, [
    [r - 0.018, 0.036, 0.64], [r + 0.071, 0.061, 0.84], [r + 0.09, 0.102],
    [r + 0.065, 0.143, 1, gilt], [r + 0.003, 0.158, 0.75, brass]
  ])
  b.hoop(n, light, r + 0.075, 0.151, 0.014, 4)
}

function dressTier(b, tier, mobile) {
  const { r, h, count } = tier
  ganache(b, tier, mobile)
  const step = TAU / count
  const spacing = step * tier.repeat
  const recess = a => {
    const offset = a - tier.flower
    const separation = r * Math.abs(offset - spacing * Math.round(offset / spacing))
    return 1 - interval(separation, 0.27, 0.79)
  }
  for (let i = 0; i < count; i++) {
    const a = step * i
    const creamInset = recess(a + 0.29 * step)
    const fruitInset = recess(a + 0.59 * step)
    b.radial(a + 0.29 * step, r - 0.357 - 0.153 * creamInset, h - 0.003,
      0, 0, 0.59 + 0.065 * cos(3 * a) - 0.2 * creamInset)
    rosette(b, mobile)
    b.radial(a + step * 0.59, r - 0.293 - 0.206 * fruitInset, h - 0.009,
      0.108, 0.093 * sin(2 * a), 0.68 + 0.065 * sin(3 * a) - 0.253 * fruitInset)
    strawberry(b, mobile)
    b.radial(a, r - 0.227 - 0.233 * recess(a), h, 0, 0, 1 - 0.39 * recess(a))
    const n = mobile ? 7 : 12, m = mobile ? 4 : 7
    b.oval(currant, -0.153, 0.129, 0.026, 0.155, 0.15, 0.155, n, m)
    b.oval(currant, 0.121, 0.103, 0.054, 0.139, 0.129, 0.138, n, m)
    b.oval(currant, 0.025, 0.337, -0.044, 0.166, 0.16, 0.166, n, m)
    b.oval(pearl, 0.315, 0.049, 0.063, 0.071, 0.071, 0.071, 6, 4)
    b.oval(rose, -0.352, 0.073, -0.018, 0.092, 0.092, 0.092, 6, 4)
    b.radial(a, r + 0.162, h - 0.253)
    star(b, 0.136, 0.058, gilt, 4)
    b.oval(pearl, 0, 0, 0.067, 0.057, 0.057, 0.057, 7, 4)
    b.oval(light, 0, -0.149, 0.008, 0.028, 0.043, 0.028, 6, 4)
    b.radial(a + 0.5 * step, r + 0.166, h - 0.472)
    star(b, 0.128, 0.047, pearl, 6)
    b.oval(gilt, 0, 0, 0.041, 0.031, 0.031, 0.031, 6, 4)
    b.origin()
  }
}

function peony(b, mobile) {
  const petal = finish(0xff8fa5, 0.41, 0.01, 0.14, 5)
  const edge = finish(0xffc7c4, 0.39, 0.02, 0.21, 5)
  const inner = finish(0xf96882, 0.44, 0, 0.175, 5)
  const foliage = finish(0x42715c, 0.34, 0.2, 0.13)
  b.rail(foliage, [[0, -0.43, 0], [0, -0.21, 0], [0, -0.054, 0]], 0.064, mobile ? 5 : 8)
  b.oval(foliage, 0, -0.084, 0, 0.169, 0.11, 0.169, mobile ? 6 : 10, mobile ? 4 : 6)
  const rows = [
    [6, 0.118, 1.023, -0.212, 0.203, 0.119, foliage],
    [8, 0.068, 0.759, 0.155, 0.308, 0.126, petal],
    [7, 0.073, 0.602, 0.353, 0.269, 0.132, petal],
    [6, 0.058, 0.411, 0.498, 0.219, 0.114, inner],
    [5, 0.048, 0.234, 0.545, 0.148, 0.098, inner]
  ]
  rows.forEach(([count, start, end, rise, width, curl, paint], k) => {
    for (let i = 0; i < count; i++) {
      const a = TAU * i / count + k * 1.53 + 0.063 * sin(13 * i + k)
      const forward = end + 0.052 * sin(3 * a)
      const reach = rise + 0.051 * cos(i * 2.816)
      const nx = mobile ? 4 : k ? 8 : 4
      const ny = mobile ? (k ? 5 : 3) : k ? 9 : 6
      b.grid(nx, ny, (u, s) => {
        const v = k ? sin(0.5 * PI * s) : s
        const f = 1 - 2 * u
        const span = Math.sin(PI * (0.017 + 0.982 * v))
        const x = f * width * span ** (k === 0 ? 0.78 : 0.41) + 0.054 * v ** 2
        const z = start + (forward - start) * (k > 1 ? 1 - (1 - v) ** 1.36 : v)
        const ripple = k ? 0.021 * v ** 4 * cos(15 * x + k + i) : 0
        const y = -0.044 + v * reach + curl * f * f * span - 0.073 * span
          + 0.025 * sin(v * 4.6 + i) * f * span + ripple
        const shade = 0.21 + 0.78 * v + 0.095 * f ** 2
        return [x * cos(a) + z * sin(a), y, z * cos(a) - x * sin(a),
          k && v > 0.91 ? edge : paint, shade, u, v]
      }, false)
    }
  })
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12
    const y = 0.418 + 0.082 * sin(7 * a)
    b.oval(gilt, 0.108 * sin(a), y, 0.108 * cos(a), 0.026, 0.069, 0.026, 5, 3)
  }
  b.oval(gilt, 0, 0.423, 0, 0.099, 0.066, 0.099, 8, 4)
}

// Both sizes have open spokes and a bevelled annulus. Teeth are attached
// from the hidden rear side, so their contact face is omitted.
function wheelGeometry(mobile, pinion) {
  const b = new Forms()
  const teeth = pinion ? 10 : 18
  const n = mobile ? teeth : pinion ? 14 : 28
  const outline = [
    [0.285, -0.048, 0.48, brass], [0.288, 0.031, 0.81],
    [0.27, 0.055, 1, gilt], [0.226, 0.055, 0.91, gilt],
    [0.211, 0.03, 0.72], [0.211, -0.046, 0.55, brass]
  ]
  b.lathe(n, gold, mobile ? outline.filter((p, i) => i !== 1 && i !== 4) : outline)
  function blade(paint, inner, outer, start, end, spoke) {
    const x = spoke ? 0.034 : 0.042
    const a = [-start, -0.036, inner, 0.52], d = [-end, -0.036, outer, 0.57]
    const e = [-start, x, inner, 0.84], h = [-end, x, outer]
    const l = [start, -0.036, inner, 0.52], c = [end, -0.036, outer, 0.57]
    const f = [start, x, inner, 0.84], g = [end, x, outer]
    b.facet(paint, h, g, f, e)
    if (!mobile || !pinion) {
      b.facet(paint, l, f, g, c)
      b.facet(paint, d, h, e, a)
    }
    if (!spoke) b.facet(paint, c, g, h, d)
  }
  for (let i = 0; i < teeth; i++) {
    b.radial(i * TAU / teeth, 0, 0)
    blade(gold, 0.275, 0.345, 0.537 / teeth, 0.391 / teeth, false)
    if (i % (pinion ? 2 : 3) === 0) blade(gilt, 0.066, 0.224, 0.014, 0.028, true)
  }
  b.origin()
  b.lathe(mobile ? 7 : 12, gilt, [
    [0.107, -0.095, 0.43, brass], [0.104, 0.044], [0.09, 0.074], [0.055, 0.074, 0.53, brass]
  ])
  const sapphire = finish(0x117583, 0.12, 0.37, 0.45)
  b.oval(pinion ? gold : sapphire, 0, 0.073, 0, 0.069, 0.041, 0.069, mobile ? 6 : 10, mobile ? 3 : 5)
  return b.build()
}

// One master and a train of three pinions in each sector. Pitch comes from
// the circumference. The 18:10 tooth ratio fixes their relative speeds.
function wheels(parent, geometry, material, tier, pinion) {
  const { count, r } = tier
  const mounts = pinion ? [7 / 24, 0.5, 17 / 24] : [0]
  const radius = r + 0.093
  const pitch = TAU * radius / (count * 48)
  const size = pitch * (pinion ? 10 : 18) / (2 * 0.313)
  const instances = new THREE.InstancedMesh(geometry, material, count * mounts.length)
  instances.castShadow = instances.receiveShadow = true
  instances.name = 'Jeweled escape wheels'
  instances.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  const frames = []
  const spin = new THREE.Matrix4()
  const final = new THREE.Matrix4()
  const slope = 0.16
  const shelf = 0.62 - radius * sin(TAU * 7 / (24 * count)) * Math.tan(slope)
  const well = shelf - radius * sin(TAU * 5 / (24 * count)) * Math.tan(1.4 * slope)
  for (let i = 0; i < count; i++) {
    for (const f of mounts) {
      const a = TAU * (i + f) / count
      const y = f === 0 ? 0.62 : f === 0.5 ? well : shelf
      const frame = new THREE.Matrix4().makeRotationY(a)
      frame.multiply(new THREE.Matrix4().makeRotationX(PI / 2))
      frame.scale(new THREE.Vector3(size, size, size))
      frame.setPosition(sin(a) * radius, y, cos(a) * radius)
      const speed = f === 0 ? 1 : f === 0.5 ? 1.8 : -1.8
      const phase = speed > 0 ? 0 : (PI + (f < 0.5 ? -28 : 28) * slope) / 10
      frames.push({ frame, speed, phase })
    }
  }
  instances.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), radius + 0.49 * size)
  parent.add(instances)
  return angle => {
    for (let i = 0; i < frames.length; i++) {
      const { frame, speed, phase } = frames[i]
      spin.makeRotationY(angle * speed + phase)
      instances.setMatrixAt(i, final.multiplyMatrices(frame, spin))
    }
    instances.instanceMatrix.needsUpdate = true
  }
}

function platter(b, mobile) {
  const n = mobile ? 80 : 144
  const dial = finish(0x0a484a, 0.32, 0.45, 0.11, 7)
  b.lathe(n, brass, [
    [0.001, -0.38], [1.01, -0.38], [1.9, -0.32], [3.56, -0.12, 0.74], [4.04, -0.05, 0.65],
    [4.21, 0.04, 1, gold], [4.3, 0.145, 1, gold], [4.45, 0.2, 1, gilt],
    [4.43, 0.298, 1, gilt], [4.37, 0.354, 0.97, gold], [4.18, 0.37, 0.88, gilt]
  ])
  b.grid(n, 1, (u, v) => {
    const r = 4.18 * (1 - 0.99999 * v)
    const x = r * sin(TAU * u), z = r * cos(TAU * u)
    return [x, 0.37, z, dial, 1, x / 4.18, z / 4.18]
  })
  b.band(n, inlay, 4.455, 0.145, 0.328, 18, 0.34, 0.66)
  b.hoop(n, gilt, 4.45, 0.329, 0.047, mobile ? 4 : 6)
  b.hoop(n, gold, 4.424, 0.122, 0.063, mobile ? 4 : 6)
  b.hoop(n, light, 4.485, 0.31, 0.021, 4)
  b.hoop(n, gold, 3.47, -0.14, 0.061, mobile ? 4 : 6)
  b.hoop(mobile ? 48 : 96, gold, 2.14, -0.327, 0.055, mobile ? 4 : 6)
  b.hoop(mobile ? 48 : 96, light, 2.17, -0.366, 0.016, 4)
  for (let i = 0; i < 24; i++) {
    const a = i * TAU / 24
    b.radial(a, 0, 0)
    b.rail(i % 2 === 0 ? gilt : gold, [
      [0, -0.35, 0.6], [0, -0.43, 1.17], [0, -0.44, 1.81],
      [0, -0.4, 2.3], [0, -0.369, 2.66], [0, -0.29, 3.06],
      [0, -0.164, 3.42], [0, -0.1, 3.89], [0, 0.05, 4.19]
    ], 0.044, mobile ? 4 : 6)
    if (i % 2 === 1) continue
    const bow = []
    const steps = mobile ? 9 : 18
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      const bulge = 0.41 * sin(PI * t)
      const angle = t * TAU / 12
      const radius = 3.96 - 0.16 * bulge
      bow.push([radius * sin(angle), -0.05 - bulge, radius * cos(angle)])
    }
    b.rail(gold, bow, 0.036, mobile ? 4 : 6)
    b.radial(a + PI / 12, 3.888, -0.46)
    b.oval(gold, 0, -0.013, 0, 0.109, 0.133, 0.109, mobile ? 6 : 10, mobile ? 4 : 6)
    b.oval(i % 4 === 1 ? light : mint, 0, -0.102, 0, 0.088, 0.112, 0.088, mobile ? 6 : 10, mobile ? 4 : 6)
  }
  b.origin()
}

function crownWheel(b, mobile) {
  const n = mobile ? 72 : 144
  b.lathe(n, gold, [
    [4.128, -0.034, 0.66], [4.375, -0.034, 0.84], [4.388, -0.009],
    [4.388, 0.051], [4.354, 0.079, 1, gilt], [4.22, 0.079, 1, gold]
  ])
  for (let i = 0; i < 72; i++) {
    const a = i * TAU / 72
    b.radial(a, 0, 0)
    b.wedge(i % 6 === 0 ? gilt : gold, 4.349, 4.506, -0.016, 0.056, 0.101, 0.081)
    if (i % 6 === 0) {
      b.radial(a, 4.484, 0.025)
      b.oval(light, 0, 0, 0.03, 0.055, 0.037, 0.031, 6, 4)
    }
  }
}

function orrery(b, mobile) {
  // Armillary cradle below the platter, with a free central star.
  const n = mobile ? 36 : 72
  b.oval(light, 0, -0.82, 0, 0.192, 0.192, 0.192, mobile ? 12 : 22, mobile ? 8 : 12)
  b.hoop(n, gilt, 1.21, -0.775, 0.037, mobile ? 4 : 6)
  b.hoop(n, light, 1.21, -0.803, 0.014, 4)
  b.hoop(n, gold, 0.77, -1.144, 0.036, mobile ? 4 : 6)
  b.hoop(n, gold, 1.02, -0.48, 0.06, mobile ? 4 : 6)
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8
    b.radial(a, 0, 0)
    b.rail(i % 2 ? gold : gilt, [
      [0, -0.355, 0.91], [0, -0.498, 1.041], [0, -0.646, 1.107],
      [0, -0.78, 1.102], [0, -0.935, 0.996], [0, -1.061, 0.878],
      [0, -1.182, 0.652], [0, -1.243, 0.414], [0, -1.293, 0.088]
    ], i % 2 ? 0.021 : 0.032, mobile ? 4 : 6)
    b.oval(i % 2 ? mint : light, 0, -0.776, 1.208, 0.045, 0.045, 0.045, 6, 4)
  }
  b.origin()
  b.lathe(mobile ? 10 : 16, gold, [
    [0.001, -1.516], [0.109, -1.352, 1, gilt], [0.161, -1.319],
    [0.114, -1.243], [0.034, -1.229], [0.025, -0.39]
  ])
  b.place(0, -0.816, 0, 0, 0.41, -0.3)
  b.hoop(n, gilt, 0.535, 0, 0.025, mobile ? 4 : 6)
  b.origin()
}

function ephemeris(b, mobile) {
  const n = mobile ? 96 : 160
  b.hoop(n, gilt, 5.056, 0.012, 0.021, 4)
  if (!mobile) b.hoop(n, gold, 5.155, 0.013, 0.011, 4)
  for (let i = 0; i < 48; i++) {
    const a = i * TAU / 48
    const cardinal = i % 6 === 0
    b.radial(a, 0, 0)
    b.wedge(cardinal ? light : gilt, 5.012, cardinal ? 5.24 : 5.123, -0.013, 0.031, cardinal ? 0.036 : 0.016)
    if (cardinal) {
      b.radial(a, 5.17, 0)
      star(b, 0.191, 0.091, i % 12 ? light : mint, 4)
    }
  }
}

function candle(b, mobile) {
  const wax = finish(0xf9b568, 0.35, 0.03, 0.19)
  const gilded = finish(0xf9b568, 0.35, 0.07, 0.19, 6)
  const n = mobile ? 24 : 48
  b.lathe(n, gold, [
    [0.6, -0.038, 0.67], [0.553, 0.066, 0.88], [0.519, 0.101, 1, gilt],
    [0.402, 0.131, 0.81], [0.341, 0.187], [0.386, 0.236],
    [0.33, 0.28, 0.79], [0.236, 0.293, 0.74]
  ])
  b.hoop(n, light, 0.48, 0.131, 0.024, 5)
  b.band(n, gilded, 0.259, 0.254, 1.856, 1)
  b.lathe(n, wax, [
    [0.259, 1.848, 1.06], [0.241, 1.926, 1.14], [0.204, 1.949, 1.17],
    [0.149, 1.922, 1.07], [0.08, 1.902, 0.93], [0.001, 1.903, 0.91]
  ])
  for (let i = 0; i < 4; i++) {
    const direction = i < 2 ? 1 : -1
    const points = mobile ? 30 : 60
    b.rail(i < 2 ? gilt : gold, Array.from({ length: points + 1 }, (_, j) => {
      const f = j / points
      const a = i * PI + (0.05 + 1.48 * f) * TAU * direction
      return [0.259 * sin(a), 0.293 + 1.565 * f, 0.259 * cos(a)]
    }), i < 2 ? 0.024 : 0.012, mobile ? 4 : 6)
  }
  b.hoop(n, gilt, 0.256, 1.848, 0.022, 5)
  b.rail(coal, [[0, 1.881, 0], [0, 1.981, 0], [0.018, 2.045, -0.009], [0.009, 2.097, -0.007]], 0.026, 7)
}

function candleOrbit(b, mobile, radius, oval, heavy) {
  const n = mobile ? 60 : 108
  const width = heavy ? 0.029 : 0.014
  b.grid(n, mobile ? 4 : 6, (u, v) => {
    const q = TAU * v
    return [(radius + width * cos(q)) * sin(u * TAU), width * sin(q), (oval + width * cos(q)) * cos(u * TAU), gilt]
  })
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2
    const size = i === 0 ? 0.099 : 0.046
    b.oval(i === 0 ? gold : light, radius * sin(a), 0, oval * cos(a), size, size, size, mobile ? 7 : 12, mobile ? 4 : 7)
  }
}

function interval(t, start, end) {
  const f = THREE.MathUtils.clamp((t - start) / (end - start), 0, 1)
  return f * f * (3 - 2 * f)
}

/**
 * Three-tier clockwork patisserie. All phases are analytic, so frame seeking,
 * the cold-open replay and a continuously played shot share exactly one pose.
 * The caller owns the top-level object's position and visibility.
 */
export function makeCake({ mobile = false, texture = null } = {}) {
  const group = new THREE.Group()
  group.name = '星阙 · Peony orrery'
  const signals = {
    cakeTime: { value: 0 }, cakeBeat: { value: 1 }, cakeWick: { value: 1 }, cakeSmoke: { value: 0 },
    cakeLight: { value: new THREE.Vector3() }
  }
  const material = enamel(texture, signals)
  const satin = enamel(null, signals)
  satin.side = THREE.DoubleSide
  const wheel = wheelGeometry(mobile, false)
  const pinion = wheelGeometry(mobile, true)

  function part(parent, name, shape, finish = material) {
    const builder = new Forms()
    shape(builder, mobile)
    const mesh = new THREE.Mesh(builder.build(), finish)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  const base = new THREE.Group()
  group.add(base)
  const dish = part(base, 'Gilded platform', platter)
  const gear = part(base, 'Crown wheel', crownWheel)
  const cradle = part(base, 'Star cage', orrery)
  const orbit = part(base, 'Ephemeris', ephemeris)
  const slices = tiers.map((tier, index) => {
    const layer = new THREE.Group()
    layer.name = 'Étage ' + (index + 1)
    group.add(layer)
    part(layer, 'Chantilly and fruit', b => dressTier(b, tier, mobile))
    part(layer, 'Silk peonies', b => {
      for (let i = 0; i < tier.count; i += tier.repeat) {
        const angle = tier.flower + i * TAU / tier.count
        b.radial(angle, tier.r + 0.208, tier.h + 0.138, 0.923, 0.06 * sin(i), [1, 0.89, 0.74][index])
        b.basis.multiply(new THREE.Matrix4().makeRotationY(i * 0.36))
        peony(b, mobile)
      }
    }, satin)
    const primary = wheels(layer, wheel, material, tier, false)
    const secondary = wheels(layer, pinion, material, tier, true)
    return { layer, tier, primary, secondary }
  })

  const summit = new THREE.Group()
  group.add(summit)
  part(summit, 'Gold leaf candle', candle)
  const outer = part(summit, 'Ecliptic', b => candleOrbit(b, mobile, 1.901, 1.664, true))
  const inner = part(summit, 'Celestial equator', b => candleOrbit(b, mobile, 1.295, 1.039, false))
  const fire = wickFire(signals, mobile)
  fire.position.y = 2.012
  summit.add(fire)

  function update(t = 0, formation = 1, flame = 1, energy = {}) {
    const k = THREE.MathUtils.clamp(formation, 0, 1)
    const drive = 0.24 * (energy.low ?? 0) + 0.15 * (energy.mid ?? 0) + 0.19 * (energy.high ?? 0)
    signals.cakeTime.value = t
    signals.cakeBeat.value = 0.87 + drive
    const seat = interval(k, 0, 0.35)
    base.visible = seat > 0.001
    base.scale.set(seat, 0.35 + seat * 0.65, seat)
    base.position.y = (1 - seat) * -0.53
    dish.rotation.y = (1 - seat) * 2.2 + t * 0.043
    gear.rotation.y = (seat - 1) * 3.3 - t * 0.145
    cradle.rotation.y = t * 0.242 + 2.4 * (1 - seat)
    orbit.rotation.set(0.061 * cos(0.34 * t), t * -0.128, 0.093 * sin(0.39 * t), 'YXZ')
    const orbitalSize = 1 + (1 - seat) * 0.39
    orbit.scale.setScalar(orbitalSize)

    for (let i = 0; i < slices.length; i++) {
      const { layer, tier, primary, secondary } = slices[i]
      const f = interval(k, tier.start, tier.end)
      layer.visible = f > 0.001
      const direction = i === 1 ? -1 : 1
      const width = f * (1.53 - 0.53 * f)
      layer.scale.set(width, f, width)
      layer.position.y = tier.y + (1 - f) * (1.75 + 0.3 * i)
      layer.rotation.y = (1 - f) * direction * 2.77 + 0.08 * sin(0.23 * (t - 65)) * direction
      const angle = t * (0.406 + i * 0.061) + (1 - f) * 4.1
      primary(angle)
      secondary(angle)
    }

    const g = interval(k, 0.72, 0.96)
    summit.visible = g > 0.001
    summit.position.y = 5.42 + (1 - g) * 1.96
    summit.scale.setScalar(g)
    outer.position.y = 1.282
    inner.position.y = 1.136
    outer.rotation.set(0.055 + 0.083 * cos((t - 65) * 0.39), 0.19 * (t - 65), 0.192, 'YXZ')
    inner.rotation.set(0.963, (t - 65) * -0.295, 0.14, 'YXZ')
    const burning = interval(k, 0.964, 1)
    fire.visible = burning > 0.001
    const strength = burning * THREE.MathUtils.clamp(flame, 0, 1)
    signals.cakeWick.value = strength * (0.971 + 0.019 * sin(t * 12.7) + 0.01 * cos(t * 17.91))
    signals.cakeSmoke.value = interval(k, 0.999, 1) * (1 - strength)
    fire.localToWorld(signals.cakeLight.value.set(0, 0.358, 0))
  }
  update(0, 1, 1)
  return { group, update }
}
