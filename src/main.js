import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const canvas=document.querySelector('#game'), ui=document.querySelector('#ui');
ui.innerHTML=`<style>
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#101313;font-family:Georgia,'Times New Roman',serif}#game{display:block;width:100%;height:100%}.top{position:absolute;left:24px;top:18px;color:#f3ebd4;text-shadow:0 2px 8px #000}.brand{font-size:26px;font-weight:800;letter-spacing:3px}.brand i{color:#e6a93d;font-style:normal}.quest{margin-top:7px;font-size:14px;color:#d8ccb2}.quest b{color:#f1c15a}.bars{position:absolute;right:24px;top:22px;width:220px;color:#eae1c9;text-align:right}.hprow{display:flex;align-items:center;gap:9px;justify-content:flex-end}.heart{color:#ef5b43;font-size:18px}.hp{width:150px;height:10px;border:2px solid #4b3d2e;background:#201b18;transform:skew(-12deg)}.hpfill{height:100%;width:100%;background:linear-gradient(90deg,#b42e28,#ef7749);transition:.25s}.shards{margin-top:8px;font-size:15px}.shards b{color:#facb54}.cross{position:absolute;left:50%;top:50%;width:5px;height:5px;border:1px solid rgba(255,255,255,.5);transform:translate(-50%,-50%);box-shadow:0 0 8px #fff}.toast{position:absolute;left:50%;bottom:115px;transform:translateX(-50%);color:#fff3c8;background:rgba(24,20,15,.82);border:1px solid #9d7a45;padding:9px 18px;font-size:14px;opacity:0;transition:.25s}.toast.show{opacity:1}.controls{position:absolute;left:24px;bottom:20px;display:flex;gap:8px}.key{width:42px;height:42px;border:1px solid #9a8055;background:rgba(20,22,20,.78);color:#e5d7b7;display:flex;align-items:center;justify-content:center;border-radius:6px;font:13px sans-serif;box-shadow:0 4px 12px #0006}.attack{position:absolute;right:24px;bottom:22px;width:76px;height:76px;border-radius:50%;border:2px solid #d6b568;background:rgba(42,35,25,.82);color:#f7dda0;font-size:11px;letter-spacing:1px}.attack:active{transform:scale(.94)}.joystick{display:none}.damage{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 0 rgba(180,30,20,0);transition:.15s}.damage.hit{box-shadow:inset 0 0 100px rgba(180,30,20,.7)}.gameover{position:absolute;inset:0;background:rgba(10,10,9,.72);display:none;align-items:center;justify-content:center;flex-direction:column;color:#eee0bc}.gameover.show{display:flex}.gameover h1{font-size:54px;margin:0;color:#e9a845}.gameover button{margin-top:18px;border:1px solid #d9ba72;background:#4a3924;color:#fff1c8;padding:12px 28px;font:16px Georgia;cursor:pointer}@media(max-width:700px){.top{left:14px;top:12px}.brand{font-size:18px}.quest{font-size:12px}.bars{right:12px;top:12px;width:175px}.hp{width:110px}.controls{display:none}.joystick{display:block;position:absolute;left:20px;bottom:20px;width:104px;height:104px;border-radius:50%;border:1px solid rgba(236,218,173,.28);background:rgba(20,20,18,.28)}.joystick i{position:absolute;width:46px;height:46px;left:29px;top:29px;border-radius:50%;background:rgba(236,218,173,.42)}.attack{right:18px;bottom:25px;width:68px;height:68px}}
</style><div class="damage"></div><div class="top"><div class="brand">EMBER<i>KEEP</i></div><div class="quest">THE OLD GATE · <b id="questText">Recover the ember shards</b></div></div><div class="bars"><div class="hprow"><span class="heart">◆</span><div class="hp"><div class="hpfill"></div></div></div><div class="shards">EMBER SHARDS <b id="shards">0 / 5</b></div></div><div class="cross"></div><div class="toast"></div><div class="controls"><div class="key">W</div><div class="key">A</div><div class="key">S</div><div class="key">D</div></div><div class="joystick"><i></i></div><button class="attack">STRIKE</button><div class="gameover"><h1 id="endTitle">THE KEEP FALLS</h1><p id="endText">The ember fades...</p><button id="again">TRY AGAIN</button></div>`;

