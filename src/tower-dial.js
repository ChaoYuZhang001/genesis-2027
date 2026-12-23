import { Foundry, PI, TAU, radial, alloy, ink as C } from './tower-foundry.js'

const { sin, cos, floor } = Math
const deg = PI / 180
const gearPitch = .035
const satin = alloy(0xd48d42,.69,.416,.129)
const silver = alloy(0xdeeee9,.54,.32,1.16)

// Roman capitals cast stroke by stroke. Each glyph sits on its own tangent.
function numerals(dial) {
  const values = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
  const widths = { I: .172, V: .374, X: .362 }
  const dist = 3.427
  values.forEach((letters, i) => {
    let cursor = -[...letters].reduce((n,g) => n+widths[g], 0) / 2
    for (const letter of letters) {
      const w = widths[letter]
      const angle = i * TAU / 12 + (cursor + w * .5) / dist
      cursor += w
      const stroke = (left,right,width) => {
        const r0 = dist - .255, r1 = dist + .255
        dial.inlay(C.sand, angle, [[left-width,r0],[left+width,r0],[right+width,r1],[right-width,r1]],.046,dial.mobile ? 0 : .046)
      }
      const serif = (x,sign,halfWidth) => {
        const y = dist + sign*.255
        dial.inlay(C.sand, angle, [[x-halfWidth,y],[x+halfWidth,y],[x+halfWidth*.66,y-sign*.029],[x-halfWidth*.66,y-sign*.029]],.048)
      }
      if (letter === 'I') {
        stroke(0,0,.033)
        serif(0,-1,.077)
        serif(0, 1,.077)
      } else {
        const v = letter === 'V'
        stroke(v ? 0 : .126,-.128,.035)
        stroke(v ? 0 : -.126,.128,.018)
        for (const k of [-1,1]) {
          serif(.127*k,1,.068)
          if (!v) serif(.127*k,-1,.068)
        }
      }
    }
  })
}

function casing(d, full) {
  const N = d.mobile ? 60 : 120
  d.turn(C.night,[
    [0,-.174],[2.86,-.174,C.bronze],[2.923,-.116,C.gold],[2.95,-.015,C.sand],
    [2.986,.004,C.night],[3.77,.004,C.gold],[3.812,.023,C.shadow],
    [4.153,.023,C.leaf],[4.208,.085,C.gold],[4.266,.085,C.bronze],[4.3,.003,C.jade],
    [4.431,.003,C.gold],[4.47,.068,C.leaf],[4.522,.068,C.bronze],[4.57,-.046,C.brass],
    [4.57,-.555]
  ],N)
  d.ring(C.star,4.196,4.225,.099,N)
  if (!d.mobile) {
    d.turn(C.bronze,[[4.571,-.129],[4.596,-.158,C.gold],[4.596,-.197,C.bronze],[4.571,-.224]],N)
    d.turn(C.brass,[[4.571,-.353],[4.639,-.397,C.gold],[4.639,-.441,C.bronze],[4.571,-.483]],N)
    d.ring(C.brass,3.711,3.727,.011,N)
    d.ring(C.leaf,3.117,3.126,.021,N)
  }
  d.ring(C.bronze,3.048,3.068,.014,N)
  d.ring(C.sand,3.785,3.8,.029,N)
  for (let i=0; i<60; i++) {
    const a = TAU*i/60, major = i%5===0
    d.tick(major?C.star:C.sand,a,major?3.826:3.942,4.11,major?.075:.036,.061,major?.038:0)
    if (!d.mobile || major) d.inlay(major?C.sand:C.gold,a,[[0,4.291],[.054,4.365],[0,4.425],[-.054,4.365]],.054,major?.051:0)
    if (!d.mobile) {
      d.tick(C.bronze,a+PI/60,4.324,4.404,.017,.026)
      d.tick(C.gold,a+PI/60,3.073,3.118,.027,.014)
      d.inlay(C.bronze,a+PI/60,[[0,4.305],[.067,4.352],[0,4.421],[-.067,4.352]],.029)
    }
    if (major) {
      const points = [[0,2.77],[.102,2.966],[0,3.12],[-.102,2.966]]
      d.inlay(C.leaf,a,points,.065,.06)
      d.inlay(C.rim,a,points.map(([x,y])=>[x*.59,2.96+(y-2.96)*.58]),.068)
    }
    if (i%15===0) {
      d.inlay(C.brass,a,[[-.38,4.29],[.38,4.29],[.27,4.53],[0,4.745],[-.27,4.53]],.111,.23)
      d.inlay(C.gold,a,[[-.27,4.36],[0,4.236],[.27,4.36],[0,4.674]],.124,.014)
      d.inlay(C.cyan,a,[[-.116,4.395],[0,4.296],[.116,4.395],[0,4.563]],.14,.014)
    }
  }
  if (full) numerals(d)
  else {
    // The lateral dials are pierced twelve-petal rose windows.
    for (let i=0;i<12;i++) {
      const a = TAU*i/12
      for (const sign of [-1,1]) {
        d.inlay(C.green,a,[[0,3.13],[.77*sign,3.21],[.573*sign,3.53],[0,3.714]],.028)
        d.inlay(C.gold,a,[[0,3.173],[.768*sign,3.205],[0,3.639]],.034)
        d.inlay(C.jade,a,[[0,3.216],[.584*sign,3.24],[0,3.547]],.043)
      }
      d.inlay(C.sand,a,[[-.157,3.342],[0,3.211],[.157,3.342],[0,3.532]],.049)
    }
  }
}

