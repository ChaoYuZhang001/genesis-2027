import { PI, TAU, ink as C } from './tower-foundry.js'

const { abs, sin, cos, pow } = Math
const signs = [-1,1]

// A corner carries one lamp only. The adjoining wing is an instance of this
// one, rotated by a quarter turn. A stepped silk profile makes the belly read
// as warm light through red lacquer, even without local point lights.
export function lamp(d,k,drop) {
  const x=0,top=0,z=0
  const y = top-drop-.54*k
  const n = d.mobile?8:14
  d.rod(C.gold,[x,top,z],[x,y+.49*k,z],k*.019,k*.019,4)
  d.turn(C.lacquer,[
    [0,-.59,C.gold],[.193,-.54,C.bronze],[.21,-.43,C.gold],[.249,-.415,C.ember,.31],
    [.339,-.299,C.ember,.78],[.404,-.146,C.fire,.93],[.421,0,C.fire,.93],
    [.404,.146,C.ember,.78],[.339,.299,C.ember,.31],[.249,.415,C.leaf],
    [.214,.446,C.bronze],[.187,.521,C.gold],[0,.574]
  ].map(([r,h,c,s])=>[r*k,h*k,c,s]),n,true,[x,y,z])
  if (!d.mobile) for (let j=0;j<n;j+=2) {
    const a = j*TAU/n
    const tip = h => [x+sin(a)*k*(.428-h*h*.93),y+k*h,z+cos(a)*k*(.428-h*h*.93)]
    for (let i=-2;i<2;i++) d.rod(C.cherry,tip(i*.202),tip((i+1)*.202),.012*k,.012*k,3)
  }
  const fringe = y-.54*k
  d.rod(C.gold,[x,fringe,z],[x,fringe-.138*k,z],.059*k,.059*k,5)
  d.rod(C.lacquer,[x,fringe-.12*k,z],[x,fringe-.771*k,z],.054*k,.101*k,7)
  d.rod(C.sand,[x,fringe-.2*k,z],[x,fringe-.253*k,z],.068*k,.066*k,7)
}

function bracket(d,x,y,z,k) {
  const dz = z+.43*k
  d.box(C.bronze,x,y,z,.714*k,.178*k,.574*k)
  d.box(C.lacquer,x,y+.164*k,z,.956*k,.193*k,.509*k)
  d.box(C.gold,x,y+.253*k,z,.981*k,.053*k,.531*k)
  d.box(C.green,x,y+.358*k,z,1.19*k,.104*k,.625*k)
  d.box(C.wood,x,y+.47*k,z,.279*k,.206*k,1.375*k)
  d.box(C.leaf,x,y+.45*k,z+.71*k,.191*k,.141*k,.065*k)
  for (const dir of signs) {
    const X = x+dir*.398*k
    d.box(C.brass,X,y+.224*k,dz-.106*k,.162*k,.183*k,.42*k)
    d.box(C.gold,X,y+.353*k,dz-.071*k,.222*k,.076*k,.473*k)
    d.beam(C.lacquer,[x,y-.041*k,z],[X,y+.271*k,dz-.223*k],.138*k)
    if (!d.mobile) d.gem(C.sand,X,y+.244*k,dz+.108*k,.043*k,.046*k,.026*k)
  }
}

function pillar(d,x,bottom,top,z,r) {
  const n = d.mobile?6:11
  const height = top-bottom
  const trim = Math.min(r,height*.128)
  d.turn(C.lacquer,[
    [r*1.55,0,C.brass],[r*1.55,trim*.47,C.gold],[r*1.25,trim*.86,C.green],
    [r*1.21,trim*1.76,C.gold],[r,trim*1.95],[r*.92,height-trim*1.54,C.gold],
    [r*1.11,height-trim,C.jade],[r*1.15,height-.4*trim,C.leaf],[r*1.4,height]
  ],n,true,[x,bottom,z])
}

