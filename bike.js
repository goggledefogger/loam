import * as T from './three.module.min.js'

export const parts = {
  Frame: [
    ['Alloy trail','Balanced · 140 mm',0,0,0,0,0],
    ['Carbon XC','Light, efficient · 110 mm',-1050,12,-4,0,-12],
    ['Steel enduro','Stable at speed · 165 mm',920,-5,6,0,10],
    ['Carbon enduro','Slack & stiff · 160 mm',-280,4,7,0,7],
    ['Titanium trail','Brushed Ti · supple 140 mm',310,3,3,0,8]
  ],
  Fork: [
    ['Air 150','Progressive trail tune',0,0,0,0,0],
    ['Factory 180','Gold stanchions · long travel',410,-3,4,0,13],
    ['Left field','Single-sided · 120 mm',-360,6,-2,0,-9],
    ['Dual crown 200','Double-clamp DH · plush',790,-6,6,0,18],
    ['Inverted 160','Upside-down stiffness',260,-1,5,0,9]
  ],
  Shock: [
    ['Inline air','Responsive over rollers',0,0,0,0,0],
    ['Copper coil','Plush on successive hits',345,-3,5,0,10],
    ['Race air','Firm pedal platform',-105,7,-3,0,-7],
    ['Piggyback air','High-volume reservoir',125,0,3,0,7],
    ['DH steel coil','Progressive big-hit spring',520,-5,6,0,15]
  ],
  Wheels: [
    ['Trail 29″','Alloy hoops, 28 spokes',0,0,0,0,0],
    ['Carbon 29″','Fast rolling · deep rims',-410,8,0,0,-2],
    ['Mullet','27.5″ rear · agile in bends',-195,4,5,0,-3],
    ['DH 27.5″','Burly 32-spoke alloy',460,-5,7,0,6],
    ['Aero carbon','Deep race profile',-520,11,-2,0,-4]
  ],
  Tires: [
    ['All terrain','2.4″ · balanced tread',0,0,0,0,0],
    ['Mud claws','2.6″ · soft knobbies',385,-9,14,6,5],
    ['Slick rock','2.2″ · low profile',-320,11,-9,-4,-5],
    ['Marshmallows','3.0″ · flotation casing',760,-12,9,3,12],
    ['DH casing','2.5″ · dual-ply grip',540,-7,13,5,6],
    ['Semi-slick','2.3″ · fast rear roller',-180,9,-4,-2,-2]
  ],
  Brakes: [
    ['Trail 180','Twin piston · 180 mm',0,0,0,0,0],
    ['Gravity 220','4 piston · oversized discs',210,0,2,17,0],
    ['Feather 160','Lightweight race rotors',-145,2,0,-12,0],
    ['DH 220 ice','Finned heatsink · 220 mm',295,0,3,22,1],
    ['XC carbon','Feather levers · 160 mm',-215,4,0,-8,0]
  ],
  Gearing: [
    ['Eagle range','1 × 12 · 32 tooth',0,0,0,0,0],
    ['Sprinter','36 tooth · tall gears',80,9,-2,0,0],
    ['Singlespeed','1 cog · no derailleur',-630,-8,0,0,0],
    ['Wireless 12s','Electronic crisp shift',-110,6,0,0,1],
    ['Gearbox','Sealed mid-frame drive',640,3,2,0,4]
  ],
  Stem: [
    ['Trail 45','45 mm · balanced cockpit',0,0,0,0,0],
    ['Direct 30','30 mm · snappy steer',-35,0,4,0,1],
    ['XC 75','75 mm · steep reach',25,4,-2,0,-3]
  ],
  Hubs: [
    ['Standard','36 POE · steel axle',0,0,0,0,0],
    ['High engage','120 POE · instant drive',-65,6,1,0,0],
    ['Silent clutch','Zero drag · quiet coast',-30,5,0,0,2],
    ['DH boost','Oversized sealed bearings',95,-2,2,0,3]
  ],
  Bars: [
    ['Riser','780 mm · neutral sweep',0,0,0,0,0],
    ['Wide carbon','820 mm · extra leverage',-76,0,6,0,2],
    ['Klunker','Cruiser sweep · chrome',365,-3,-2,0,6],
    ['Carbon aero','760 mm · low race sweep',-125,4,-1,0,-2],
    ['Moto high-rise','800 mm · upright control',190,-1,3,0,5]
  ],
  Saddle: [
    ['Trail dropper','150 mm post',0,0,0,0,0],
    ['Carbon perch','Race width · high post',-290,4,-2,0,-4],
    ['Couch potato','Wide leather sprung seat',470,-3,0,0,8],
    ['Dropper 200','Long-drop slammed post',95,0,2,0,5],
    ['Dirt jump','Compact padded perch',-185,1,3,0,2]
  ],
  Pedals: [
    ['Flats','Pinned alloy',0,0,0,0,0],
    ['Clipless','Titanium axle',-125,5,0,0,0],
    ['Bear traps','Oversized platform',125,0,3,0,1],
    ['Enduro clip','Platform + clip hybrid',35,4,2,0,1],
    ['Composite wide','Grippy nylon pins',-90,1,2,0,2]
  ]
}
export const gear = {
  'Water bottle':590,
  'Bar roll':740,
  'Trail light':105,
  'Lucky duck':52,
  'Mudguard':136,
  'Front fender':68,
  'Brass bell':61,
  'Saddle bag':390,
  'Frame bag':420,
  'Tool strap':165,
  'GPS unit':82,
  'Rear rack':690,
  'Handlebar basket':880,
  'Race flag':95
}
export const colors = ['#f45720','#fdc644','#c7ec53','#38896e','#22c5c6','#355aaf','#ae84f4','#f890bc','#e9e2cc','#232c2b']
export const patterns = ['Solid','Rally','Contour','Two tone','Topo','Fade','Splatter']
export const finishes = ['Gloss','Satin','Matte','Metallic']
export const forkFinishes = ['Match','Black','Silver','Gold','Copper']
export const sidewalls = ['Tan','Black','Cream','Grey']
export const rimAccents = ['Trim','Stealth','White','Gold']
export const lightModes = ['Morning','Midday','Golden','Overcast','Dusk']