// A recessed lunar aperture balances the seven-star ladle. The moon is a
// crescent of brass-backed silver, modelled as a strip between two arcs.
function moonWindow(d) {
  const x=-1.072,y=-1.696
  const n=d.mobile?20:32
  d.turn(C.gold,[
    [0,-.108,C.shadow],[.388,-.108,C.brass],[.402,-.083,C.leaf],[.418,-.075],
    [.449,-.097,C.bronze],[.449,-.164]
  ],n,false,[x,y,0])
  const arc=(a,k)=>[x-.283*sin(a)*k,y+.283*cos(a),-.067]
  for (let i=0;i<n;i++) {
    const a=i*PI/n, b=(i+1)*PI/n
    const p=arc(a,1),q=arc(b,1)
    if(i===0)d.face(silver,p,q,arc(b,.379))
    else if(i+1===n)d.face(silver,p,q,arc(a,.379))
    else d.face(silver,p,q,arc(b,.379),arc(a,.379))
    d.face(C.gold,q,p,[p[0],p[1],-.112],[q[0],q[1],-.112])
  }
  d.gem(C.star,x+.133,y+.041,-.093,.069,.094,.061)
  d.gem(C.rim,x+.187,y-.12,-.093,.023,.038,.023)
  d.gem(C.rim,x+.004,y+.173,-.093,.018,.031,.022)
}

function firmament(d) {
  const n = d.mobile ? 60 : 100
  for (const r of [.76,1.58,2.343,2.778]) d.ring(C.gold,r-.009,r+.009,-.159,n)
  for (let i=0; i<24; i++) {
    const a = TAU*i/24
    d.tick(i%2===0?C.gold:C.brass,a,.45,2.87,.012,-.151)
    for (let j=0; j<3; j++) {
      const b = a + (.102 + sin(j*6.53 + i*42.633)*.093)
      const r = 1.72 + cos(i*6.75+j*9.218)*1.01
      const [x,y] = radial(b,r,-.143)
      const w = j===0 ? .023 : .014
      d.stamp(j===0?C.star:C.rim,[[x-w,y],[x,y+w],[x+w,y],[x,y-w]],-.145)
    }
  }
  // A seven-star ladle on the upper left of the navy enamel.
  const stars = [[-2.53,.692],[-2.268,1.07],[-1.783,1.173],[-1.458,1.553],[-1.475,2.173],[-.873,2.405],[-.624,1.604]]
  for (let i=0;i<stars.length;i++) {
    const [x,y] = stars[i]
    const next = stars[i===stars.length-1?3:i+1]
    d.beam(C.rim,[x,y,-.115],[...next,-.115],.013,.008)
    d.gem(C.star,x,y,-.109,.065,.081,.045)
  }
}