const scene=new THREE.Scene();scene.background=new THREE.Color(0x9ba7a2);scene.fog=new THREE.Fog(0x8e9a93,18,48);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const camera=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.1,100);
scene.add(new THREE.HemisphereLight(0xdce8d4,0x3b3429,3.2));
scene.add(new THREE.AmbientLight(0xbfcab8,.8));
const sun=new THREE.DirectionalLight(0xffe7b5,4);sun.position.set(-12,18,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=sun.shadow.camera.bottom=-24;sun.shadow.camera.right=sun.shadow.camera.top=24;scene.add(sun);

const loader=new GLTFLoader(), base='assets/Models/GLB format/';
async function glb(name,pos=[0,0,0],rot=[0,0,0],scale=1){const g=await loader.loadAsync(base+name+'.glb');const o=g.scene;o.position.set(...pos);o.rotation.set(...rot);o.scale.setScalar(scale);o.traverse(x=>{if(x.isMesh){x.castShadow=true;x.receiveShadow=true}});scene.add(o);return o}

// terrain
const ground=new THREE.Mesh(new THREE.CircleGeometry(32,48),new THREE.MeshStandardMaterial({color:0x6f7867,roughness:.95}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const cobble=new THREE.MeshStandardMaterial({map:await new THREE.TextureLoader().loadAsync(base+'Textures/cobblestone.png'),roughness:.9});cobble.map.colorSpace=THREE.SRGBColorSpace;cobble.map.wrapS=cobble.map.wrapT=THREE.RepeatWrapping;cobble.map.repeat.set(12,12);
const path=new THREE.Mesh(new THREE.PlaneGeometry(7,42),cobble);path.rotation.x=-Math.PI/2;path.position.set(0,0.03,-5);path.receiveShadow=true;scene.add(path);

// castle walls and gate
for(const z of [-18,-13,-8,-3]){await glb('wall-fortified',[z,0,-20],[0,z===-8?0:Math.PI/2,0],1)}
await glb('wall-fortified-gate',[0,0,-20],[0,0,0],1);
for(let i=-3;i<=3;i++){await glb(i%2?'battlement-half':'battlement',[i*2,2.15,-20],[0,0,0],1)}
for(const x of [-20,20])for(let z=-17;z<=17;z+=4)await glb('wall-fortified',[x,0,z],[0,Math.PI/2,0],1);
for(const x of [-11,-7,7,11])await glb('tower',[x,0,-18],[0,0,0],1);

// perimeter props
await glb('tree-large',[-15,0,-14],[0,.5,0],1.1);await glb('tree-large',[15,0,-12],[0,-.4,0],1.2);
await glb('tree-shrub',[18,0,8],[0,.2,0],1);await glb('tree-shrub',[-18,0,10],[0,-.3,0],1);
for(const p of [[-6,-12],[6,-10],[-8,4],[9,8]])await glb('barrels',[p[0],0,p[1]],[0,Math.PI/4,0],1);
await glb('detail-crate',[8,0,-5],[0,.3,0],1);await glb('detail-crate',[10,0,-6],[0,.8,0],1);
await glb('water',[0,-.35,19],[0,0,0],3);

// player
const player=new THREE.Group();
const mat=new THREE.MeshStandardMaterial({color:0x6d91a6,metalness:.65,roughness:.3});
const cape=new THREE.Mesh(new THREE.ConeGeometry(.48,1.15,5),new THREE.MeshStandardMaterial({color:0x7b2523,roughness:.8}));cape.position.y=.95;cape.rotation.z=.08;player.add(cape);
const body=new THREE.Mesh(new THREE.CylinderGeometry(.35,.42,.9,7),mat);body.position.y=.95;player.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(.28,10,8),new THREE.MeshStandardMaterial({color:0xd1b18a,roughness:.8}));head.position.y=1.62;player.add(head);
const helm=new THREE.Mesh(new THREE.ConeGeometry(.35,.45,8),mat);helm.position.y=1.86;player.add(helm);
const sword=new THREE.Group();const blade=new THREE.Mesh(new THREE.BoxGeometry(.09,.8,.05),new THREE.MeshStandardMaterial({color:0xdde5dc,metalness:.85,roughness:.18}));blade.position.y=.42;sword.add(blade);sword.position.set(.48,.9,.05);player.add(sword);
player.position.set(0,0,8);scene.add(player);

function makeEnemy(pos){const g=new THREE.Group();const skin=new THREE.MeshStandardMaterial({color:0x586b54,roughness:.75});const body=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.6,4,8),skin);body.position.y=.75;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.32,8,6),skin);head.position.y=1.48;g.add(head);const eyes=new THREE.Mesh(new THREE.SphereGeometry(.055,6,4),new THREE.MeshBasicMaterial({color:0xffaa28}));eyes.position.set(.13,1.5,.25);g.add(eyes);const eye2=eyes.clone();eye2.position.x=-.13;g.add(eye2);const bar=new THREE.Mesh(new THREE.PlaneGeometry(.8,.08),new THREE.MeshBasicMaterial({color:0xb33a2e,side:THREE.DoubleSide}));bar.position.y=1.95;g.add(bar);g.position.copy(pos);g.userData={hp:3,base:pos.clone(),phase:Math.random()*6};g.traverse(x=>{if(x.isMesh){x.castShadow=true;x.receiveShadow=true}});scene.add(g);return g}
const enemies=[makeEnemy(new THREE.Vector3(-7,0,-5)),makeEnemy(new THREE.Vector3(7,0,-8)),makeEnemy(new THREE.Vector3(-4,0,-14)),makeEnemy(new THREE.Vector3(5,0,2))];