export const fresh = () => ({
  ...Object.fromEntries(Object.keys(parts).map(k=>[k,0])),
  gear:[],
  paint:colors[0],
  trim:colors[1],
  pattern:1,
  finish:1,
  forkFinish:0,
  sidewall:0,
  rimAccent:0,
  jersey:'#c95428',
  helmet:'#f6eccf',
  timeOfDay:0
})

export const presets = [
  {name:'Trail stock',desc:'Balanced daily driver',build:()=>fresh()},
  {name:'Enduro shred',desc:'Dual-crown · coil · DH grip',build:()=>({...fresh(),Frame:3,Fork:3,Shock:4,Wheels:3,Tires:4,Brakes:3,Gearing:3,Stem:1,Hubs:3,Bars:4,Saddle:3,Pedals:3,gear:['Front fender','Mudguard','Tool strap'],paint:'#22c5c6',trim:'#f45720',pattern:5,finish:2,forkFinish:3,sidewall:1,rimAccent:0,jersey:'#1f3a3d',helmet:'#f45720'})},
  {name:'XC rocket',desc:'Ultralight · fast rolling',build:()=>({...fresh(),Frame:1,Fork:2,Shock:2,Wheels:4,Tires:2,Brakes:4,Gearing:1,Stem:2,Hubs:1,Bars:3,Saddle:1,Pedals:1,gear:['Water bottle','GPS unit'],paint:'#c7ec53',trim:'#232c2b',pattern:4,finish:0,forkFinish:1,sidewall:0,rimAccent:1,jersey:'#232c2b',helmet:'#c7ec53'})},
  {name:'Bikepacker',desc:'Bags · rack · klunker bars',build:()=>({...fresh(),Frame:4,Fork:0,Shock:3,Wheels:0,Tires:3,Brakes:1,Gearing:4,Stem:0,Hubs:2,Bars:2,Saddle:2,Pedals:4,gear:['Water bottle','Bar roll','Frame bag','Saddle bag','Rear rack','Trail light','Brass bell','Lucky duck'],paint:'#38896e',trim:'#fdc644',pattern:3,finish:1,forkFinish:4,sidewall:2,rimAccent:3,jersey:'#46533d',helmet:'#e9e2cc'})}
]

