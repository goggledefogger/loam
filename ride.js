import { clamp } from './bike.js'
const g=9.81, dt=1/100, damp=(a,b,rate)=>a+(b-a)*(1-Math.exp(-rate*dt))
export const start=()=>({s:0,speed:0,offset:0,lateral:0,lean:0,yaw:0,steer:0,brakeFrac:0,pedalFrac:0,crank:0,bob:0,stroke:0,elapsed:0,peak:0,slip:0,acc:0,grade:0,turn:0,bank:0})
function curvature(trail,s,look){
  const a=trail.at(s),b=trail.at(s+look)
  return b.dir.dot(a.right)/look
}
export function simulate(r,trail,setup,controls,elapsed){
  const [weight,drive,grip,brakes,comfort]=setup, {assist,steer,brake,pedal}=controls
  const mass=weight+76, rough=trail.data.rough, friction=.47+grip*.0054
  const excursion=.069+comfort*.00115, spring=(45-comfort*.19)**2, damper=1.32*Math.sqrt(spring)
  r.acc+=Math.min(elapsed,.1)
  while(r.acc>=dt&&r.s<trail.length){
    r.acc-=dt
    const v=r.speed, p=trail.at(r.s), turn=curvature(trail,r.s-2,4), next=curvature(trail,r.s+v*.48,6)
    const slope=-p.dir.y, normal=g*Math.sqrt(1-slope*slope)
    const edge=clamp((Math.abs(r.offset)-.96)*3.5,0,1)
    // Gentle berm banking supports riders who hold the outside of curved corners.
    const bermDir=Math.sign(turn), bermStrength=clamp((Math.abs(turn)-.016)*18,0,1)
    const onOutside=bermDir!==0&&Math.sign(r.offset)===-bermDir?clamp((Math.abs(r.offset)-.2)/1.0,0,1):0
    const bermBoost=1+bermStrength*onOutside*.2
    const limit=normal*friction*bermBoost*(1-edge*.29)*(1-rough*(100-comfort)*.002)
    const safe=Math.sqrt(limit*.73/(Math.max(Math.abs(turn),Math.abs(next))+.001))
    const slowdown=assist?clamp((v-safe)*1.35,0,4.8):0
    const stop=Math.min(limit,brake*(3+brakes*.077)+slowdown)
    const sideways=Math.sqrt(Math.max(0,limit*limit-stop*stop*.8))
    const rolling=normal*(.014+.014*rough+(100-drive)*.00021+edge*.21)
    const drag=.5*1.09*.57*v*v/mass
    const power=pedal*(260+2.3*drive)*clamp((19-v)/5,0,1)
    const thrust=Math.min(2.4,power/(mass*Math.max(1.7,v)))
    const demand=turn*v*v
    const lateralSpeed=steer*Math.min(v*.57,3.6)-r.offset*(assist?1.65:.22)
    const used=clamp(demand+(lateralSpeed-r.lateral)*5,-sideways,sideways)
    r.slip=damp(r.slip,Math.min(1,Math.max(0,Math.abs(demand)-sideways)*.19+edge),7)
    r.lateral=clamp(r.lateral+(used-demand)*dt,-4,4)
    r.offset+=r.lateral*dt
    if(Math.abs(r.offset)>1.46){r.offset=Math.sign(r.offset)*1.46;r.lateral*=.25}
    // Bike local axes: +X forward, +Y up, +Z right.
    // Right-hand rule around +X: positive rotation.x tips the top of the bike toward +Z (right).
    // Positive `used` is rightward centripetal accel, so lean MUST be positive for right turns.
    r.lean=damp(r.lean,clamp(Math.atan2(used,normal)*.87,-.62,.62),7.5)
    r.yaw=damp(r.yaw,Math.atan2(r.lateral,v+1),8.5)
    r.steer=damp(r.steer,clamp(steer*.15+r.yaw*.6,-.24,.24),10)
    r.brakeFrac=damp(r.brakeFrac,clamp(stop/8,0,1),8)
    r.pedalFrac=damp(r.pedalFrac,pedal,7)
    r.turn=damp(r.turn,turn,6)
    r.bank=damp(r.bank,bermStrength*bermDir*.14,5)
    r.speed=Math.max(0,v+(g*slope+thrust-rolling-drag-stop-r.slip*2.2)*dt)
    r.s=Math.min(trail.length,r.s+dt*r.speed)
    r.peak=Math.max(r.peak,r.speed)
    r.grade=100*slope/(normal/g)
    r.elapsed+=dt
    r.crank-=dt*pedal*clamp(1.3*v,0,10)
    const terrain=(trail.bump(r.s-.59)+trail.bump(r.s+.64))*.5
    const equilibrium=terrain-stop*.0038-rough*.012
    r.stroke+=(spring*(equilibrium-r.bob)-damper*r.stroke)*dt
    r.bob=clamp(r.bob+r.stroke*dt,terrain-excursion*.75,terrain+excursion*.45)
  }
}