// Backlit fretwork windows. Each bay has a stepped border and a mitred lozenge.
function bay(d,x,y,z,w,h,bright) {
  const l=x-w/2, r=x+w/2, base=y-h/2, cap=y+h/2
  const pane = bright ? C.fire : C.sand
  d.face(pane,[l,base,z],[r,base,z],[r,cap,z],[l,cap,z],bright?1:.59)
  const face = z+.026
  for (const i of signs) {
    d.box(C.wood,x+i*w*.477,y,face,.094,h,.098)
    d.box(C.brass,x,y+i*h*.458,face,w,.091,.094)
    if (!d.mobile) {
      d.box(C.bronze,x+i*w*.339,y,face,.035,h,.044)
      d.box(C.wood,x,y+i*h*.333,face,w,.044,.047)
    }
    for (const j of signs) {
      d.beam(C.cherry,[x+i*w*.34,y,face],[x,y+j*h*.35,face],.043,.056)
    }
  }
  d.box(C.wood,x,y,face,.058,h,.071)
  d.box(C.wood,x,y,face,w,.063,.072)
  if (!d.mobile) d.gem(C.leaf,x,y,z+.068,.089,.123,.032)
}

function gallery(d,base,h,r,bays,overhang) {
  const w=2*r/bays
  d.box(C.wood,0,base+h*.5,r-.203,r*2+.1,h,.161)
  d.box(C.cherry,0,base+h-.313,r+.054,r*2+.48,.418,.427)
  d.box(C.gold,0,base+h-.513,r+.238,r*2+.51,.069,.124)
  d.box(C.jade,0,base+.183,r+.076,r*2+.11,.314,.268)
  d.box(C.bronze,0,base+.342,r+.153,r*2+.11,.084,.213)
  for (let j=0;j<bays;j++) {
    const x = -r + j*w
    const col = x+w*.5
    bay(d,col,base+h*.5-.067,r,w-.22,h-.899,j%3!==1)
    pillar(d,x,base,base+h-.478,r,.142)
    bracket(d,x,base+h-.44,r+.08,.81)
    if (!d.mobile) {
      d.box(C.green,col,base+h-.345,r+.274,w-.301,.191,.054)
      d.gem(C.sand,col,base+h-.344,r+.314,.069,.08,.045)
    }
  }
  const edge = r+overhang
  for (const [y,c,wid] of [[.122,C.brass,.16],[.371,C.lacquer,.082],[.674,C.gold,.069]]) {
    d.box(c,0,base+y,edge,edge*2+.09,wid,.121)
  }
  const supports = bays*2
  for (let i=0;i<supports;i++) {
    const x = (2*i/supports-1)*edge
    const high = i%2===0
    d.box(high?C.cherry:C.bronze,x,base+.372,edge,high?.131:.083,high?.863:.606,.117)
    if (high) {
      d.box(C.gold,x,base+.797,edge,.167,.073,.167)
      d.gem(C.leaf,x,base+.874,edge+.065,.084,.117,.066)
    }
    if (!d.mobile) {
      const w = edge/supports
      d.box(C.brass,x+w,base+.478,edge,.055,.298,.06)
      d.box(C.brass,x+w,base+.241,edge,.082,.174,.088)
    }
  }
}

