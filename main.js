import * as T from './three.module.min.js'
import {bike,parts,gear,colors,patterns,finishes,forkFinishes,sidewalls,rimAccents,lightModes,presets,fresh,stats,clamp} from './bike.js'
import {landscape,trace,contact,turntable} from './land.js'
import {simulate,start} from './ride.js'
const $=id=>document.getElementById(id), root=document.documentElement, canvas=$('view'), dialog=$('modal')
const icons={mount:'M2 19 10 5l5 9 3-5 5 10H2Z M7 10l3 2 2-2',tool:'M21 7a6 6 0 0 1-8 6L6 21a2.5 2.5 0 0 1-3-4l8-7a6 6 0 0 1 7-8l-4 4 3 3Z',map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2Z M9 3v15m6-12v15',full:'M9 4H4v5m0 6v5h5m6 0h5v-5m0-6V4h-5',pad:'M8 6h8q4 0 5 5l1 6q-1 5-7-1H9q-6 6-7 1l1-6q1-5 5-5ZM6 11h4m-2-2v4m8-3h.5m1 2h.5',pause:'M8 5v14M16 5v14',arrow:'M4 12h16m-7-7 7 7-7 7',side:'M9 16a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm13 0a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM5 16l4-7 4 7H5l11-7 3 7m-3-7-1-4h-3m-5 4h4',eyes:'M2 12Q12-2 22 12 12 26 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',follow:'M12 2l8 19-8-5-8 5Z',air:'m2 8 10-5 10 5-10 5ZM3 12l9 5 9-5m-18 4 9 5 9-5',check:'m4 12 5 5L20 6',drop:'M4 6h12m-4-4 4 4-4 4M4 11h4l8 8m-6 0h6v-6',paint:'M12 3c12 0 13 14 5 12-8-2 0 7-5 6C0 20-1 4 12 3Zm-5 8 .1 0m3-4 .1 0m5 1 .1 0',plus:'M5 12h14M12 5v14'}
const icon=k=>`<i aria-hidden="true"><svg width="19" height="19" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg></i>`
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))
const views={follow:'Chase',eyes:'Rider',side:'Side',air:'Aerial'}, cameras=Object.keys(views)
const v3=(...args)=>new T.Vector3(...args), up=v3(0,1,0), ft=x=>Math.round(x*3.28084), mph=x=>Math.round(x*2.237)
const mi=x=>(x/1609.344).toFixed(2), setMode=m=>document.body.dataset.mode=m, mode=()=>document.body.dataset.mode
let renderer,world,trails,trail,rig,run=start(),view='follow',build=fresh(),assist=true,category='Frame',tab='Parts',before,values,toastId
let dirty=true, last=0,labOrbit=.23,labTilt=.13,zoom=1,orbit=0,tilt=0,hold=false,priorMode='start',usingPad=false,slow=0,dustAcc=0
const camera=new T.PerspectiveCamera(55,1,.04,20000),studio=new T.Scene(), keys=new Set(), preference='loam-v1'
const floor=new T.Mesh(new T.PlaneGeometry(2.7,1.1),new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false}))
floor.rotation.x=-Math.PI/2
const padRing=new T.Mesh(new T.PlaneGeometry(2.9,2.9),new T.MeshBasicMaterial({map:turntable,transparent:true,depthWrite:false}))
padRing.rotation.x=-Math.PI/2;padRing.position.set(0,-.022,0);studio.add(padRing)
const backdrop=document.createElement('canvas');backdrop.width=backdrop.height=512
const ctx=backdrop.getContext('2d'),grad=ctx.createRadialGradient(245,195,0,255,225,355)
grad.addColorStop(0,'#889483');grad.addColorStop(.53,'#3e4f44');grad.addColorStop(1,'#14211b');ctx.fillStyle=grad;ctx.fillRect(0,0,512,512)
studio.background=new T.CanvasTexture(backdrop);studio.background.colorSpace=T.SRGBColorSpace
studio.add(new T.HemisphereLight(0xfffeec,0x9e9887,1.75))
for(const [x,y,z,p,c] of [[4,6,3,2.7,0xfff2d4],[-3.5,2.5,-3,2.9,0xdbeeff],[0,3,-4.5,1.6,0xe2f3c4]]){
  const light=new T.DirectionalLight(c,p);light.position.set(x,y,z);studio.add(light)
}
function notify(text){clearTimeout(toastId);$('toast').textContent=text;toastId=setTimeout(()=>$('toast').textContent='',2300)}
function save(){try{localStorage.setItem(preference,JSON.stringify({build,assist,view,trail:trail.data.id}))}catch{notify('Storage unavailable • build kept in this session')}}
function applyLight(){
  if(!world)return
  const dark=world.setLight(build.timeOfDay??0)
  rig?.setLightIntensity(dark)
  dirty=true
}
function cycleLight(){
  build.timeOfDay=((build.timeOfDay??0)+1)%lightModes.length
  applyLight();save()
  notify('Lighting · '+lightModes[build.timeOfDay])
  if(mode()==='lab')choose()
}
function rebuild(){
  rig?.dispose();rig=bike(build);values=stats(build);dirty=true
  if(world)rig.setLightIntensity(world.getDarkness())
  if(mode()==='lab')showStats()
}
function setCam(key){
  view=key;orbit=tilt=0;dirty=true
  for(const button of $('cams').children){button.classList.toggle('chosen',button.dataset.cam===view);button.setAttribute('aria-pressed',button.dataset.cam===view)}
  save()
}
function cycle(dir){setCam(cameras[(cameras.indexOf(view)+dir+4)%4])}
function hints(){
  $('hints').textContent=usingPad?'Left stick steer  ·  RT pedal  ·  LT brake  ·  View focus':'W pedal   ·   S brake   ·   A D steer   ·   C camera   ·   L light   ·   F focus'
}
function intro(){
  $('title').textContent=$('runTitle').textContent=trail.data.name
  $('where').textContent=trail.data.town+', '+trail.data.state
  $('num').textContent=String(trails.indexOf(trail)+1).padStart(2,'0')+' / '+String(trails.length).padStart(2,'0')
  $('facts').innerHTML=`<span>${icon('map')}${mi(trail.length)} mi</span><span>${icon('drop')}${ft(trail.drop)} ft descent</span><span>${icon('mount')}${trail.data.ground}</span>`
  $('go').innerHTML=(run.s>0&&run.s<trail.length?'Resume ride':'Ride trail')+icon('arrow')
  postNav()
}
function load(t){
  if(world){rig.root.removeFromParent();floor.removeFromParent();world.dispose()}
  practice(false);trail=t;world=landscape(t);applyLight();run=start();orbit=tilt=0;setMode('start');intro();save();dirty=true
}
function begin(reset=false){
  if(dialog.open)dialog.close()
  if(reset||run.s>=trail.length){run=start();practice(false)}
  if(!run.s&&!mark)run.speed=2.6
  setMode('ride');canvas.focus({preventScroll:true});last=performance.now();dirty=true
}
function pause(){if(mode()!=='ride')return;setMode('start');keys.clear();intro();dirty=true}
function draw(){
  const lab=mode()==='lab', scene=lab?studio:world.scene
  const rect=(lab?$('preview'):canvas).getBoundingClientRect(),w=rect.width,h=rect.height
  if(!w||!h)return
  const aspect=w/h, body=rig.root
  if(body.parent!==scene)scene.add(body,floor)
  renderer.setViewport(0,canvas.clientHeight-h,w,h)
  camera.aspect=aspect;camera.near=.035;camera.far=20000;camera.up.copy(up)
  rig.mode(lab?'lab':view)
  if(lab){
    body.position.set(0,0,0);body.rotation.set(0,0,0);rig.pose(0,.28,0,0,0,0,0)
    floor.position.set(0,-.02,0);floor.rotation.set(-Math.PI/2,0,0)
    camera.fov=33
    const d=Math.max(3.25,4.25/aspect)*zoom, y=aspect>1.6?.5:.395
    camera.position.set(Math.sin(labOrbit)*d,y+Math.sin(labTilt)*d,Math.cos(labOrbit)*d)
    camera.lookAt(0,y,0)
  }else{
    const {s,offset}=run, row=trail.at(s), {dir,right}=row, riding=mode()==='ride'
    const pos=row.p.addScaledVector(right,offset),ground=(trail.bump(s-.59)+trail.bump(s+.64))*.5
    const pitch=Math.asin(dir.y)+Math.atan((trail.bump(s+.64)-trail.bump(s-.59))/1.23)
    body.position.copy(pos);body.position.y+=ground-.021*Math.abs(offset)
    body.rotation.set(run.lean,-Math.atan2(dir.z,dir.x)-run.yaw,pitch,'YZX')
    rig.pose(s,run.crank,ground-(riding||s>0?run.bob:ground),run.steer,run.brakeFrac,run.pedalFrac,run.lean)
    floor.position.copy(body.position);floor.position.y+=.042
    floor.rotation.set(-Math.PI/2,body.rotation.y,pitch,'YZX')
    const aim=pos.clone(), eye=pos.clone(),back=trail.at(s-2.6).dir
    const wide=clamp(1.25/aspect,1,1.75)
    if(view==='eyes'){
      camera.fov=aspect<1?94:79
      eye.addScaledVector(dir,-.16);eye.y+=1.385+run.bob*.66
      aim.copy(trail.at(s+5.3).p).addScaledVector(right,offset+run.yaw*.86);aim.y+=.08
      // Lean the rider camera INTO the turn (positive lean = right turn = head tilts right).
      camera.up.addScaledVector(right,.28*run.lean)
    }else if(view==='side'){
      const d=5.3*wide
      camera.fov=32;camera.near=d-1.92
      eye.addScaledVector(right,d);eye.y+=1.12
      aim.y+=.77
    }else if(view==='air'){
      camera.fov=51;eye.addScaledVector(back,-11).addScaledVector(right,6);eye.y+=16*wide
      aim.copy(trail.at(s+4).p)
    }else if(!riding){
      camera.fov=43
      eye.addScaledVector(dir,-2.62*wide).addScaledVector(right,2.72*wide);eye.y+=1.15+.36*wide
      aim.addScaledVector(right,-.38);aim.y+=.62
    }else{
      camera.fov=59+Math.min(run.speed*.35,6)
      eye.addScaledVector(back,-3.75*wide);eye.y+=1.96+.18*wide
      aim.lerp(trail.at(s+2.9).p,.64);aim.y+=.88
      camera.up.addScaledVector(right,.085*run.lean)
    }
    if(view!=='eyes'){
      eye.sub(aim).applyAxisAngle(up,orbit);eye.y+=tilt*eye.length();eye.add(aim)
      if(view!=='side')eye.y=Math.max(world.height(eye.x,eye.z)+.8,eye.y)
    }else aim.sub(eye).applyAxisAngle(up,orbit).add(eye).addScaledVector(up,tilt*5)
    camera.position.copy(eye);camera.lookAt(aim);world.update(pos,eye)
    if(riding){
      $('mph').textContent=mph(run.speed)
      $('metrics').textContent=`${mi(run.s)} mi  ·  ${Math.round(-run.grade)}% grade  ·  ${Math.floor(run.elapsed)}s`
      $('progress').style.width=100*run.s/trail.length+'%'
    }
  }
  camera.updateProjectionMatrix();renderer.render(scene,camera);dirty=false
}
function resize(){
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);dirty=true
}
function sheet(html){
  pause();$('sheet').innerHTML=html
  if(!dialog.open) dialog.showModal()
  $('sheet').querySelector('button')?.focus()
}
function routes(){
  if(mode()==='lab')exitLab()
  sheet(`<h2>Trail atlas</h2><p>West Coast · selected downhill sections</p>`+trails.map(t=>{
    const pts=t.data.line, xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]),a=Math.min(...xs),b=Math.min(...zs),k=68/Math.max(Math.max(...xs)-a,Math.max(...zs)-b)
    return `<button class="route" aria-pressed="${trail===t}" data-id="${t.data.id}"><svg viewBox="-4 -4 76 76" width="58" height="58"><polyline stroke="currentColor" stroke-width="2.7" fill="none" stroke-linecap="round" points="${pts.map(v=>[(v[0]-a)*k,(v[1]-b)*k].join(',')).join(' ')}"/><circle cx="${(xs[0]-a)*k}" cy="${(zs[0]-b)*k}" fill="currentColor" r="4"/></svg><span>${t.data.name}<small>${t.data.town}, ${t.data.state}</small><small>${mi(t.length)} mi · ↓ ${ft(t.drop)} ft · ${t.data.ground}</small></span>${icon(trail===t?'check':'arrow')}</button>`
  }).join('')+'<p>Choosing a trail starts at the top of its section.</p>')
  for(const b of $('sheet').querySelectorAll('.route'))b.onclick=()=>{dialog.close();load(trails.find(t=>t.data.id===b.dataset.id))}
}
function help(){
  sheet(`<h2>Ride guide</h2><dl><dt>Start / resume</dt><dd>Enter · bottom button</dd><dt>Pedal / brake</dt><dd>W / S or ↑ / ↓ · RT / LT</dd><dt>Choose a line</dt><dd>A / D or ← / → · left stick</dd><dt>Change view</dt><dd>C or 1–4 · bumpers</dd><dt>Trail light</dt><dd>L · cycle time of day</dd><dt>Look around</dt><dd>Drag · right stick</dd><dt>Pause</dt><dd>Esc or Space · Menu</dd><dt>Bike lab</dt><dd>B · top button</dd><dt>Trails</dt><dd>T · left button</dd><dt>¼× Focus</dt><dd>F · Select / View</dd><dt>Retry mark</dt><dd>R · left button in Focus</dd><dt>Swap and retry</dt><dd>G · right button in Focus</dd><dt>Menus</dt><dd>D-pad, bottom to choose, right to go back</dd></dl><button id="assist"></button>
  <p>Balance and trail following stay on. Assist adds corner braking and stronger centering. With it off, control your entry speed and lean into the bend. A skid or a wide line costs speed instead of ending your ride.</p>
  <button id="restart">Restart section</button><h3>What’s real?</h3><p><a target="_blank" rel="noopener" href="https://services9.arcgis.com/5rkKDrGuFJxI7V5b/arcgis/rest/services/USFS_National_Forest_System_Trails/FeatureServer/0">US Forest Service</a> trail ${trail.data.cn} · <a href="https://registry.opendata.aws/terrain-tiles/" rel="noopener" target="_blank">Mapzen / AWS Terrain Tiles</a>, including USGS elevation data. Smoothed trail and terrain. Vegetation, surface features, equipment and ratings are simulated. Not for navigation.</p>`)
  const update=()=>$('assist').textContent='Corner assist: '+(assist?'On':'Off')
  update();$('assist').onclick=()=>{assist=!assist;update();save()};$('restart').onclick=()=>begin(true)
}
function finish(){
  sheet(`<h2>Section complete</h2><p>${trail.data.name} · ${mi(trail.length)} mi · ↓ ${ft(trail.drop)} ft</p><h2>${run.elapsed.toFixed(1)} s</h2><p>Top speed ${mph(run.peak)} mph · ${values[0].toFixed(2)} kg build</p><div class="actions"><button class="go" id="again">Ride again</button><button id="swap">Bike lab</button></div>`)
  if(mark){$('again').textContent='Retry focus';$('again').onclick=()=>retry()}
  else $('again').onclick=()=>begin(true)
  $('swap').onclick=()=>{dialog.close();openLab()}
}
function showStats(){
  $('stats').innerHTML=['Mass','Drive','Grip','Braking','Comfort'].map((label,i)=>{
    const x=values[i],d=+(x-before[i]).toFixed(2), delta=d?`<em class="${(i?d<0:d>0)?'down':''}">${d>0?'+':''}${d}</em>`:''
    return `<div><span>${label}${i?'':' · kg'}</span><strong>${i?x:x.toFixed(2)}</strong><div class="bar"><b style="width:${i?x:x*4}%"></b></div>${delta}</div>`
  }).join('')
  $('summary').textContent=build.gear.length+' accessories · '+values[0].toFixed(2)+' kg'
}
function openLab(){
  if(mode()==='lab')return
  priorMode=mode();pause();before=values.slice();setMode('lab');showStats();choose();dirty=true
}
function exitLab(){
  if(mode()!=='lab')return
  setMode('start');intro();dirty=true;save()
  if(mark)$('original').disabled=JSON.stringify(build)===JSON.stringify(otherBike)
  if(priorMode==='ride')begin()
}
const chip=(text,active,key)=>`<button data-code="${key}" aria-pressed="${active}" class="${active?'chosen':''}">${text}</button>`
const swatchRow=(key,label)=>`<h3>${label}</h3><div class="swatches">`+colors.map((c,j)=>`<button data-code="${key}:${j}" aria-label="${label} ${c}" aria-pressed="${c===build[key]}" style="background:${c}"></button>`).join('')+`<label>${icon('plus')}<input type="color" aria-label="Custom ${label}" value="${build[key]}" data-color="${key}"></label></div>`
function choose(){
  const box=$('choices'),ref=document.activeElement?.dataset.code,prev=box.scrollTop
  $('tabs').innerHTML=['Parts','Finish','Gear'].map((t,i)=>chip(icon(['tool','paint','plus'][i])+t,t===tab,t)).join('')
  if(tab==='Parts'){
    const presetHtml='<h3>Quick builds</h3><div class="presets">'+presets.map((p,i)=>`<button data-code="preset:${i}" class="preset">${p.name}<small>${p.desc}</small></button>`).join('')+'</div>'
    box.innerHTML=presetHtml+'<div class="categories">'+Object.keys(parts).map(k=>chip(k,k===category,k)).join('')+'</div><h3>'+category+'</h3>'+parts[category].map(([name,desc,g],i)=>{
      const selected=build[category]===i, grams=g-parts[category][build[category]][2]
      return `<button class="option" data-code="part:${i}" aria-pressed="${selected}"><span>${name}<small>${desc}</small></span>${selected?icon('check'):`<b>${grams>0?'+':''}${grams} g</b>`}</button>`
    }).join('')+'<p class="small">Tap to fit. Changes compare with your build on entry. Performance ratings are out of 100.</p>'
  }else if(tab==='Gear'){
    box.innerHTML='<h3>Accessories</h3>'+Object.entries(gear).map(([name,g])=>`<button class="option" data-code="gear:${name}" aria-pressed="${build.gear.includes(name)}"><span>${name}<small>${g} g</small></span>${icon(build.gear.includes(name)?'check':'plus')}</button>`).join('')
  }else{
    box.innerHTML=
      swatchRow('paint','Frame paint')+
      swatchRow('trim','Grips & accents')+
      '<h3>Frame finish</h3><div class="patterns">'+finishes.map((k,i)=>chip(k,(build.finish??1)===i,'finish:'+i)).join('')+'</div>'+
      '<h3>Graphics</h3><div class="patterns">'+patterns.map((k,i)=>chip(k,build.pattern===i,'pattern:'+i)).join('')+'</div>'+
      '<h3>Fork finish</h3><div class="patterns">'+forkFinishes.map((k,i)=>chip(k,(build.forkFinish??0)===i,'forkFinish:'+i)).join('')+'</div>'+
      '<h3>Tire sidewall</h3><div class="patterns">'+sidewalls.map((k,i)=>chip(k,(build.sidewall??0)===i,'sidewall:'+i)).join('')+'</div>'+
      '<h3>Rim accent</h3><div class="patterns">'+rimAccents.map((k,i)=>chip(k,(build.rimAccent??0)===i,'rimAccent:'+i)).join('')+'</div>'+
      swatchRow('jersey','Rider jersey')+
      swatchRow('helmet','Helmet')+
      '<h3>Trail lighting</h3><div class="patterns">'+lightModes.map((k,i)=>chip(k,(build.timeOfDay??0)===i,'timeOfDay:'+i)).join('')+'</div>'
    for(const input of box.querySelectorAll('input')){
      input.oninput=()=>{build[input.dataset.color]=input.value;rebuild();save()};input.onchange=choose
    }
  }
  box.scrollTop=prev
  for(const btn of document.querySelectorAll('#tabs button,#choices button')){
    const k=btn.dataset.code
    if(k===ref)btn.focus({preventScroll:true})
    btn.onclick=()=>{
      if(btn.parentElement===$('tabs')){tab=k;box.scrollTop=0}
      else if(Object.hasOwn(parts,k))category=k
      else if(k.startsWith('preset:')){
        const p=presets[Number(k.slice(7))]
        if(p){build=p.build();applyLight();rebuild();save();notify('Fitted · '+p.name)}
      }else if(k.startsWith('gear:')){
        const name=k.slice(5)
        build.gear=build.gear.includes(name)?build.gear.filter(x=>x!==name):[...build.gear,name]
        rebuild();save()
      }else if(k.startsWith('part:')){
        build[category]=Number(k.slice(5));rebuild();save()
      }else if(k.includes(':')){
        const [field,val]=k.split(':')
        if(['paint','trim','jersey','helmet'].includes(field)) build[field]=colors[Number(val)]
        else build[field]=Number(val)
        if(field==='timeOfDay') applyLight()
        else rebuild()
        save()
      }
      choose()
    }
  }
}
let backup,mark=null,otherBike=null
function practice(active){
  mark=active?{...run,acc:0}:null
  otherBike=active?structuredClone(build):null
  $('focus').setAttribute('aria-pressed',active)
  $('focus').textContent=active?'¼×  ·  Exit focus':'◎  Focus'
  $('original').disabled=true
  $('original').textContent='Original bike'
  $('practiceInfo').textContent=''
}
function focusMode(){
  if(mode()==='lab')return
  if(mode()==='start')begin()
  practice(!mark)
}
function retry(swap=false){
  if(!mark)return begin(true)
  if(swap&&otherBike){
    const old=build;build=otherBike;otherBike=old
    $('original').textContent=$('original').textContent==='Original bike'?'New bike':'Original bike'
    rebuild();applyLight();save()
  }
  run={...mark};begin()
}
$('focus').onclick=focusMode
$('retry').onclick=()=>retry()
$('original').onclick=()=>retry(true)
$('stock').onclick=()=>{
  if(backup){build=backup;backup=null}else{backup=build;build=fresh()}
  $('stock').textContent=backup?'Undo reset':'Stock';applyLight();rebuild();save();choose()
}
$('shop').onclick=openLab;$('done').onclick=exitLab;$('rideTab').onclick=()=>mode()==='ride'?pause():routes()
$('go').onclick=()=>begin();$('trails').onclick=routes;$('help').onclick=help;$('pause').onclick=pause
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen()}catch{notify('Use full screen in the window controls')}}
dialog.querySelector('.close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()}
for(const [k,label] of Object.entries(views)){
  const button=document.createElement('button');button.dataset.cam=k;button.innerHTML=icon(k)+label;button.onclick=()=>setCam(k);$('cams').append(button)
}
function keyboard(){if(usingPad){usingPad=false;hints()}}
addEventListener('keydown',e=>{
  keyboard()
  if(dialog.open||e.target.tagName==='INPUT'||e.altKey||e.ctrlKey||e.metaKey)return
  const k=e.key.length===1?e.key.toLowerCase():e.key
  if(k==='Enter'&&e.target.tagName==='BUTTON')return
  if([' ','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(k))e.preventDefault()
  if(e.repeat)return
  if(k==='b'||(k==='Escape'&&mode()==='lab'))return mode()==='lab'?exitLab():openLab()
  if(mode()==='lab')return
  keys.add(k)
  if(k==='Escape')pause()
  if(k===' '||k==='Enter')mode()==='ride'?pause():begin()
  if((k==='w'||k==='ArrowUp')&&mode()==='start')begin()
  if(k==='c')cycle(1)
  if(k==='l')cycleLight()
  if(k==='t')routes()
  if(k==='f')focusMode()
  if(k==='r')retry()
  if(k==='g'&&mark&&!$('original').disabled)retry(true)
  if(cameras[k-1])setCam(cameras[k-1])
})
addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key))
addEventListener('blur',()=>{keys.clear();pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
for(const b of document.querySelectorAll('[data-hold]')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.hold)}
  b.onlostpointercapture=()=>keys.delete(b.dataset.hold)
}
addEventListener('pointerdown',keyboard)
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);hold=[e.clientX,e.clientY]}
canvas.onlostpointercapture=()=>{hold=false}
function pan(dx,dy){
  if(mode()==='lab'){labOrbit+=dx;labTilt=clamp(labTilt+dy,-.25,.9)}
  else{orbit=clamp(orbit+dx,-2.75,2.75);tilt=clamp(tilt+dy,-.31,.95)}
  dirty=true
}
canvas.onpointermove=e=>{if(hold){pan((hold[0]-e.clientX)*.007,(e.clientY-hold[1])*.005);hold=[e.clientX,e.clientY]}}
canvas.onwheel=e=>{if(mode()==='lab'){e.preventDefault();zoom=clamp(zoom+.0008*e.deltaY,.53,1.25);dirty=true}}
let previous=[],padIndex=-1
const dead=x=>Math.sign(x)*Math.max(0,(Math.abs(x)-.14)/.86)
function gamepad(dt){
  const input={assist,steer:Number(keys.has('d')||keys.has('ArrowRight'))-Number(keys.has('a')||keys.has('ArrowLeft')),brake:+(keys.has('s')||keys.has('ArrowDown')),pedal:+(keys.has('w')||keys.has('ArrowUp'))}
  let pads
  try{pads=navigator.getGamepads?.()}catch{return input}
  const pad=pads&&Array.from(pads).find(p=>p?.connected&&p.mapping==='standard')
  if(!pad){if(padIndex>=0){pause();notify('Controller disconnected · paused');padIndex=-1;previous=[];keyboard()}return input}
  if(padIndex!==pad.index){padIndex=pad.index;notify('Controller connected')}
  const btn=pad.buttons.map(b=>b.pressed),hit=i=>btn[i]&&!previous[i],x=dead(pad.axes[2]||0),y=dead(pad.axes[3]||0),stick=dead(pad.axes[0]||0)
  input.pedal=Math.max(input.pedal,pad.buttons[7]?.value||0);input.brake=Math.max(input.brake,pad.buttons[6]?.value||0)
  if(stick)input.steer=stick
  if(!usingPad&&(btn.some(Boolean)||x||y||stick)){usingPad=true;hints()}
  if(dialog.open||mode()==='lab'){
    const menu=dialog.open?dialog:$('bench'),buttons=[...menu.querySelectorAll('button')]
    const dir=hit(12)||hit(14)?-1:hit(13)||hit(15)?1:0
    if(dir)buttons[(Math.max(0,buttons.indexOf(document.activeElement))+buttons.length+dir)%buttons.length]?.focus()
    if(hit(0)&&menu.contains(document.activeElement))document.activeElement.click()
    if(hit(1)||hit(9))dialog.open?dialog.close():exitLab()
  }else{
    if(hit(9)||hit(0))mode()==='ride'?pause():begin()
    if(hit(4)||hit(5))cycle(hit(4)?-1:1)
    if(hit(8))focusMode()
    if(hit(2))mark?retry():routes()
    if(hit(1)&&mark&&!$('original').disabled)retry(true)
    if(hit(3)){openLab();$('tabs').firstChild.focus()}
  }
  if(!dialog.open&&(x||y))pan(-x*dt*2,y*dt*1.4)
  previous=btn
  return input
}
function tick(t){
  const dt=Math.min((t-last)*.001,.12);last=t
  const controls=gamepad(dt)
  if(mode()==='ride'){
    if(!hold&&!usingPad){orbit*=Math.exp(-4*dt);tilt*=Math.exp(-4*dt)}
    simulate(run,trail,values,controls,mark?dt*.25:dt);dirty=true
    if(run.speed>2.5){
      dustAcc+=dt*(run.speed*.5+run.slip*14)
      if(dustAcc>=1){
        const count=Math.min(3,Math.floor(dustAcc));dustAcc-=count
        const row=trail.at(run.s), rear=row.p.addScaledVector(row.right,run.offset).addScaledVector(row.dir,-.62)
        rear.y+=trail.bump(run.s-.59)
        const vel=row.dir.clone().multiplyScalar(-run.speed*.22)
        world.emitDust(rear,vel,count,.07+run.slip*.08)
      }
    }
    world.stepDust(dt)
    if(mark){
      const row=trail.at(run.s),ahead=trail.at(run.s+9),bend=ahead.dir.dot(row.right)
      const stop=Math.min(3+values[3]*.077,9.81*(.47+values[2]*.0054))
      const distance=run.speed**2/(2*Math.max(.5,stop-9.81*run.grade/100))
      $('practiceInfo').textContent=`+${ft(run.s-mark.s)} ft  ·  ${Math.abs(bend)<.11?'Straight':bend>0?'Right bend':'Left bend'}  ·  Stop ≈ ${ft(distance)} ft`
    }
    if(run.s>=trail.length)finish()
    if(dt>.036&&++slow===45){renderer.setPixelRatio(Math.min(1,renderer.getPixelRatio()*.8));resize()}
  }
  if(dirty)draw()
  requestAnimationFrame(tick)
}
function postNav(){if(parent!==window&&trail)parent.postMessage({type:'astrolabe:tool-nav',items:trails.map(t=>({id:t.data.id,title:t.data.name,meta:`${t.data.state} · ${t.data.town} · ${ft(t.drop)} ft`})),current:trail.data.id},'*')}
addEventListener('message',e=>{
  const d=e.data
  if(e.source!==parent||!d)return
  if(d.type==='astrolabe:tool-inset'){
    for(const k of ['top','right','bottom'])root.style.setProperty('--'+k,((k==='right'?d.float?.right:0)||d[k]||0)+'px')
  }
  if(d.type==='astrolabe:room'){
    root.dataset.room=d.theme
    for(const [k,v] of Object.entries(d.tokens))root.style.setProperty('--room-'+k,v)
  }
  if(d.type==='astrolabe:tool-nav-hello')postNav()
  if(d.type==='astrolabe:tool-nav-go'){
    const t=trails?.find(t=>t.data.id===d.id)
    if(t){dialog.close();load(t)}
  }
})
if(parent!==window){root.classList.add('embedded');parent.postMessage({type:'astrolabe:room?'},'*')}
function mergeBuild(saved){
  const b=fresh()
  if(!saved||typeof saved!=='object')return b
  for(const [k,list] of Object.entries(parts)){if(Number.isInteger(saved[k])&&list[saved[k]])b[k]=saved[k]}
  if(Array.isArray(saved.gear))b.gear=saved.gear.filter(k=>Object.hasOwn(gear,k))
  for(const k of ['paint','trim','jersey','helmet']){if(typeof saved[k]==='string'&&/^#[0-9a-f]{6}$/i.test(saved[k]))b[k]=saved[k]}
  for(const [k,list] of [['pattern',patterns],['finish',finishes],['forkFinish',forkFinishes],['sidewall',sidewalls],['rimAccent',rimAccents],['timeOfDay',lightModes]]){
    if(Number.isInteger(saved[k])&&list[saved[k]])b[k]=saved[k]
  }
  return b
}
async function init(){
  const pack=await fetch('rides.json').then(r=>r.json())
  trails=pack.rides.map(trace)
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.06
  let pref={}
  try{pref=JSON.parse(localStorage.getItem(preference))||{}}catch{}
  build=mergeBuild(pref.build)
  assist=pref.assist!==false
  rebuild();load(trails.find(t=>t.data.id===pref.trail)||trails[0]);setCam(cameras.includes(pref.view)?pref.view:'follow');hints()
  new ResizeObserver(resize).observe(canvas);resize();draw();$('loading').hidden=true;requestAnimationFrame(tick)
}
init().catch(e=>{console.error(e);$('loading').textContent='Could not open the ride. Check that WebGL is enabled and the local trail data is available.'})
