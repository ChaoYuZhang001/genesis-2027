import * as THREE from 'three'

// All dimensions are in world metres. Shapes are cast directly into indexed
// buffers. This keeps the myriad eave tiles, fittings and strokes of the dial
// out of the scene graph and allows four sides to share a single mesh.
export const PI = Math.PI, TAU = 2 * PI
const { sin, cos, hypot, abs } = Math
const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = a => scale(a, 1 / (hypot(...a) || 1))
const normal = (a, b, c) => unit(cross(sub(b, a), sub(c, a)))
const front = [0, 0, 1]
const up = [0, 1, 0]
const origin = [0, 0, 0]

// Coordinates on a clock face. Angles increase clockwise from twelve o'clock.
export function radial(a, r, z, dx = 0) {
  return [r * sin(a) + dx * cos(a), r * cos(a) - dx * sin(a), z]
}

export function alloy(hex, metal, rough, light = 0) {
  return [...new THREE.Color(hex).toArray(), metal, rough, light]
}

export const ink = {
  gold: alloy(0xffbe65, .73, .36, .145),
  leaf: alloy(0xffda87, .66, .29, .35),
  bronze: alloy(0xb8632e, .77, .39, .097),
  brass: alloy(0x77412c, .69, .36, .04),
  lacquer: alloy(0x8c2420, .32, .37, .104),
  cherry: alloy(0x58171b, .34, .41, .05),
  wood: alloy(0x351422, .27, .46, .03),
  green: alloy(0x187777, .53, .24, .12),
  jade: alloy(0x114657, .52, .3, .1),
  shadow: alloy(0x092437, .46, .34, .07),
  night: alloy(0x0b233e, .43, .38, .13),
  rim: alloy(0x53dfd4, .46, .27, .69),
  cyan: alloy(0x5df8f1, .34, .24, 2.25),
  star: alloy(0xffe3ad, .37, .29, 2.46),
  sand: alloy(0xffbe68, .53, .31, 1.41),
  fire: alloy(0xff8136, .34, .32, 1.95),
  ember: alloy(0xff472a, .35, .36, 1.91),
  flame: alloy(0xffb643, .32, .29, 2.83),
}