// A ruled, concave hip roof. The radial ribs converge on the upper ridge;
// the wings turn upwards continuously. Both the undercroft and the carved
// gutter are modelled, as the camera travels below and above the eaves.
function roof(d,{base,r,inner,rise,kick,tiles,lamps,cord,tip},hang) {
  const N = d.mobile ? tiles/2 : tiles
  const steps = d.mobile ? 5 : 9
  const T = r>5 ? 1 : .73
  function point(u,v,lift=0,lip=0) {
    const w = inner+(r-inner)*v+lip
    const h = base + rise*pow(1-v,1.87)+kick*pow(abs(u),3.46)*pow(v,1.93)
    return [u*w,h+lift,w]
  }
  for (let i=0;i<N;i++) {
    const a = 2*i/N-1, b = 2*(i+1)/N-1
    const delta = (b-a)*.24
    for (let v=0;v<steps;v++) {
      const l=v/steps,h=(v+1)/steps
      const p=point(a,l), q=point(a,h), s=point(b,h), t=point(b,l)
      const tile = i%3===0?C.jade:C.green
      d.face(C.jade,p,q,s,t,.505+.43*v/steps)
      if (!d.mobile || v>0) {
        const top = point(a+delta,l,.041*T)
        const bottom = point(a+delta,h,.041*T)
        d.face(tile,p,q,bottom,top,.88)
        d.face(C.shadow,top,bottom,point(a+delta*2,h),point(a+delta*2,l))
      }
      // The scooped soffit follows the tile grid. A straight plane from
      // ridge to fascia would cut through the top of this concave roof.
      const under=(u,v)=>point(u,v,-T*(.465-.147*v))
      d.face(C.wood,under(a,l),under(b,l),under(b,h),under(a,h),.64)
      if ((!d.mobile || i%2===0) && v>=1) {
        const rib=(u,v)=>point(u,v,-T*(.528-.147*v))
        d.face(C.cherry,rib(a,l),rib(a+delta,l),rib(a+delta,h),rib(a,h))
        if (!d.mobile) {
          d.face(C.brass,under(a,l),rib(a,l),rib(a,h),under(a,h))
          d.face(C.bronze,under(a+delta,h),rib(a+delta,h),rib(a+delta,l),under(a+delta,l))
        }
      }
    }
    const color = [C.leaf,C.wood,C.sand,C.lacquer,C.wood]
    const bands=[.021,-.047,-.132,-.167,-.286,-.318]
    for (let row=0;row<color.length;row++) {
      const y1=bands[row]*T,y2=bands[row+1]*T
      d.face(color[row],point(a,1,y2),point(b,1,y2),point(b,1,y1),point(a,1,y1))
    }
    const [X,Y,Z]=point(a+(b-a)/2,1,-.231*T,.014)
    d.gem(i%3?C.gold:C.sand,X,Y,Z,.059*T,.065*T,.041*T)
    if (!d.mobile) {
      d.face(C.gold,point(a,1,-.381*T),point(a+delta,1,-.381*T),point(a+delta,1,-.318*T),point(a,1,-.318*T))
      d.gem(C.leaf,X,Y-.139*T,Z,.048*T,.045*T,.024*T)
    }
  }
  // A ridge cap and a swept, gilded upstand on each hip.
  for (let j=0;j<steps;j++) {
    const a=j/steps,b=(j+1)/steps
    d.rod(C.bronze,point(1,a,.086*T),point(1,b,.086*T),.114*T,.114*T,6)
    d.rod(C.sand,point(1,a,.201*T),point(1,b,.201*T),.033*T,.033*T,5)
    if (!d.mobile && j%2 && j>2) {
      const tail = point(1,b,.169*T)
      d.rod(C.gold,tail,point(1,b,.337*T,.064*T),.081*T,.026*T,6)
    }
  }
  const hook = t => point(1,1,T*(.082+tip*(.391*t+.709*t*t)),T*tip*(.695*t-.266*t*t))
  for (let j=0;j<5;j++) {
    const a=j/5,b=(j+1)/5
    d.rod(j<3?C.gold:C.leaf,hook(a),hook(b),.144*T*(1-a),.144*T*(1-b),7)
    if (!d.mobile) {
      const off = t=>point(1,1,T*(.207+tip*(.112*t+.523*t*t)),T*tip*(-.317+.613*t))
      d.rod(C.green,off(a),off(b),.119*T*(1-a),.119*T*(1-b),6)
    }
  }
  if (lamps) {
    const [x,h,z]=point(1,1,-.27*T,-.254*T)
    hang(x,h,z,lamps,cord)
  }
  // Ridge and springing beams meet the dougong at the top of each column.
  // A recessed box closes the interior at very low camera angles.
  const radius = base<9 ? 4.774 : base<21 ? 4.821 : 2.421
  const foot = base<9 ? 7.899 : base<21 ? 18.87 : 23.238
  const thickness = .231*T
  const extent=base<9 ? 4.465 : base<21 ? 4.463 : 1.617
  const ceiling=point(0,(extent-inner)/(r-inner),-.238*T)[1]
  d.box(C.wood,0,(ceiling+foot)*.5,extent-.13,2*extent,ceiling-foot,.276)
  d.box(C.cherry,0,foot+.074,radius,2*radius+.143,.228,.354)
  d.box(C.gold,0,foot+.204,radius,2*radius+.208,.047,.387)
  const rail = base<21 ? 5 : 3
  for (let i=0;i<rail;i++) {
    const x=radius*(2*i/rail-1)
    const tip=point(x/radius,.689,-.349*T)
    d.beam(C.brass,[x,foot,radius],tip,thickness,thickness)
    if (!d.mobile) {
      d.beam(C.gold,[x,foot-.064,radius+.083],[tip[0],tip[1]-.059,tip[2]+.083],.043*T,.044*T)
    }
  }
}