function wheel(mobile, teeth) {
  const g = new Foundry(mobile)
  const R = gearPitch*teeth
  const hub = Math.min(.168,R*.315), edge = R-.051
  const steps = mobile ? teeth : 2*teeth
  g.turn(C.bronze,[[hub,-.117],[hub*.98,-.067,C.gold],[hub*1.157,-.04],[hub*1.157,-.135]],mobile ? 10 : 18)
  g.turn(satin,[[edge-.124*R,-.14],[edge-.124*R,-.047],[edge,-.047,C.bronze],[edge,-.132]],steps)
  if(!mobile) {
    g.ring(C.leaf,edge-.121*R,edge-.099*R,-.043,steps)
    g.ring(C.bronze,edge-.056*R,edge-.03*R,-.043,steps)
  }
  for (let i=0; i<teeth; i++) {
    const a = i*TAU/teeth
    g.inlay(satin,a,[[-.057,R-.057],[.057,R-.057],[.037,R+.044],[-.037,R+.044]],-.043,mobile?0:.073)
    if(!mobile) g.inlay(C.leaf,a,[[-.038,R+.027],[.038,R+.027],[.037,R+.044],[-.037,R+.044]],-.041)
  }
  const spokes = teeth > 18 ? 6 : 5
  for (let j=0;j<spokes;j++) {
    const a = j*TAU/spokes
    g.inlay(satin,a,[[-.053,hub],[.053,hub],[.076,edge-.034],[-.076,edge-.034]],-.055,.052)
    g.tick(C.bronze,a,hub+.021,edge-.081,.027,-.052)
    if (!mobile) {
      g.tick(C.leaf,a,edge-.099*R,edge-.06*R,.034,-.041)
      const [x,y]=radial(a,edge-.078*R,0)
      g.gem(C.leaf,x,y,-.041,.025,.023,.017)
      g.inlay(C.gold,a,[[-.067,edge-.091],[-.123,edge-.071*R],[-.046,edge-.071*R]],-.049)
      g.inlay(C.gold,a,[[.067,edge-.091],[.123,edge-.071*R],[.046,edge-.071*R]],-.049)
    }
  }
  return g
}

function train(d,pair) {
  // The same circular pitch keeps the planetary pinions locked to the sun.
  const sunTeeth = 24
  const baseRate = t => -.145*t - .32*Math.atan((t-60)*2.3)
  for (const [teeth,angle] of [[sunTeeth,0],[17,-105],[20,148],[16,49]]) {
    const a = deg*angle
    const [x,y] = radial(a,angle ? (sunTeeth+teeth)*gearPitch : 0,0)
    const shift = PI/teeth - a - PI - a*sunTeeth/teeth
    const rotation = angle ? t => shift - baseRate(t)*sunTeeth / teeth : baseRate
    pair('Escapement • '+teeth, wheel(d.mobile,teeth),false,x,y,rotation)
    if (angle) {
      d.turn(C.bronze,[[0,.035,C.rim],[.032,.035,C.jade],[.041,.02,C.leaf],[.101,.018,C.bronze],
        [.124,-.007],[.124,-.028,C.leaf],[.084,-.039],[.084,-.15]],d.mobile?10:18,false,[x,y,0])
      if(!d.mobile) {
        d.ring(C.brass,.134,.146,-.14,18,[x,y,0])
        d.ring(C.bronze,teeth*gearPitch+.008,teeth*gearPitch+.024,-.127,36,[x,y,0])
      }
    }
  }
}

function zodiac(mobile) {
  const d = new Foundry(mobile)
  d.ring(C.gold,2.528,2.555,.013)
  d.ring(C.leaf,2.669,2.691,.013)
  for (let i=0; i<72; i++) {
    const a = TAU*i/72
    if (i%6===0) {
      d.inlay(C.gold,a,[[0,2.364],[.112,2.608],[0,2.826],[-.112,2.608]],.041,.035)
      d.inlay(C.rim,a,[[0,2.454],[.054,2.608],[0,2.744],[-.054,2.608]],.048)
    } else d.tick(C.gold,a,2.579,2.643,.027,.018)
  }
  return d
}

