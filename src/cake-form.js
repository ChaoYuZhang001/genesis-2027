import * as THREE from 'three'

// Geometry for the music box. Revolutions start at +Z, with Y as the spindle.
// A single indexed surface batch per independently moving part lets pastry,
// metal, gems and luminous inlays share one draw call.
export const TAU = Math.PI * 2
const { sin, cos } = Math

export function finish(hex, roughness, metalness, glow = 0, engraved = 0) {
  const c = new THREE.Color(hex)
  return [c.r, c.g, c.b, roughness, metalness, glow, engraved]
}

export class Forms {
  constructor() {
    this.xyz = []
    this.colors = []
    this.surface = []
    this.uv = []
    this.index = []
    this.basis = new THREE.Matrix4()
    this.seams = []
  }

  origin() {
    this.basis.identity()
  }

  place(x, y, z, yaw = 0, pitch = 0, roll = 0, size = 1) {
    this.basis.makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'))
    this.basis.scale(new THREE.Vector3(size, size, size))
    this.basis.setPosition(x, y, z)
  }

  radial(a, r, y, pitch = 0, roll = 0, size = 1) {
    this.place(r * sin(a), y, r * cos(a), a, pitch, roll, size)
  }

  point(x, y, z, paint, shade = 1, u = 0, v = 0) {
    const m = this.basis.elements
    const i = this.xyz.length / 3
    this.xyz.push(
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14]
    )
    this.colors.push(paint[0] * shade, paint[1] * shade, paint[2] * shade)
    this.surface.push(paint[3], paint[4], paint[5], paint[6])
    this.uv.push(u, v)
    return i
  }

  // Rows are closed around the spindle, except for unwrapped engraved bands.
  grid(around, rows, sample, wrap = true, smoothSeam = false) {
    const start = this.xyz.length / 3
    const stride = wrap ? around : around + 1
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < stride; i++) {
        this.point(...sample(i / around, j / rows, i, j))
      }
      const row = start + j * stride
      if (smoothSeam) this.seams.push(row, row + around)
      if (j === 0) continue
      for (let i = 0; i < around; i++) {
        const l = row + i
        const r = row + (i + 1) % stride
        this.index.push(l - stride, r - stride, l, r - stride, r, l)
      }
    }
  }

  // Profile order is from the underside out, up the wall and into the centre.
  lathe(n, material, profile) {
    this.grid(n, profile.length - 1, (u, v, i, j) => {
      const [r, y, shade = 1, paint = material] = profile[j]
      return [r * sin(TAU * u), y, r * cos(TAU * u), paint, shade]
    })
  }

  band(n, paint, radius, bottom, top, repeat, v0 = 0, v1 = 1) {
    // An odd number of mirrored tiles rejoins at the texture's midpoint.
    const phase = (repeat % 2) * 0.5
    this.grid(n, 1, (u, v) => [
      radius * sin(TAU * u), bottom + (top - bottom) * v,
      radius * cos(TAU * u), paint, 1, u * repeat + phase, v0 + (v1 - v0) * v
    ], false, true)
  }

  hoop(n, paint, radius, height, width, sides = 6, vertical = width) {
    const profile = []
    for (let i = 0; i <= sides; i++) {
      const a = TAU * i / sides - Math.PI * 0.5
      profile.push([radius + width * cos(a), height + vertical * sin(a), 0.9 + 0.1 * sin(a)])
    }
    this.lathe(n, paint, profile)
  }

  oval(paint, x, y, z, rx, ry = rx, rz = rx, n = 8, m = 5) {
    this.grid(n, m, (u, v) => {
      const q = (v - 0.5) * (Math.PI - 0.0001)
      const c = cos(q)
      return [x + rx * c * sin(u * TAU), y + ry * sin(q), z + rz * c * cos(u * TAU), paint, 0.82 + 0.18 * sin(q)]
    })
  }

  // Circular profiles transported along a 3D path of finite length.
  rail(paint, path, width, sides = 5) {
    const pts = path.map(p => new THREE.Vector3(...p))
    const t = new THREE.Vector3()
    const n = new THREE.Vector3(0, 1, 0)
    const b = new THREE.Vector3()
    const p = new THREE.Vector3()
    this.grid(sides, pts.length - 1, (u, v, i, j) => {
      if (i === 0) {
        t.subVectors(pts[Math.min(pts.length - 1, j + 1)], pts[Math.max(0, j - 1)]).normalize()
        if (Math.abs(t.dot(n)) > 0.998) n.set(0, 0, 1)
        b.crossVectors(t, n).normalize()
        n.crossVectors(b, t).normalize()
      }
      p.copy(pts[j]).addScaledVector(n, width * cos(u * TAU)).addScaledVector(b, width * sin(u * TAU))
      return [p.x, p.y, p.z, paint]
    })
  }

  // Faceted details keep a crisp specular break at each cut.
  facet(paint, ...points) {
    const start = this.xyz.length / 3
    for (const [x, y, z, shade = 1] of points) this.point(x, y, z, paint, shade)
    for (let i = 1; i < points.length - 1; i++) this.index.push(start, start + i, start + i + 1)
  }

  wedge(paint, inner, outer, bottom, top, halfIn, halfOut = halfIn) {
    const a = [-halfIn, bottom, inner], b = [halfIn, bottom, inner]
    const c = [halfOut, bottom, outer], d = [-halfOut, bottom, outer]
    const e = [-halfIn, top, inner], f = [halfIn, top, inner]
    const g = [halfOut, top, outer], h = [-halfOut, top, outer]
    this.facet(paint, a, b, c, d)
    this.facet(paint, h, g, f, e)
    this.facet(paint, a, e, f, b)
    this.facet(paint, b, f, g, c)
    this.facet(paint, c, g, h, d)
    this.facet(paint, d, h, e, a)
  }

  build() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    g.setAttribute('varnish', new THREE.Float32BufferAttribute(this.surface, 4))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.index)
    g.computeVertexNormals()
    const normals = g.attributes.normal
    const a = new THREE.Vector3(), b = new THREE.Vector3()
    for (let i = 0; i < this.seams.length; i += 2) {
      const l = this.seams[i], r = this.seams[i + 1]
      a.fromBufferAttribute(normals, l).add(b.fromBufferAttribute(normals, r)).normalize()
      normals.setXYZ(l, a.x, a.y, a.z)
      normals.setXYZ(r, a.x, a.y, a.z)
    }
    g.computeBoundingSphere()
    return g
  }
}