function clockHousing(d) {
  d.box(C.shadow,0,14,4.124,8.884,10.17,.469)
  d.box(C.brass,0,9.304,4.347,9.513,.323,.424)
  d.box(C.bronze,0,18.853,4.397,9.437,.282,.509)
  d.box(C.gold,0,18.687,4.607,9.58,.062,.183)
  for (const dir of signs) {
    // Spandrels shaped to the curvature of the watch case.
    for (const s of signs) {
      const z=4.432
      const at = a => [dir*4.704*cos(a),14+s*4.704*sin(a),z]
      const tip = [dir*4.462,14+s*4.489,z]
      const segments=d.mobile?5:9
      for (let i=0;i<segments;i++) {
        const p=at(.314+.942*i/segments), q=at(.314+.942*(i+1)/segments)
        d.face(i%2===0?C.green:C.jade,p,q,tip,null,.71)
        d.rod(C.gold,p,q,.029,.029,4)
      }
      const x=dir*3.909,y=14+s*3.921
      d.gem(C.brass,x,y,4.456,.389,.47,.038)
      d.gem(C.leaf,x,y,4.497,.317,.391,.041)
      d.gem(C.cherry,x,y,4.539,.249,.298,.034)
      d.gem(C.ember,x,y,4.568,.143,.195,.087)
      if (!d.mobile) {
        // Curled brass clouds join the cabochon to the bezel.
        for (const [dx,dy] of [[-.439,.175],[.182,-.463]]) {
          const u=x+dir*dx,v=y+s*dy
          d.ring(C.gold,.148,.185,4.498,16,[u,v,0])
          d.ring(C.leaf,.024,.077,4.504,12,[u,v,0])
        }
        for(let j=0;j<4;j++) {
          const z=4.476
          const a=.449+j*.17
          d.rod(C.bronze,[dir*4.717*cos(a),14+s*4.717*sin(a),z],[dir*5.072*cos(a),14+s*5.072*sin(a),z],.022,.041,4)
        }
      }
    }
    d.box(C.wood,dir*4.431,14,4.245,.439,9.76,.583)
    d.box(C.gold,dir*4.471,14,4.513,.073,9.629,.095)
    for(const sign of signs) {
      const y=14+3.68*sign
      d.box(C.green,dir*4.471,y,4.566,.263,1.837,.106)
      d.box(C.gold,dir*4.471,y,4.603,.186,1.669,.059)
      d.box(C.cherry,dir*4.471,y,4.613,.132,1.609,.052)
      if(!d.mobile) for(let j=-2;j<=2;j++) d.gem(C.leaf,dir*4.471,y+.314*j,4.643,.059,.091,.038)
    }
  }
  pillar(d,4.821,9.213,18.711,4.821,.206)
  bracket(d,4.821,18.429,4.821,1)
  d.box(C.brass,4.821,9.345,4.821,.85,.522,.85)
  d.box(C.gold,4.821,9.625,4.821,.772,.093,.772)
  for(const y of [9.983,13.322,14.136,18.064]) {
    d.turn(C.gold,[
      [.195,-.196],[.245,-.16,C.green],[.238,-.036,C.leaf],[.257,0,C.brass],
      [.238,.072,C.green],[.235,.133,C.gold],[.248,.176],[.182,.197]
    ],d.mobile?8:14,true,[4.821,y,4.821])
  }
}