function makeShard(pos){const g=new THREE.Group();const core=new THREE.Mesh(new THREE.OctahedronGeometry(.28),new THREE.MeshStandardMaterial({color:0xffba34,emissive:0xff7b16,emissiveIntensity:2,roughness:.2}));g.add(core);const ring=new THREE.Mesh(new THREE.TorusGeometry(.45,.025,6,24),new THREE.MeshBasicMaterial({color:0xffdda0}));ring.rotation.x=Math.PI/2;g.add(ring);g.position.copy(pos);scene.add(g);return g}
const shards=[makeShard(new THREE.Vector3(-9,1,-9)),makeShard(new THREE.Vector3(9,1,-13)),makeShard(new THREE.Vector3(-10,1,4)),makeShard(new THREE.Vector3(10,1,7)),makeShard(new THREE.Vector3(0,1,-16))];

const keys={},joy={x:0,y:0};let hp=5,got=0,ended=false,lastAttack=0;
addEventListener('keydown',e=>keys[e.key.toLowerCase()]=true);addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
const joystick=document.querySelector('.joystick'),stick=joystick.querySelector('i');
joystick.addEventListener('pointerdown',e=>{joystick.setPointerCapture(e.pointerId);moveJoy(e)});joystick.addEventListener('pointermove',e=>{if(joystick.hasPointerCapture(e.pointerId))moveJoy(e)});joystick.addEventListener('pointerup',()=>{joy.x=joy.y=0;stick.style.transform=''});
function moveJoy(e){const r=joystick.getBoundingRect?.()??joystick.getBoundingClientRect();const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,l=Math.max(r.width/2,Math.hypot(x,y));joy.x=x/l;joy.y=y/l;stick.style.transform=`translate(${joy.x*24}px,${joy.y*24}px)`}
function attack(){if(ended||performance.now()-lastAttack<450)return;lastAttack=performance.now();sword.rotation.z=-1.5;setTimeout(()=>sword.rotation.z=0,180);for(const e of enemies){if(e.parent&&player.position.distanceTo(e.position)<2.1){e.userData.hp--;const d=e.position.clone().sub(player.position).normalize();e.position.add(d*.5);if(e.userData.hp<=0){scene.remove(e);showToast('Guardian defeated')}}}}
document.querySelector('.attack').addEventListener('pointerdown',attack);addEventListener('pointerdown',e=>{if(e.target===canvas)attack()});
let toastTimer;function showToast(s){const t=document.querySelector('.toast');t.textContent=s;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),1800)}
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}addEventListener('resize',resize);resize();
function updateHp(){document.querySelector('.hpfill').style.width=(hp/5*100)+'%'}
function end(win){ended=true;document.querySelector('.gameover').classList.add('show');document.querySelector('#endTitle').textContent=win?'KEEP RECLAIMED':'THE KEEP FALLS';document.querySelector('#endText').textContent=win?'The ember burns bright once more.':'The ember fades...'}
document.querySelector('#again').onclick=()=>location.reload();

const clock=new THREE.Clock();let inv=0;
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.033),t=clock.elapsedTime;
 const x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joy.x;
 const z=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+joy.y;
 if(!ended&&Math.hypot(x,z)){const l=Math.hypot(x,z),dx=x/l,dz=z/l;const nx=THREE.MathUtils.clamp(player.position.x+dx*dt*5,-14,14),nz=THREE.MathUtils.clamp(player.position.z+dz*dt*5,-17,14);player.position.set(nx,0,nz);player.rotation.y=Math.atan2(dx,dz)}
 for(const s of shards){if(s.parent){s.rotation.y+=dt;s.position.y=1+.12*Math.sin(t*2+s.position.x);if(player.position.distanceTo(s.position)<1.1){scene.remove(s);got++;document.querySelector('#shards').textContent=`${got} / 5`;showToast(got===5?'The gate is open':'Ember shard recovered');if(got===5)end(true)}}}
 inv-=dt;for(const e of enemies){if(!e.parent)continue;e.userData.phase+=dt*.8;const dx=player.position.x-e.position.x,dz=player.position.z-e.position.z,d=Math.hypot(dx,dz);if(d<9&&d>.8){e.position.x+=dx/d*dt*.9;e.position.z+=dz/d*dt*.9;e.rotation.y=Math.atan2(dx,dz)}else{e.position.x=e.userData.base.x+Math.sin(e.userData.phase)*.8;e.position.z=e.userData.base.z+Math.cos(e.userData.phase*.7)*.5}if(d<1.05&&inv<=0){inv=1.1;hp--;updateHp();document.querySelector('.damage').classList.add('hit');setTimeout(()=>document.querySelector('.damage').classList.remove('hit'),140);if(hp<=0)end(false)}}
 const target=player.position.clone().add(new THREE.Vector3(0,8.5,12));camera.position.lerp(target,.075);camera.lookAt(player.position.x,.5,player.position.z-4);
 renderer.render(scene,camera)}animate();showToast('Find five ember shards');