export function castMaterial(time, level, chime) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide })
  mat.name = 'Xingque • cloisonné, repoussé and lamplight'
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { clockTime: time, musicPower: level, chime })
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `
      #include <common>
      attribute vec3 finish;
      varying vec3 vFinish;
      varying vec2 vDial;
      uniform float clockTime;
      uniform float chime;
      uniform float musicPower;
    `).replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float phase = position.y * 1.03 - clockTime * 8.6;
      vDial = position.xy;
      vFinish = finish;
      vFinish.z *= 0.97 + musicPower * .24 + chime * (.82 + .59 * cos(phase));
    `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `
      #include <common>
      varying vec3 vFinish;
      varying vec2 vDial;
    `).replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.x;')
      .replace('#include <roughnessmap_fragment>', `
        float roughnessFactor = vFinish.y;
        // Engine-turned guilloché on the enamel. Fade the etching when its
        // frequency approaches the pixel grid to avoid shimmer at a distance.
        if (abs(vFinish.x - .43) < .0005) {
          float radius = length(vDial);
          float angle = atan(vDial.y,vDial.x);
          float phase = radius * 74. + 3. * sin(24.*angle);
          float hatch = .5 + .5 * sin(phase);
          float grain = (1.-smoothstep(.4,2.8,fwidth(phase)))*hatch;
          diffuseColor.rgb *= 1.15 + grain * .75;
          roughnessFactor += .063 * grain;
        }
      `)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * vFinish.z;')
      .replace('#include <opaque_fragment>', `
        // Roll off specular pinpoints from the midnight flash while retaining
        // the luminance range needed by the shared HDR bloom pass.
        float peak = max(0., max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)) - 1.95);
        outgoingLight *= (1.95 + peak/(1. + .32*peak))/(1.95 + peak);
        #include <opaque_fragment>
      `)
  }
  return mat
}

export class Foundry {
  constructor(mobile) {
    this.mobile = mobile
    this.xyz = []
    this.normals = []
    this.colours = []
    this.finish = []
    this.indices = []
  }

  sculpture(name) {
    const geometry = new THREE.BufferGeometry()
    geometry.name = name
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.xyz, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colours, 3))
    geometry.setAttribute('finish', new THREE.Float32BufferAttribute(this.finish, 3))
    geometry.setIndex(this.indices)
    geometry.computeBoundingSphere()
    return geometry
  }

  vertex(p, n, c, shade = 1) {
    this.xyz.push(p[0], p[1], p[2])
    this.normals.push(n[0], n[1], n[2])
    this.colours.push(c[0] * shade, c[1] * shade, c[2] * shade)
    this.finish.push(c[3], c[4], c[5])
  }

  face(c, a, b, d, e, shade = 1) {
    const n = normal(a, b, d), i = this.xyz.length / 3
    this.vertex(a, n, c, shade)
    this.vertex(b, n, c, shade)
    this.vertex(d, n, c, shade)
    this.indices.push(i, i + 1, i + 2)
    if (e) {
      this.vertex(e, n, c, shade)
      this.indices.push(i, i + 2, i + 3)
    }
  }

  // A two-sided rectangular lintel; common framing has no hidden end caps.
  beam(c, a, b, width, depth = width, cap = false) {
    const axis = unit(sub(b, a))
    const u = unit(cross(axis, abs(axis[2]) < .98 ? front : up))
    const v = scale(cross(u, axis), depth * .5)
    const dx = scale(u, width * .5)
    const delta = [plus(dx,v), sub(v,dx), scale(plus(dx,v),-1), sub(dx,v)]
    const A = delta.map(p => plus(a,p)), B = delta.map(p => plus(b,p))
    for (let i = 0; i < 4; i++) {
      const j = (i+1)%4
      this.face(c, A[i], B[i], B[j], A[j])
    }
    if (cap) {
      this.face(c, ...A)
      this.face(c, B[3], B[2], B[1], B[0])
    }
  }

  box(c, x, y, z, w, h, d) {
    this.beam(c, [x, y - h / 2, z], [x, y + h / 2, z], w, d, true)
  }

  // Slender rods with a changing radius. Start and end usually meet fittings.
  rod(c, a, b, r0, r1 = r0, steps = 6) {
    const d = sub(b,a), axis = unit(d)
    const u = unit(cross(axis, abs(axis[2]) < .98 ? front : up)), v = cross(axis,u)
    const slope = scale(axis, (r0 - r1) / (hypot(...d) || 1))
    const start = this.xyz.length / 3
    for (let i = 0; i < steps; i++) {
      const t = TAU * i / steps
      const offset = plus(scale(u,cos(t)), scale(v,sin(t)))
      const n = unit(plus(offset,slope)), p = start + i*2, q = start + (i+1)%steps*2
      this.vertex(plus(a, scale(offset,r0)), n,c)
      this.vertex(plus(b, scale(offset,r1)), n,c)
      if (r0) this.indices.push(p, q, q+1)
      if (r1) this.indices.push(p, q+1, p+1)
    }
  }

  // Axial profile [radius, height or depth, material for next band, shade].
  // Y axis for structural mouldings, Z axis for the watchmaker's bezels.
  turn(c, profile, steps, yAxis = false, centre = origin, from = 0, span = TAU) {
    const [x0,y0,z0] = centre
    const closed = span === TAU
    for (let k = 1; k < profile.length; k++) {
      const [r0,h0,tint = c,shade = 1] = profile[k-1], [r1,h1] = profile[k]
      const dr = r1-r0, dh = h1-h0, len = hypot(dr,dh)
      const na = (yAxis ? dh : -dh) / len, nb = (yAxis ? -dr : dr) / len
      const start = this.xyz.length / 3
      for (let j = 0; j <= steps; j++) {
        if (j < steps || !closed) {
          const a = from + span*j/steps, s = sin(a), f = cos(a)
          if (yAxis) {
            const n = [na*s, nb, na*f]
            this.vertex([x0+s*r0, y0+h0, z0+f*r0],n,tint,shade)
            this.vertex([x0+s*r1, y0+h1, z0+f*r1],n,tint,shade)
          } else {
            const n = [na*s, na*f, nb]
            this.vertex([x0+s*r0, y0+f*r0, z0+h0],n,tint,shade)
            this.vertex([x0+s*r1, y0+f*r1, z0+h1],n,tint,shade)
          }
        }
        if (j < steps) {
          const p = start + j*2, q = closed && j+1 === steps ? start : p+2
          if (r0) this.indices.push(p,q,q+1)
          if (r1) this.indices.push(p,q+1,p+1)
        }
      }
    }
  }

  ring(c, r0, r1, z, steps = this.mobile ? 64 : 112, centre, from, span) {
    this.turn(c, [[r0,z],[r1,z]], steps, false, centre, from, span)
  }

  // Relief on a vertical plane. The outline must be convex or star-convex
  // about its first point. The back faces are buried in the enamel.
  stamp(c, xy, z, depth = 0) {
    const start = this.xyz.length/3, count = xy.length
    let area = 0
    for (let i = 0; i < count; i++) {
      const p = xy[i], q = xy[(i+1)%count]
      area += p[0]*q[1]-q[0]*p[1]
    }
    const list = area < 0 ? [...xy].reverse() : xy
    for (let j = 0; j < count; j++) {
      this.vertex([list[j][0],list[j][1],z],front,c)
      if (j > 1) this.indices.push(start,start+j-1,start+j)
    }
    if (depth) {
      for (let j = 0; j < count; j++) {
        const [ax,ay] = list[j], [bx,by] = list[(j+1)%count]
        this.face(c,[ax,ay,z],[ax,ay,z-depth],[bx,by,z-depth],[bx,by,z],.54)
      }
    }
  }

  inlay(c, a, shape, z, depth = 0) {
    const C = cos(a), S = sin(a)
    this.stamp(c, shape.map(([x,y]) => [x*C+y*S,y*C-x*S]), z, depth)
  }

  tick(c,a,r0,r1,width,z,depth = 0) {
    const w = width/2
    this.inlay(c,a,[[-w,r0],[w,r0],[w,r1],[-w,r1]],z,depth)
  }

  gem(c,x,y,z,rx,ry,depth) {
    const apex = [x,y,z+depth]
    const corners = [[x,y+ry,z],[x-rx,y,z],[x,y-ry,z],[x+rx,y,z]]
    for (let i=0; i<4; i++) {
      this.face(c,apex,corners[i],corners[(i+1)&3],null,[1,.62,.71,.9][i])
    }
  }
}