function hands(mobile,pair) {
  const hour = new Foundry(mobile)
  hour.inlay(C.bronze,0,[[-.15,-.62],[.15,-.62],[.177,1.55],[0,2.323],[-.177,1.55]],.131,.061)
  hour.inlay(C.leaf,0,[[-.096,-.55],[.096,-.55],[.137,1.55],[0,2.251],[-.137,1.55]],.139)
  hour.inlay(C.green,0,[[0,1.04],[.227,1.536],[0,2.184],[-.227,1.536]],.151,.041)
  hour.inlay(C.rim,0,[[0,1.197],[.13,1.536],[0,1.968],[-.13,1.536]],.155)
  hour.ring(C.gold,.139,.228,.144,24,[0,-.779,0])
  pair('Hours',hour,false,0,0,t => TAU*(60-t)/43200)
  const minute = new Foundry(mobile)
  minute.inlay(C.bronze,0,[[-.081,-.693],[.081,-.693],[.094,2.762],[0,3.142],[-.094,2.762]],.235,.062)
  minute.inlay(C.sand,0,[[-.048,-.645],[.048,-.645],[.054,2.69],[0,3.116],[-.054,2.69]],.242)
  minute.inlay(C.gold,0,[[0,2.17],[.171,2.579],[0,3.186],[-.171,2.579]],.255,.073)
  minute.inlay(C.star,0,[[0,2.295],[.108,2.579],[0,3.021],[-.108,2.579]],.262)
  minute.inlay(C.sand,0,[[-.11,-.676],[0,-1.09],[.11,-.676],[0,-.503]],.258,.041)
  pair('Minutes',minute,false,0,0,t => TAU*(60-t)/3600)
  const sec = new Foundry(mobile)
  sec.tick(C.bronze,0,-1.325,3.88,.069,.342,.047)
  sec.tick(C.ember,0,-1.325,3.89,.038,.348)
  sec.ring(C.gold,.146,.196,.359,24,[0,-1.276,0])
  sec.ring(C.fire,.063,.132,.36,20,[0,-1.276,0])
  sec.inlay(C.gold,0,[[0,3.036],[.103,3.496],[0,4.141],[-.103,3.496]],.359,.039)
  sec.inlay(C.fire,0,[[0,3.169],[.07,3.5],[0,4.06],[-.07,3.5]],.367)
  sec.gem(C.star,0,3.492,.373,.036,.092,.02)
  pair('Deadbeat seconds',sec,false,0,0,t => {
    const whole = floor(t), advance = Math.max(0,(t-whole-.9)*10)
    // A brief spring rebound. The hands coincide at the onset of the chime.
    const tick = whole + advance*advance*(3.72 - advance*2.72)
    return -TAU*tick/60
  })
}

function crown(d) {
  d.turn(C.gold,[
    [0,.531,C.star],[.076,.525,C.cyan],[.127,.495,C.green],[.162,.459,C.leaf],
    [.201,.462,C.bronze],[.211,.401,C.gold],[.265,.392,C.brass],[.27,.362],[.114,.35],[.114,-.119]
  ],d.mobile ? 16 : 32)
  d.ring(C.sand,.172,.194,.47,32)
}

function astrolabe(d,pair) {
  const N = d.mobile ? 36 : 72
  d.turn(C.gold,[[0,.642,C.star],[.271,.575,C.fire],[.473,.318],[.499,.094],[.689,.09,C.bronze],[.718,-.065]],N)
  d.ring(C.sand,.83,.854,-.074,N)
  d.ring(C.rim,2.54,2.558,-.081,N)
  const sun = new Foundry(d.mobile)
  for (let j=0; j<16; j++) {
    const a = j*TAU/16
    const end = j%4===0?2.598:j%2===0?2.064:1.384
    sun.inlay(C.gold,a,[[-.21,.628],[0,.479],[.21,.628],[0,end]],.04,d.mobile ? 0 : .08)
    sun.inlay(C.green,a,[[0,.54],[.132,.697],[0,end-.165],[-.132,.697]],.043)
    sun.tick(C.sand,a,.708,end-.221,.031,.046)
    const [x,y] = radial(a,2.397,0)
    if (j%2) sun.gem(C.star,x,y,.057,.06,.089,.047)
  }
  pair('Solar compass',sun,true,0,0,t=>.071*t)
  // Two sloped, intersecting armillary orbits. These are actual metal hoops.
  for (const dir of [-1,1]) {
    const band = new Foundry(d.mobile)
    const a = dir*.546
    function point(t) {
      const x = 2.743*sin(t), y = 1.099*cos(t)
      return [x*cos(a)+y*sin(a),y*cos(a)-x*sin(a),.74+.371*cos(t)]
    }
    const count = d.mobile?32:56
    for (let j=0; j<count; j++) band.rod(C.leaf,point(j*TAU/count),point((j+1)*TAU/count),.033,.033,4)
    const p = point(.85 * dir)
    band.turn(dir===1?C.cyan:C.flame,[[0,-.169],[.134,-.086],[.166,0],[.134,.086],[0,.169]],10,true,p)
    pair('Lunar orbit',band,true,0,0,t => dir*.169*t)
  }
}

export function clockwork(mobile,pair) {
  const d = new Foundry(mobile)
  casing(d,true)
  firmament(d)
  moonWindow(d)
  train(d,pair)
  pair('Zodiac',zodiac(mobile),false,0,0,t=>.032*t)
  hands(mobile,pair)
  crown(d)
  pair('Sidereal clock',d,false)
  const s = new Foundry(mobile)
  casing(s,false)
  firmament(s)
  astrolabe(s,pair)
  pair('Solar dial',s,true)
}