// A small bell pavilion cantilevers out from each corner. The lower tier is
// open, so the silhouette changes as the camera passes between the columns.
export const turretOffset = 6.254
export function turret(d,bell) {
  const n=d.mobile?8:16
  const revolve = (profile,steps=8) => d.turn(C.gold,profile,steps,true,undefined,PI/8)
  revolve([
    [0,8.533],[.174,8.883,C.jade],[.273,9.19,C.leaf],[.339,9.269,C.brass],
    [.521,9.502,C.jade],[.928,9.813,C.gold],[1.021,9.858,C.wood],
    [1.263,9.968,C.bronze],[1.293,10.097,C.sand],[1.305,10.153,C.shadow],[0,10.153]
  ])
  for (const x of signs) for (const z of signs) {
    pillar(d,x*.703,10.128,14.079,z*.703,.088)
    pillar(d,x*.703,14.498,16.742,z*.703,.085)
    d.turn(C.green,[[.125,13.598],[.138,13.914,C.gold],[.163,13.957,C.bronze],[.153,14.013]],8,true,[x*.703,0,z*.703])
    d.turn(C.gold,[[.108,10.576],[.108,10.658,C.green],[.114,10.814,C.gold],[.108,10.846]],8,true,[x*.703,0,z*.703])
  }
  // Flared bronze bell, a jade bezel and a short knotted clapper.
  bell.turn(C.gold,[
    [0,10.696,C.ember],[.087,10.793,C.gold],[.037,10.856,C.gold],[.037,11.407,C.brass],
    [.516,11.387,C.leaf],[.561,11.433,C.bronze],[.486,11.561,C.gold],
    [.438,11.609,C.brass],[.396,12.282,C.gold],[.389,12.362,C.jade],
    [.293,12.514,C.gold],[.162,12.582,C.brass],[.112,12.698,C.gold],[.032,12.731],[.032,14.017]
  ],n,true,[0,-14,0],PI/8)
  bell.turn(C.sand,[[.436,11.714],[.428,11.764]],n,true,[0,-14,0],PI/8)
  if(!d.mobile) for(let i=0;i<8;i++) {
    const a=TAU*i/8
    const knot=(r,y)=>[r*sin(a),y-14,r*cos(a)]
    bell.rod(C.gold,knot(.426,11.964),knot(.443,12.132),.061,.023,5)
  }
  revolve([[0,13.914,C.brass],[.926,13.943,C.gold],[.974,13.98,C.wood],[0,13.984]])
  revolve([[0,14.389,C.brass],[.864,14.471,C.gold],[.892,14.619,C.wood],[0,14.621]])
  revolve([[0,16.521,C.brass],[1.171,16.646,C.bronze],[1.145,16.732,C.wood],[.31,16.943],[0,16.955]])
  revolve([[0,17.416,C.gold],[.165,17.637,C.bronze],[.201,17.752,C.gold],
    [.078,17.803,C.leaf],[.126,17.926,C.gold],[.041,18.04,C.sand],[0,18.541]],n)
  for (let side=0;side<4;side++) {
    const a=side*PI/2, S=sin(a), F=cos(a)
    const local=(x,y,z)=>[x*F+z*S,y,z*F-x*S]
    function panel(c,w,base,cap,z) {
      d.face(c,local(-w,base,z),local(w,base,z),local(w,cap,z),local(-w,cap,z))
    }
    panel(C.shadow,.762,14.461,16.636,.627)
    panel(C.bronze,.593,14.731,16.526,.644)
    panel(C.wood,.559,14.84,16.477,.662)
    panel(C.sand,.426,15.091,16.193,.689)
    d.beam(C.gold,local(-.81,14.625,.772),local(.81,14.625,.772),.077,.077)
    d.beam(C.bronze,local(-.667,16.411,.699),local(.667,16.411,.699),.065,.077)
    d.beam(C.jade,local(-.816,13.863,.748),local(.816,13.863,.748),.121,.144)
    for(const s of signs) {
      d.beam(C.wood,local(s*.184,15.049,.71),local(s*.184,16.201,.71),.046,.035)
      d.beam(C.wood,local(-.44,15.626+s*.305,.71),local(.44,15.626+s*.305,.71),.04,.043)
      if (!d.mobile) {
        d.beam(C.wood,local(0,15.298,.707),local(.318*s,15.605,.707),.041,.041)
        d.beam(C.wood,local(0,15.921,.707),local(.318*s,15.605,.707),.041,.041)
        d.beam(C.gold,local(.67*s,13.603,.724),local(.392*s,13.853,.73),.097,.057)
      }
    }
    for (const h of [10.233,10.565]) d.beam(h>10.5?C.gold:C.brass,local(-.836,h,.818),local(.836,h,.818),.064,.068)
    for (const x of [-.818,-.407,0,.407]) d.rod(C.wood,local(x,10.151,.818),local(x,10.582,.818),.033,.031,4)
    for (const [r,base,rise,inner] of [[1.289,14.109,.571,.512],[1.483,16.703,1.024,.054]]) {
      const count=d.mobile?4:8, levels=d.mobile?3:5
      const at=(u,v,h=0)=>{
        const w=inner+v*(r-inner)
        return local(w*u,base+rise*(1-v)**2+.321*(u**4)*v*v+h,w)
      }
      for (let j=0;j<count;j++) {
        const u=2*j/count-1,v=2*(j+1)/count-1
        for (let k=0;k<levels;k++) {
          const lo=k/levels,hi=(k+1)/levels
          d.face(j%2?C.green:C.jade,at(u,lo),at(u,hi),at(v,hi),at(v,lo))
        }
        d.face(C.leaf,at(u,1,-.054),at(v,1,-.054),at(v,1),at(u,1))
        d.face(C.wood,at(u,1,-.148),at(v,1,-.148),at(v,1,-.054),at(u,1,-.054))
        d.face(C.brass,at(u,1,-.148),at(u,0,-rise-.176),at(v,0,-rise-.176),at(v,1,-.148))
      }
      for(let k=0;k<levels;k++) {
        d.rod(C.gold,at(1,k/levels,.03),at(1,(k+1)/levels,.03),.033,.033,4)
      }
      d.rod(C.leaf,at(1,1),local(r+.171,base+.673,r+.171),.063,0,6)
    }
  }
}

