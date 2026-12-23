import * as THREE from 'three'
import { Foundry, PI, TAU, castMaterial, ink as C } from './tower-foundry.js'
import { clockwork } from './tower-dial.js'
import { architecture, lamp, turret, turretOffset } from './tower-pavilion.js'

const silence = {low:0,mid:0,high:0}

/**
 * The floating pavilion. All four facades instance the same glazed tiles and
 * joinery. Each moving assembly has just one pair of matrices, never a
 * per-tooth or per-hand-stroke object. Seeking is independent of frame rate.
 */
export function makeTower({ mobile = false } = {}) {
  const group = new THREE.Group()
  group.name = '星阙 • The sidereal tower'
  const clock = {value:0}, level = {value:0}, chime = {value:0}
  const material = castMaterial(clock, level, chime)
  const movements = []
  const position = new THREE.Matrix4(), work = new THREE.Matrix4()
  function cast(name,draft,bases,spin,axis = 'z') {
    const mesh = new THREE.InstancedMesh(draft.sculpture(name),material,bases.length)
    mesh.name = name
    const turn = t => {
      if (axis === 'z') position.makeRotationZ(spin(t))
      else position.makeRotationY(spin(t))
      for (let i=0; i<bases.length; i++) {
        work.multiplyMatrices(bases[i],position)
        mesh.setMatrixAt(i,work)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
    if (spin) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      movements.push(turn)
      turn(0)
    } else bases.forEach((base,i) => mesh.setMatrixAt(i,base))
    mesh.computeBoundingSphere()
    if (spin) {
      // Enclose eccentric counterweights at all possible clock readings.
      mesh.boundingSphere.radius += mesh.geometry.boundingSphere.center.length()*2
    }
    group.add(mesh)
  }
  function pair(name,draft,lateral,x = 0,y = 0,spin) {
    const offset = new THREE.Matrix4().makeTranslation(x,14+y,4.82)
    cast(name,draft,[0,PI].map(a => new THREE.Matrix4()
      .makeRotationY(a + (lateral ? PI/2 : 0)).multiply(offset)),spin)
  }
  clockwork(mobile,pair)
  const quarters = [0,1,2,3].map(i => new THREE.Matrix4().makeRotationY(i*PI/2))
  const wing = new Foundry(mobile)
  const hub = new Foundry(mobile)
  const swing = dt => dt<0 ? 0 : Math.exp(-.827*dt)*Math.sin(5.26*dt)
  function hang(x,h,z,k,drop) {
    const lantern = new Foundry(mobile)
    lamp(lantern,k,drop)
    const hooks=quarters.map(q=>q.clone().multiply(new THREE.Matrix4().makeTranslation(x,h,z))
      .multiply(new THREE.Matrix4().makeRotationY(PI/4)))
    cast('Silk lanterns',lantern,hooks,t=>.023*Math.sin(t*1.57+h)+.032*Math.sin(t*2.11+k)+.086*swing(t-60))
  }
  architecture(wing,hub,hang)
  cast('Four flying eaves',wing,quarters)
  cast('Lotus and finial',hub,[new THREE.Matrix4()])
  const bell = new Foundry(mobile)
  const pavilion = new Foundry(mobile)
  turret(pavilion,bell)
  const corners = quarters.map(q => q.clone()
    .multiply(new THREE.Matrix4().makeTranslation(turretOffset,0,turretOffset))
    .scale(new THREE.Vector3(.753,1,.753)))
  cast('Corner belfries',pavilion,corners)
  const pivots = corners.map(q=>q.clone().multiply(new THREE.Matrix4().makeTranslation(0,14,0)))
  cast('Temple bells',bell,pivots,t=>.085*swing(t-3)+.14*swing(t-60)+.004*Math.sin(1.79*t))

  // The underside has an independent, slowly turning escapement race.
  const race = new Foundry(mobile)
  const n = mobile?12:22
  race.turn(C.gold,[[4.116,4.064],[4.178,4.235,C.jade],[4.286,4.315,C.leaf],[4.336,4.289]],n,true,undefined,-PI/4,PI/2)
  for (let i=0;i<n;i++) {
    const a = i*TAU/(4*n)
    race.turn(i%3===0 ? C.star : C.sand,[[4.171,4.121],[4.207,4.212]],1,true,undefined,a,TAU/(7*n))
  }
  cast('Floating minute race',race,quarters,t=>.147*t,'y')

  return {
    group,
    update(t,energy=silence) {
      clock.value = t
      level.value = .6*energy.low + .24*energy.mid + .16*energy.high
      chime.value = t >= 60 ? Math.exp(-1.08*(t-60)) : .36*Math.exp(1.35*(t-60))
      for (const movement of movements) movement(t)
    },
    dispose() {
      for (const mesh of group.children) {
        mesh.geometry.dispose()
        mesh.dispose()
      }
      material.dispose()
      group.removeFromParent()
    }
  }
}