export const clamp = T.MathUtils.clamp
export function stats(b){
  const v=[14450,66,69,70,62]
  for(const [k,list] of Object.entries(parts)) {
    const row=list[b[k]]||list[0]
    v.forEach((_,i)=>v[i]+=row[i+2])
  }
  v[0]+=(b.gear||[]).reduce((s,k)=>s+(gear[k]||0),0)
  return v.map((x,i)=>i?clamp(x,10,100):x/1000)
}
const up=new T.Vector3(0,1,0)
const V=(...p)=>new T.Vector3(...p)
const cylinder=new T.CylinderGeometry(1,1,1,14), ball=new T.SphereGeometry(1,18,12), cube=new T.BoxGeometry()
const matCache=new Map(), torusCache=new Map()
function material(color,rough=.5,metal=.16,extra=null){
  const key=`${color}|${rough.toFixed(2)}|${metal.toFixed(2)}|${extra||''}`
  if(!matCache.has(key)){
    const opts={color,roughness:rough,metalness:metal}
    if(extra==='emissive'){opts.emissive=new T.Color(color);opts.emissiveIntensity=1.6}
    if(extra==='glass'){opts.transparent=true;opts.opacity=.22;opts.depthWrite=false;opts.side=T.DoubleSide}
    matCache.set(key,new T.MeshStandardMaterial(opts))
  }
  return matCache.get(key)
}
function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
function shape(parent,geo,mat,p,s){
  const o=new T.Mesh(geo,typeof mat==='object'&&mat.isMaterial?mat:material(mat))
  o.position.set(...p)
  o.scale.set(...s)
  o.castShadow=true
  parent.add(o)
  return o
}
const oval=(p,m,a,s)=>shape(p,ball,m,a,s)
const box=(p,m,a,s)=>shape(p,cube,m,a,s)
function span(o,a,b,r){
  const d=V(...b).sub(V(...a))
  const len=d.length()
  o.position.copy(V(...a).lerp(V(...b),.5))
  o.scale.set(r,len||.0001,r)
  if(len>1e-5) o.quaternion.setFromUnitVectors(up,d.normalize())
  return o
}
function rod(p,m,a,b,r){return span(shape(p,cylinder,m,a,[1,1,1]),a,b,r)}
function ring(p,m,a,r,t){
  const k=r.toFixed(4)+':'+t.toFixed(4)
  if(!torusCache.has(k)) torusCache.set(k,new T.TorusGeometry(r,t,10,64))
  return shape(p,torusCache.get(k),m,a,[1,1,1])
}
const black=0x131917, rubber=0x171816, dark=0x2a3438, silver=0xb9c0bb, gold=0xe99f36, copper=0xc46b3b, leather=0x9a4e2f, bone=0xfff5d5, orange=0xe54917
const finProps=[[0.2,0.28],[0.42,0.34],[0.76,0.06],[0.26,0.78]]
export function bike(b){
  const root=new T.Group(), frame=group(root), pilot=group(frame), wheels=[], legs=[], riderArms=[]
  const [fRough,fMetal]=finProps[b.finish??1]||finProps[1]
  const paintColor=b.Frame===4?'#9ea5a0':b.paint
  const paintMat=material(paintColor,b.Frame===4?.34:fRough,b.Frame===4?.86:fMetal)
  const trimMat=material(b.trim,Math.max(.18,fRough-.06),Math.min(.85,fMetal+.18))
  const rubberMat=material(rubber,.9,.04)
  const darkMat=material(dark,.46,.42)
  const blackMat=material(black,.56,.2)
  const silverMat=material(silver,.2,.88)
  const goldMat=material(gold,.18,.88)
  const copperMat=material(copper,.22,.84)
  const leatherMat=material(leather,.68,.06)
  const jerseyMat=material(b.jersey||'#c95428',.82,.04)
  const jerseyHiMat=material(new T.Color(b.jersey||'#c95428').offsetHSL(0,0,.09).getStyle(),.78,.04)
  const helmetMat=material(b.helmet||'#f6eccf',.28,.12)
  const skinMat=material(0x45322a,.75,.05)

  const two=b.pattern===3
  const tube=[.034,.043,.025,.046,.031][b.Frame]??.034
  const axle=.363
  const bb=[-.09,.333,0], seat=[-.265,.795,0], head=[.425,.834,0], neck=[.47,.704,0]
  const saddleY=[.89,.95,.88,.83,.81][b.Saddle]??.89
  const stemLen=[.075,.05,.105][b.Stem]??.075
  const stemY=[.96,.99,1.05,.93,1.07][b.Bars]??.96
  const width=[.39,.41,.356,.38,.4][b.Bars]??.39
  const stemTip=[head[0]-stemLen,stemY,0]

  // Cockpit pivots cleanly around the headtube center so bars & grips steer into corners.
  const steerPivot=group(frame,head[0],stemY,0)
  const cockpit=group(steerPivot,-head[0],-stemY,0)

  function stripe(a,e,t,q,r,mat=trimMat){
    const at=u=>a.map((v,i)=>v+(e[i]-v)*u)
    rod(frame,mat,at(t),at(t+q),r*1.045)
  }
  rod(frame,paintMat,bb,neck,tube*1.32)
  rod(frame,two?trimMat:paintMat,seat,head,tube)
  rod(frame,paintMat,seat,bb,.029)
  rod(frame,two?trimMat:paintMat,head,neck,.044)
  if(b.pattern===1){for(const [t,w] of [[.48,.04],[.56,.1],[.7,.04]]) stripe(bb,neck,t,w,tube*1.32)}
  if(b.pattern===2){for(let i=0;i<10;i++) {stripe(bb,neck,.25+.057*i,.011+.002*i,tube*1.32);stripe(seat,head,.08+.045*i,.012,tube)}}
  if(b.pattern===4){
    for(let i=0;i<6;i++){stripe(bb,neck,.18+.11*i,.022,tube*1.34);stripe(seat,head,.14+.12*i,.018,tube*1.02)}
    stripe(seat,bb,.3,.05,.03)
    stripe(seat,bb,.62,.04,.03)
  }
  if(b.pattern===5){
    const c1=new T.Color(paintColor), c2=new T.Color(b.trim)
    for(let i=0;i<8;i++){
      const u=i/7
      const m=material(c1.clone().lerp(c2,u).getStyle(),fRough,fMetal)
      stripe(bb,neck,.25+u*.55,.09,tube*1.33,m)
      stripe(seat,head,.1+u*.75,.11,tube*1.01,m)
    }
  }
  if(b.pattern===6){
    let sd=17; const rn=()=>((sd=Math.imul(sd,1664525)+1013904223>>>0)/4294967296)
    for(let i=0;i<20;i++){
      const t=.08+rn()*.84
      const pt=bb.map((v,j)=>v+(neck[j]-v)*t)
      oval(frame,trimMat,[pt[0],pt[1]+(rn()-.5)*tube*.9,(rn()-.5)*tube*2.1],[.01+rn()*.022,.008+rn()*.016,.008+rn()*.016])
      const ps=seat.map((v,j)=>v+(head[j]-v)*t)
      oval(frame,trimMat,[ps[0],ps[1]+(rn()-.5)*tube*.8,(rn()-.5)*tube*1.7],[.009+rn()*.018,.007+rn()*.014,.007+rn()*.014])
    }
  }

  // Saddle & dropper post
  rod(frame,blackMat,seat,[-.292,saddleY,0],.019)
  oval(frame,b.Saddle===2?leatherMat:blackMat,[-.293,saddleY,0],[b.Saddle===4?.12:.144,.032,b.Saddle===2?.126:b.Saddle===4?.068:.075])
  if(b.Saddle===2){for(const s of [-1,1])rod(frame,silverMat,[-.34,saddleY-.045,s*.04],[-.34,saddleY-.01,s*.04],.012)}
  // Stem & spacer stack
  rod(frame,darkMat,[head[0],stemY,0],head,.026)
  rod(cockpit,b.Stem===1?trimMat:darkMat,[head[0],stemY,0],stemTip,.024)

  // Fork finish selection
  const defaultFork=b.Fork===1?goldMat:b.Fork===4?copperMat:silverMat
  const forkMat=[defaultFork,blackMat,silverMat,goldMat,copperMat][b.forkFinish??0]||defaultFork
  const lowerMat=b.Fork===4?forkMat:blackMat
  const upperMat=b.Fork===4?blackMat:forkMat

  // Cockpit handlebar + brake levers + hands
  const barMat=b.Bars===2?silverMat:blackMat
  for(const side of [-1,1]){
    const z=side*.063
    rod(frame,two?trimMat:paintMat,[-.58,axle,z],bb,.019)
    rod(frame,two?trimMat:paintMat,[-.58,axle,z],[-.205,.651,0],.016)
    if(!(b.Fork===2&&side===1)){
      const topY=b.Fork===3?stemY+.015:.764
      const topX=b.Fork===3?.42:.45
      rod(frame,b.Fork===4?darkMat:upperMat,[topX,topY,z],[.635,axle,z],b.Fork===4?.031:.022)
      rod(frame,lowerMat,[.53,b.Fork===1?.566:b.Fork===3?.55:.6,z],[.635,axle,z],b.Fork===4?.023:.031)
      rod(frame,trimMat,[.548,.563,z],[.56,.534,z],.032)
    }
    const end=[stemTip[0]+(b.Bars===2?-.124:b.Bars===3?.02:b.Bars===4?-.04:-.026),stemY+(b.Bars===4?.078:b.Bars===3?-.01:.016),side*width]
    rod(cockpit,barMat,stemTip,end,.016)
    rod(cockpit,trimMat,[end[0]+.01,end[1],end[2]*.68],end,.022)
    rod(cockpit,silverMat,[stemTip[0]+.02,stemY,side*.23],[stemTip[0]+.05,stemY-.027,side*.33],.007)
    rod(cockpit,blackMat,[stemTip[0]+.02,stemY,side*.226],[.524,.72,side*.1],.005)
    riderArms.push(oval(cockpit,darkMat,[end[0]+.006,end[1]+.008,end[2]*.855],[.055,.045,.058]))
    riderArms.push(rod(cockpit,material(0x344044,.75,.05),[.042,1.073,side*.262],[end[0],end[1],end[2]*.855],.043))
  }
  rod(frame,darkMat,[.45,.766,-.07],[.45,.766,.07],.028)
  if(b.Fork===3){
    rod(frame,darkMat,[.42,stemY+.01,-.076],[.42,stemY+.01,.076],.024)
    box(frame,trimMat,[.425,stemY+.01,0],[.05,.022,.05])
  }

  // Rear shock
  rod(frame,silverMat,[-.205,.651,0],[.052,.5,0],.024)
  if(b.Shock===3){
    rod(frame,darkMat,[-.19,.69,0],[-.08,.62,0],.021)
    rod(frame,goldMat,[-.09,.625,0],[-.075,.616,0],.023)
  }
  const coils=b.Shock===4?10:8
  const coilMat=b.Shock===1||b.Shock===4?material(orange,.34,.55):b.Shock===2?trimMat:blackMat
  for(let i=0;i<coils;i++){
    const f=i/coils
    rod(frame,coilMat,[-.172+f*.16,.632-f*.094,0],[-.16+f*.16,.625-f*.094,0],b.Shock===4?.056:b.Shock===1?.05:.035)
  }

  // Gearbox enclosure
  if(b.Gearing===4){
    box(frame,darkMat,[-.09,.355,0],[.19,.14,.11])
    box(frame,trimMat,[-.09,.355,.058],[.11,.06,.008])
    box(frame,trimMat,[-.09,.355,-.058],[.11,.06,.008])
  }

  // Wheels, sidewalls, rims, hubs, disc brakes
  const sidewallColor=[0xb48854,0x1f211f,0xefe7cf,0x737975][b.sidewall??0]??0xb48854
  const rimAccMat=[trimMat,blackMat,material(bone,.38,.18),goldMat][b.rimAccent??0]||trimMat
  const hubMat=b.Hubs===1?trimMat:b.Hubs===3?goldMat:darkMat
  const rotorSize=[.09,.11,.08,.118,.08][b.Brakes]??.09
  const spokesCount=b.Wheels===3?32:28
  for(const front of [false,true]){
    const rad=!front&&(b.Wheels===2||b.Wheels===3)?.344:axle, x=front?.635:-.58, w=group(root,x,rad,0)
    const tire=[.032,.039,.028,.049,.041,.031][b.Tires]??.032
    wheels.push(w)
    ring(w,rubberMat,[0,0,0],rad-tire,tire)
    if(b.sidewall!==1){
      ring(w,material(sidewallColor,.78,.05),[0,0,0],rad-1.4*tire,tire*.8)
    }
    const rim=rad-1.84*tire
    const rimThick=b.Wheels===1?.022:b.Wheels===4?.028:.014
    ring(w,blackMat,[0,0,0],rim,rimThick)
    ring(w,rimAccMat,[0,0,0],rim+.007,.009)
    const tread=new T.InstancedMesh(cube,rubberMat,68), spokes=new T.InstancedMesh(cylinder,material(0x606662,.35,.72),spokesCount), p=new T.Object3D()
    for(let i=0;i<68;i++){
      const a=2*Math.PI*i/68
      p.rotation.set(0,0,a)
      p.position.set(Math.cos(a)*rad,Math.sin(a)*rad,0)
      p.scale.set(b.Tires===1?.022:b.Tires===4?.018:b.Tires===5?.006:.01,.016,tire*1.5)
      p.updateMatrix();tread.setMatrixAt(i,p.matrix)
    }
    for(let i=0;i<spokesCount;i++){
      const u=2*Math.PI*i/spokesCount
      span(p,[0,0,i%2?.044:-.044],[Math.cos(u)*rim,Math.sin(u)*rim,0],.002)
      p.updateMatrix();spokes.setMatrixAt(i,p.matrix)
    }
    w.add(tread,spokes)
    rod(w,hubMat,[0,0,-.072],[0,0,.072],b.Hubs===3?.034:.027)
    ring(w,hubMat,[0,0,-.046],.038,.009)
    ring(w,hubMat,[0,0,.046],.038,.009)
    ring(w,silverMat,[0,0,-.053],rotorSize,.012)
    for(let i=0;i<6;i++) rod(w,silverMat,[0,0,-.053],[Math.cos(i*1.047)*rotorSize,Math.sin(i*1.047)*rotorSize,-.053],.005)
    box(frame,b.Brakes===1||b.Brakes===3?material(orange,.34,.55):darkMat,[x+.04,rad+rotorSize*.85,-.071],[.07,.055,.032])
    if(b.Brakes===3){
      for(let f=0;f<3;f++) box(frame,silverMat,[x+.028+f*.013,rad+rotorSize*.85+.033,-.071],[.005,.02,.034])
    }
  }

  // Drivetrain & pedals
  const chain=[.071,.083,.068,.075,.066][b.Gearing]??.071
  ring(frame,b.Gearing===3?goldMat:darkMat,[-.09,.333,.084],chain,.012)
  ring(frame,silverMat,[-.58,axle,.077],b.Gearing===2?.046:.063,.012)
  for(const side of [-1,1]){
    rod(frame,b.Gearing===3?goldMat:blackMat,[-.58,axle+.063*side,.078],[-.09,.333+side*chain,.084],.006)
    const crank=rod(frame,darkMat,bb,[0,0,0],.015), foot=group(frame)
    box(foot,b.Pedals===2||b.Pedals===4?trimMat:b.Pedals===3?goldMat:blackMat,[0,0,0],[b.Pedals===1?.064:.115,.02,b.Pedals===4?.115:.103])
    oval(foot,material(bone,.65,.06),[.012,.039,0],[.121,.041,.054])
    legs.push({side,foot,crank,thigh:rod(pilot,blackMat,bb,seat,.09),shin:rod(pilot,darkMat,bb,seat,.061),knee:oval(pilot,blackMat,bb,[.078,.09,.072])})
  }
  if(b.Gearing!==2&&b.Gearing!==4) rod(frame,b.Gearing===3?goldMat:blackMat,[-.58,axle,.081],[-.54,.244,.081],.025)

  // Rider torso, arms, head/helmet
  const riderBody=group(pilot)
  oval(pilot,blackMat,[-.258,1,0],[.161,.129,.155])
  rod(riderBody,jerseyMat,[-.27,.977,0],[.008,1.298,0],.163)
  oval(riderBody,jerseyHiMat,[-.02,1.274,0],[.148,.132,.217])
  oval(riderBody,material(0x263d38,.8,.05),[-.227,1.24,0],[.107,.232,.143]).rotation.z=-.65
  oval(riderBody,material(0x47624e,.8,.05),[-.297,1.278,0],[.067,.151,.121]).rotation.z=-.65
  const upperLinks=[]
  for(const s of [-1,1]){
    const arm=rod(pilot,blackMat,[-.012,1.29,s*.187],[.042,1.073,s*.262],.059)
    const sleeveCap=rod(pilot,jerseyHiMat,[-.012,1.29,s*.187],[.02,1.151,s*.234],.075)
    const elbow=oval(pilot,material(0x253132,.7,.08),[.042,1.073,s*.262],[.063,.059,.062])
    upperLinks.push({s,arm,sleeveCap,elbow})
    rod(riderBody,blackMat,[-.242,1.13,s*.105],[-.137,1.362,s*.143],.019)
    rod(riderBody,material(0x212824,.7,.08),[-.008,1.185,s*.222],[.019,1.146,s*.234],.076)
    oval(riderBody,darkMat,[.03,1.471,s*.122],[.044,.048,.019])
  }
  rod(riderBody,material(0xb7bb8d,.75,.05),[-.355,1.319,-.066],[-.355,1.319,.066],.011)
  oval(riderBody,material(0x252e2e,.5,.2),[.083,1.466,0],[.148,.061,.152])
  oval(riderBody,skinMat,[.113,1.426,0],[.113,.128,.113])
  oval(riderBody,material(0x20282b,.4,.3),[.206,1.44,0],[.057,.05,.115])
  oval(riderBody,helmetMat,[.106,1.505,0],[.165,.115,.148])
  box(riderBody,trimMat,[.236,1.522,0],[.153,.017,.242]).rotation.z=-.16
  for(const s of [-1,1]) for(let i=0;i<3;i++) oval(riderBody,darkMat,[.047+i*.047,1.549,s*.13],[.014,.036,.012]).rotation.z=-.45

  // Accessories
  const has=k=>(b.gear||[]).includes(k)
  if(has('Water bottle')){
    rod(frame,material(bone,.45,.08),[.023,.507,0],[.182,.685,0],.04)
    rod(frame,trimMat,[.182,.685,0],[.193,.707,0],.022)
  }
  if(has('Bar roll')){
    rod(cockpit,material(0x75784a,.84,.04),[stemTip[0]+.083,stemY,-.167],[stemTip[0]+.083,stemY,.167],.083)
    for(const z of [-.1,.1]) rod(cockpit,blackMat,[stemTip[0]+.083,stemY,z],[stemTip[0]+.083,stemY,z+.022],.087)
  }
  let lightBeam=null
  if(has('Trail light')){
    rod(cockpit,blackMat,[stemTip[0]+.026,stemY+.065,-.16],[stemTip[0]+.124,stemY+.065,-.16],.036)
    oval(cockpit,material(0xfff3bc,.1,.05,'emissive'),[stemTip[0]+.126,stemY+.065,-.16],[.012,.031,.031])
    const bc=document.createElement('canvas');bc.width=16;bc.height=128
    const bx=bc.getContext('2d'),bg=bx.createLinearGradient(0,0,0,128)
    bg.addColorStop(0,'rgba(255,244,198,0.85)');bg.addColorStop(.55,'rgba(255,238,180,0.22)');bg.addColorStop(1,'rgba(255,235,170,0)')
    bx.fillStyle=bg;bx.fillRect(0,0,16,128)
    const bTex=new T.CanvasTexture(bc)
    const cone=new T.Mesh(new T.ConeGeometry(.72,4.4,20,1,true),new T.MeshBasicMaterial({color:0xfff2c2,map:bTex,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}))
    cone.rotation.z=Math.PI/2
    cone.position.set(stemTip[0]+2.32,stemY-.28,-.16)
    cockpit.add(cone)
    lightBeam=cone
  }
  if(has('Lucky duck')){
    oval(cockpit,material(0xffc428,.35,.1),[stemTip[0]+.005,stemY+.063,.093],[.063,.046,.044])
    oval(cockpit,material(0xffc428,.35,.1),[stemTip[0]+.02,stemY+.118,.093],[.044,.044,.044])
    oval(cockpit,material(orange,.4,.08),[stemTip[0]+.061,stemY+.112,.093],[.033,.012,.028])
    for(const s of [-1,1]) oval(cockpit,blackMat,[stemTip[0]+.039,stemY+.13,.093+s*.036],[.007,.007,.007])
    oval(cockpit,blackMat,[stemTip[0]+.023,stemY+.152,.093],[.046,.021,.046])
    box(cockpit,trimMat,[stemTip[0]+.023,stemY+.18,.093],[.101,.007,.014])
  }
  if(has('Mudguard')) box(frame,blackMat,[-.635,.763,0],[.418,.019,.105]).rotation.z=.05
  if(has('Front fender')) box(frame,blackMat,[.635,.74,0],[.34,.014,.095]).rotation.z=-.12
  if(has('Brass bell')) oval(cockpit,goldMat,[stemTip[0]-.006,stemY+.05,-.207],[.044,.044,.044])
  if(has('Saddle bag')) box(frame,material(0x46533d,.86,.04),[-.38,saddleY-.085,0],[.148,.116,.121])
  if(has('Frame bag')){
    box(frame,material(0x3a4236,.84,.04),[.09,.705,0],[.42,.15,.085]).rotation.z=.06
    box(frame,trimMat,[.09,.745,.046],[.36,.014,.008]).rotation.z=.06
    box(frame,trimMat,[.09,.745,-.046],[.36,.014,.008]).rotation.z=.06
  }
  if(has('Tool strap')){
    box(frame,trimMat,[.06,.815,0],[.11,.035,.065])
    oval(frame,blackMat,[.06,.79,0],[.052,.028,.034])
  }
  if(has('GPS unit')){
    box(cockpit,blackMat,[stemTip[0]+.055,stemY+.036,0],[.068,.019,.046]).rotation.z=-.35
    box(cockpit,material(0x22c5c6,.2,.1,'emissive'),[stemTip[0]+.052,stemY+.046,0],[.044,.004,.032]).rotation.z=-.35
  }
  if(has('Rear rack')){
    box(frame,darkMat,[-.6,.77,0],[.42,.018,.15])
    for(const s of [-1,1]){
      rod(frame,silverMat,[-.58,axle,s*.075],[-.45,.77,s*.072],.01)
      rod(frame,silverMat,[-.58,axle,s*.075],[-.75,.77,s*.072],.01)
    }
  }
  if(has('Handlebar basket')){
    box(cockpit,material(0x7c827e,.4,.75),[stemTip[0]+.18,stemY-.05,0],[.21,.15,.31])
    box(cockpit,material(0x1f2622,.7,.1),[stemTip[0]+.18,stemY-.04,0],[.19,.14,.29])
    for(const s of [-1,1]) rod(cockpit,silverMat,[stemTip[0]+.05,stemY-.01,s*.11],[stemTip[0]+.12,stemY-.11,s*.11],.008)
  }
  if(has('Race flag')){
    rod(frame,silverMat,[-.58,.37,.084],[-.746,1.532,.084],.006)
    box(frame,trimMat,[-.847,1.482,.084],[.21,.107,.008])
    box(frame,blackMat,[-.822,1.482,.092],[.026,.108,.006])
  }

  const sleeves=group(cockpit)
  for(const s of [-1,1]){
    rod(sleeves,material(0x344044,.78,.05),[.045,1.073,s*.262],[-.022,1.093,s*.31],.047)
    rod(sleeves,jerseyMat,[.036,1.075,s*.269],[-.185,1.14,s*.44],.058)
    rod(sleeves,material(0x20282b,.55,.15),[.082,1.064,s*.278],[.021,1.078,s*.268],.048)
  }

  function pose(m,angle,travel,steerAngle=0,brakeFrac=0,pedalFrac=0,leanAngle=0){
    const frontW=wheels[1], rearW=wheels[0]
    rearW.rotation.set(0,0,-m/rearW.position.y)
    // Euler 'YXZ': spin around local Z first, then turn around vertical Y by -steerAngle (right = +Z).
    frontW.rotation.set(0,-steerAngle*.72,-m/frontW.position.y,'YXZ')
    steerPivot.rotation.y=-steerAngle
    frame.position.y=-travel
    // Active rider posture: shifts back on brakes, forward while pedaling, subtle body English in turns.
    const rpx=pedalFrac*.04-brakeFrac*.08, rpy=-brakeFrac*.03, rpz=leanAngle*.04
    riderBody.position.set(rpx,rpy,rpz)
    riderBody.rotation.set(leanAngle*-.12,-steerAngle*.18,-pedalFrac*.05+brakeFrac*.1)
    // Keep upper arms locked to the steered cockpit elbow positions.
    const cs=Math.cos(-steerAngle), sn=Math.sin(-steerAngle)
    for(const u of upperLinks){
      const dx=.042-head[0], dz=u.s*.262
      const elbow=[head[0]+dx*cs+dz*sn,1.073,-dx*sn+dz*cs]
      const shoulder=[-.012+rpx,1.29+rpy,u.s*.187+rpz]
      const capEnd=[shoulder[0]+(elbow[0]-shoulder[0])*.55,shoulder[1]+(elbow[1]-shoulder[1])*.55,shoulder[2]+(elbow[2]-shoulder[2])*.55]
      u.elbow.position.set(...elbow)
      span(u.arm,shoulder,elbow,.059)
      span(u.sleeveCap,shoulder,capEnd,.075)
    }
    for(const l of legs){
      const s=l.side, p=[-.09+.159*s*Math.cos(angle),.333+.159*s*Math.sin(angle),s*.119]
      l.foot.position.set(...p)
      span(l.crank,[-.09,.333,s*.089],p,.017)
      const knee=[.04+.42*(p[0]+.09)+.43*(p[1]-.333),.485+.52*p[1],s*.14]
      l.knee.position.set(...knee)
      span(l.thigh,[-.249,1,s*.074],knee,.089)
      span(l.shin,knee,p,.06)
    }
  }
  let currentView='follow'
  function mode(view){
    currentView=view
    sleeves.visible=view==='eyes'
    pilot.visible=view!=='lab'&&view!=='eyes'
    if(lightBeam) lightBeam.visible=view!=='lab'
    for(const o of riderArms) o.visible=view!=='lab'
    for(const l of legs) l.foot.children[1].visible=view!=='lab'&&view!=='eyes'
  }
  pose(0,.28,0)
  return {
    root,
    pose,
    mode,
    setLightIntensity(darkness){ if(lightBeam){const on=currentView!=='lab'&&darkness>.25;lightBeam.visible=on;lightBeam.material.opacity=on?(darkness-.25)*.42:0} },
    dispose(){root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});root.removeFromParent()}
  }
}