function plinth(d,y,r) {
  const shape=[
    [r-.212,y-.451,C.bronze],[r-.029,y-.347,C.leaf],
    [r,y-.271,C.jade],[r,y-.097,C.gold],[r+.045,y-.042,C.wood],[r+.045,y]
  ]
  for (let i=1;i<shape.length;i++) {
    const [a,h,c]=shape[i-1],[b,k]=shape[i]
    d.face(c,[-a,h,a],[a,h,a],[b,k,b],[-b,k,b])
  }
  d.face(C.shadow,[-r-.045,y,r+.045],[r+.045,y,r+.045],[0,y,0])
  d.face(C.wood,[-r+.212,y-.451,r-.212],[0,y-.451,0],[r-.212,y-.451,r-.212])
}

function foot(d,hub) {
  const n=d.mobile?32:64
  hub.turn(C.brass,[
    [0,1.992,C.sand],[.099,2.58,C.gold],[.295,2.867,C.shadow],[.353,3.057,C.sand],
    [.363,3.172,C.gold],[.673,3.263,C.jade],[.875,3.578,C.leaf],[.931,3.662,C.bronze],
    [1.701,3.738,C.sand],[1.928,3.84,C.green],[2.367,4.131,C.brass],[3.851,4.229,C.jade],
    [4.148,4.518,C.gold],[4.412,4.549,C.bronze],[4.457,4.672,C.shadow],[5.291,4.816,C.sand],
    [5.399,4.921,C.brass],[5.458,5.09,C.jade],[5.873,5.249,C.gold],[5.952,5.392,C.wood],[0,5.409]
  ],n,true)
  for (let i=0;i<6;i++) {
    const a=i*TAU/24,x=sin(a),z=cos(a)
    d.rod(C.gold,[x*2.362,4.126,z*2.362],[x*3.759,4.171,z*3.759],.061,.086,5)
    d.rod(C.bronze,[x*5.372,4.946,z*5.372],[x*5.988,5.38,z*5.988],.062,.125,6)
  }
  // A small satellite pendulum is suspended from each corner.
  const centre=[5.412,2.624,5.412]
  d.turn(C.bronze,[
    [0,0,C.gold],[.043,.771],[.174,.992,C.sand],[.183,1.086,C.brass],
    [.321,1.276,C.gold],[.361,1.411,C.green],[.258,1.723,C.leaf],[.364,1.81,C.jade],
    [.671,2.263,C.gold],[.733,2.359,C.brass],[.746,2.547,C.leaf],[.865,2.659],[.874,2.842]
  ],d.mobile?10:16,true,centre)
  d.turn(C.leaf,[[.821,2.118],[.829,2.166],[.924,2.192,C.sand],[.96,2.161]],d.mobile?14:24,true,centre)
  if (!d.mobile) for (let j=0;j<9;j++) {
    const a=TAU*j/9
    d.rod(C.gold,[5.412+.381*sin(a),4.467,5.412+.381*cos(a)],[5.412+.756*sin(a),5.046,5.412+.756*cos(a)],.024,.039,4)
  }
}

