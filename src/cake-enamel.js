import * as THREE from 'three'
import { TAU } from './cake-form.js'

// One material with per-vertex finish. The engraved bands use the local WebP
// as both albedo and an emission mask; berry seeds use the fruit's own UVs.
export function enamel(texture, signals) {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, envMapIntensity: 1.05, roughness: 1, metalness: 1
  })
  material.name = 'Celadon, champagne gold, spun sugar'
  if (texture) {
    if (texture.wrapS !== THREE.MirroredRepeatWrapping) {
      texture.wrapS = THREE.MirroredRepeatWrapping
      texture.needsUpdate = true
    }
    material.defines = { ...material.defines, HAS_CAKE_ENGRAVING: 1 }
  }
  material.customProgramCacheKey = () => 'genesis-enamel-' + Number(!!texture)
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, signals, { cakeEngraving: { value: texture } })
    shader.vertexShader = /* glsl */ `
      attribute vec4 varnish;
      varying vec4 vVarnish;
      varying vec2 vCut;
    ` + shader.vertexShader.replace('#include <uv_vertex>', /* glsl */ `
      #include <uv_vertex>
      vVarnish = varnish;
      vCut = uv;
    `)
    shader.fragmentShader = /* glsl */ `
      varying vec4 vVarnish;
      varying vec2 vCut;
      uniform float cakeBeat, cakeWick;
      uniform vec3 cakeLight;
      uniform sampler2D cakeEngraving;
    ` + shader.fragmentShader
      .replace('#include <metalnessmap_fragment>', /* glsl */ `
        #include <metalnessmap_fragment>
        roughnessFactor = vVarnish.x;
        metalnessFactor = vVarnish.y;
        vec3 glaze = diffuseColor.rgb;
        float recess = 1.0;
        #ifdef HAS_CAKE_ENGRAVING
          if (abs(vVarnish.w - 1.0) < 0.25 || abs(vVarnish.w - 4.0) < 0.25) {
            vec3 pattern = texture2D(cakeEngraving, vCut).rgb;
            float relief = dot(pattern, vec3(0.45, 0.38, 0.17));
            bool cogwell = vVarnish.w > 3.5;
            vec3 highlight = pattern * vec3(1.15, 0.91, 0.75);
            vec3 enamel = mix(vec3(0.009, 0.13, 0.121), highlight, smoothstep(0.12, 0.46, relief));
            diffuseColor.rgb = cogwell ? glaze * 0.48 + highlight * 0.227 : enamel;
            roughnessFactor = mix(0.48, 0.19, relief);
            metalnessFactor = mix(0.41, 0.82, relief);
            totalEmissiveRadiance += (cogwell ? highlight * 0.074 : enamel * 0.257) * cakeBeat;
          }
          if (abs(vVarnish.w - 6.0) < 0.25) {
            vec3 engraving = texture2D(cakeEngraving, vCut).rgb;
            float gilding = smoothstep(0.15, 0.71, engraving.r);
            diffuseColor.rgb = mix(glaze, vec3(1.0, 0.58, 0.195), 0.76 * gilding);
            roughnessFactor = mix(0.41, 0.21, gilding);
            metalnessFactor = mix(0.04, 0.72, gilding);
          }
        #endif
        if (abs(vVarnish.w - 7.0) < 0.25) {
          // The exposed plate is a planisphere before the first tier lands.
          float r = length(vCut);
          float a = atan(vCut.x, vCut.y) * 0.15915494;
          float divisions = abs(fract(a * 60.0 + 0.5) - 0.5);
          float ruler = (1.0 - smoothstep(0.03, 0.12, divisions)) *
                        smoothstep(0.64, 0.81, r) * (1.0 - smoothstep(0.91, 0.94, r));
          float bands = min(abs(r - 0.69), min(abs(r - 0.93), abs(r - 0.46)));
          float lotus = abs(r - 0.38 - 0.18 * cos(50.26548 * a));
          float line = min(bands, lotus);
          float cut = 1.0 - smoothstep(0.001, 0.008 + fwidth(line), line);
          #ifdef HAS_CAKE_ENGRAVING
            diffuseColor.rgb += 0.274 * texture2D(cakeEngraving, vCut * 0.5 + 0.5).rgb;
          #endif
          totalEmissiveRadiance += vec3(1.74, 0.76, 0.27) * max(cut, ruler) * cakeBeat;
        }
        if (abs(vVarnish.w - 2.0) < 0.25) {
          vec2 lattice = vec2(10.0, 5.0) * vCut;
          float detail = 1.0 - smoothstep(0.15, 0.7, length(fwidth(lattice)));
          lattice.x += 0.5 * mod(floor(lattice.y), 2.0);
          vec2 d = fract(lattice) - 0.5;
          float pit = length(d * vec2(1.6, 1.0));
          float hole = (1.0 - smoothstep(0.08, 0.35, pit)) * detail;
          vec3 skin = glaze * (1.0 - 0.55 * hole);
          float seed = (1.0 - smoothstep(0.04, 0.16, pit)) * detail;
          diffuseColor.rgb = mix(skin, vec3(1.0, 0.43, 0.12), 0.8 * seed);
          roughnessFactor += 0.28 * hole;
        }
        if (abs(vVarnish.w - 3.0) < 0.25) {
          // Contact patches underneath the berries and cream, in tier space.
          vec2 p = vec2(fract(vCut.x + 0.20) - 0.20, vCut.y);
          vec2 fruit = (p - vec2(0.0, 0.212)) * vec2(4.45, 3.1);
          vec2 piped = (p - vec2(0.29, 0.342)) * vec2(6.9, 3.2);
          vec2 berry = (p - vec2(0.59, 0.311)) * vec2(6.5, 3.4);
          float ao = min(dot(fruit, fruit), min(dot(piped, piped), dot(berry, berry)));
          recess *= mix(0.18, 1.0, smoothstep(0.0, 1.43, ao));
          recess *= mix(1.0, 0.28, smoothstep(0.58, 1.1, vCut.y));
        }
        if (abs(vVarnish.w - 5.0) < 0.25) {
          float vein = sin(37.0 * vCut.x + 1.87 * sin(7.0 * vCut.y));
          diffuseColor.rgb *= 0.975 + 0.025 * vein;
          totalEmissiveRadiance += glaze * (0.055 + 0.091 * smoothstep(0.54, 0.99, vCut.y));
        }
        float emit = mix(0.46, cakeBeat, smoothstep(0.32, 1.3, vVarnish.z));
        totalEmissiveRadiance += glaze * vVarnish.z * emit;
      `)
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        #include <normal_fragment_maps>
        // Local inverse-square candle bounce, independent of scene light counts.
        vec3 delta = (viewMatrix * vec4(cakeLight, 1.0)).xyz + vViewPosition;
        float d2 = dot(delta, delta);
        float ndl = max(dot(normal, delta * inversesqrt(max(d2, 0.0001))), 0.0);
        vec3 amber = vec3(1.0, 0.42, 0.14) * (1.34 * cakeWick / (0.74 + d2));
        totalEmissiveRadiance += amber * glaze * (0.24 + 0.76 * ndl);
      `)
      .replace('#include <aomap_fragment>', /* glsl */ `
        #include <aomap_fragment>
        // Occlude the skylight more strongly than the directional key. This
        // keeps a readable dark side to each fold without suppressing glints.
        reflectedLight.directDiffuse *= 0.78 * recess;
        reflectedLight.indirectDiffuse *= 0.39 * recess;
        reflectedLight.directSpecular *= mix(0.53, 0.86, metalnessFactor) * recess;
        reflectedLight.indirectSpecular *= mix(0.46, 0.74, metalnessFactor) * recess;
        totalEmissiveRadiance *= recess;
      `)
  }
  return material
}

export function wickFire(signals, mobile) {
  const holder = new THREE.Group()
  holder.name = 'Living flame'
  // The tip moves in model space. A hot inner surface and cooler edges keep
  // the silhouette readable from every azimuth, including a close orbit.
  const contour = []
  const rows = mobile ? 12 : 20
  for (let i = 0; i <= rows; i++) {
    const h = i / rows
    const r = 0.3 * Math.pow(Math.sin(Math.PI * h), 0.64) * (1 - h * 0.79)
    contour.push(new THREE.Vector2(Math.max(0.0001, r), 1.07 * h))
  }
  const flame = new THREE.Mesh(
    new THREE.LatheGeometry(contour, mobile ? 12 : 24, 0, TAU),
    new THREE.ShaderMaterial({
      uniforms: signals,
      vertexShader: /* glsl */ `
        uniform float cakeTime, cakeWick;
        varying float height, centre;
        void main() {
          float h = position.y / 1.07;
          float s = cakeTime + 0.1 * sin(cakeTime * 2.73);
          vec3 p = position;
          p.xz *= 1.0 + 0.05 * cos(11.0 * s);
          p.y *= 0.93 + 0.055 * sin(12.3 * s) + 0.032 * cos(17.1 * s);
          p.x += h*h * (0.07 * sin(6.8*s) + 0.04 * sin(12.5*s + h*3.3));
          p.z += h*h * (0.043 * cos(7.4*s) + 0.02 * sin(18.0*s));
          p.x += h * (1.0 - cakeWick) * 0.78;
          p *= vec3(sqrt(cakeWick), cakeWick, sqrt(cakeWick));
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          centre = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
          height = h;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float height, centre;
        uniform float cakeWick;
        void main() {
          float heart = smoothstep(0.22, 0.95, centre) * (1.0 - smoothstep(0.3, 0.84, height));
          vec3 core = mix(vec3(3.48, 0.48, 0.047), vec3(5.18, 3.01, 0.95), heart);
          core = mix(vec3(0.28, 0.51, 2.9), core, smoothstep(0.01, 0.17, height));
          gl_FragColor = vec4(core * cakeWick, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    })
  )
  holder.add(flame)

  // Only the atmospheric scatter is camera-facing. It is evaluated from the
  // current flame state and produces a faint curl of smoke after a wish.
  const scatter = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, uniforms: signals,
    vertexShader: /* glsl */ `
      varying vec2 p;
      void main() {
        vec4 mv = modelViewMatrix * vec4(0.0, 0.61, 0.0, 1.0);
        mv.xy += position.xy * length(modelMatrix[0].xyz);
        gl_Position = projectionMatrix * mv;
        p = position.xy;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 p;
      uniform float cakeTime, cakeWick, cakeSmoke;
      void main() {
        vec2 q = p + vec2(-0.03*sin(6.8*cakeTime), 0.18);
        float r = length(q * vec2(1.0, 0.89));
        float g = exp(-4.7*r) + 0.09*exp(-2.1*r*r);
        vec3 glow = vec3(1.65, 0.46, 0.075) * g * cakeWick;
        float h = p.y + 0.55;
        float drift = 0.17*h*sin(6.9*h - 2.6*cakeTime) + 0.1*h;
        float w = 0.012 + 0.07 * max(0.0, h);
        float f = (p.x - drift) / w;
        float smoke = exp(-f*f) * smoothstep(0.0, 0.13, h) * (1.0 - smoothstep(0.1, 1.9, h));
        glow += vec3(0.105, 0.13, 0.17) * smoke * cakeSmoke;
        gl_FragColor = vec4(glow, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }))
  scatter.renderOrder = 4
  holder.add(scatter)
  return holder
}