function pinnacle(d,hub) {
  hub.turn(C.gold,[
    [0,25.829],[.583,25.929,C.jade],[.737,26.155,C.gold],[.631,26.211,C.bronze],
    [.553,26.344,C.gold],[.417,26.382,C.jade],[.371,26.623,C.leaf],[.491,26.717,C.bronze],
    [.318,26.827,C.gold],[.199,27.074,C.sand],[.278,27.191,C.gold],[.128,27.341,C.bronze],
    [.089,28.626,C.leaf],[.223,28.738,C.gold],[.089,28.887,C.star],[0,30.064]
  ],d.mobile?12:24,true)
  hub.turn(C.sand,[[0,27.387],[.284,27.479,C.flame],[.426,27.716,C.star],[.457,27.975,C.flame],
    [.426,28.226,C.sand],[.284,28.479,C.gold],[0,28.575]],d.mobile?12:24,true)
  for (let i=0;i<12;i++) {
    const a=i*PI/12,b=(i+1)*PI/12
    d.rod(C.leaf,[0,27.977-.951*cos(a),.784*sin(a)],[0,27.977-.951*cos(b),.784*sin(b)],.044,.044,5)
  }
  hub.turn(C.leaf,[[.806,27.943],[.812,28.007,C.gold],[.862,28.019]],d.mobile?18:36,true)
}

export function architecture(d,hub,hang) {
  foot(d,hub)
  plinth(d,5.766,6.37)
  gallery(d,5.766,2.449,4.774,6,1.384)
  roof(d,{base:7.817,r:7.311,inner:3.971,rise:1.658,kick:1.022,tiles:28,lamps:.823,cord:.194,tip:.957},hang)
  clockHousing(d)
  const off=turretOffset
  d.beam(C.brass,[4.506,9.181,4.506],[off,9.776,off],.594,.591)
  d.beam(C.brass,[4.506,13.899,4.506],[off,14.069,off],.421,.328)
  d.beam(C.gold,[4.722,13.124,4.722],[off,14.024,off],.117,.114)
  d.beam(C.gold,[4.659,9.355,4.659],[off,9.882,off],.072,.623)
  d.beam(C.bronze,[4.631,9.14,4.631],[off,9.701,off],.064,.623)
  d.beam(C.green,[4.552,13.904,4.552],[off,14.079,off],.228,.347)
  d.beam(C.leaf,[4.493,14.092,4.493],[off,14.232,off],.064,.408)
  d.beam(C.gold,[4.493,13.718,4.493],[off,13.881,off],.069,.394)
  if (!d.mobile) for (let i=0;i<4;i++) {
    const x=5.168+i*.219
    d.rod(C.gold,[x-.156,13.964+i*.024,x+.156],[x+.156,13.964+i*.024,x-.156],.047,.047,6)
  }
  roof(d,{base:19.114,r:7.267,inner:2.866,rise:2.676,kick:1.406,tiles:32,lamps:1.11,cord:.417,tip:1.127},hang)
  plinth(d,21.836,3.347)
  gallery(d,21.836,1.974,2.421,4,.721)
  roof(d,{base:23.443,r:4.799,inner:.349,rise:2.631,kick:1.261,tiles:24,lamps:.617,cord:.177,tip:1.076},hang)
  pinnacle(d,hub)
}
