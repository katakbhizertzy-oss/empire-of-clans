import * as THREE from 'three';
import {unitModel,animateUnit,releaseUnitModel} from '../world/UnitModels.js';
import {damageUnit} from '../combat/UnitLifecycle.js';
import {UNIT_DATA} from '../combat/GameCombat.js';
const names={swordsman:'Iron Swordsman',ranger:'Forest Ranger',colossus:'Stone Colossus',wyvern:'Ember Wyvern',rogue:'Shadow Rogue',sorcerer:'Arcane Sorcerer',legionnaire:'Bone Legionnaire',valkyrie:'Sky Valkyrie',bombardier:'Bombardier',frostMage:'Frost Mage',knight:'Royal Knight',drake:'Thunder Drake',siegeGolem:'Siege Golem',healer:'Spirit Healer',assassin:'Shadow Assassin',berserker:'Flame Berserker',guardian:'Crystal Guardian',phoenix:'Phoenix Herald',aldric:'King Aldric',sylvara:'Queen Sylvara',veyron:'Archmage Veyron',tharos:'Guardian Tharos'};
export class CharacterPreview{
 constructor(host){this.host=host;this.active=false;}
 show(id){if(!(id in names))return;this.close();this.active=true;this.serial=(this.serial||0)+1;const currentSerial=this.serial;
  this.outer=document.createElement('section');this.outer.className='unit-preview-overlay';
  this.outer.innerHTML=`<div class="unit-preview-card"><header><div><small>ORIGINAL 3D MODEL • LIVE VIEW</small><h2>${names[id]}</h2></div><button class="unit-preview-close" aria-label="Close 3D preview">✕</button></header><div class="unit-preview-canvas"></div><div class="unit-attack-preview-controls v12-controls"><button class="unit-attack-preview" type="button">⚔ ATTACK</button><button data-anim="walk" type="button">↗ WALK</button><button data-anim="hit" type="button">💥 HIT</button><button data-anim="death" type="button">☠ DEATH</button><button data-anim="respawn" type="button">↻ RESPAWN</button><small>V12 LIVE MOTION LAB • ORIGINAL GLB</small></div><p>Drag to rotate • Pinch or scroll to zoom</p></div>`;
  this.host.append(this.outer);
  this.outer.querySelector('.unit-preview-close').addEventListener('click',()=>this.close());
  this.outer.addEventListener('click',e=>{if(e.target===this.outer)this.close();});
  this.mount=this.outer.querySelector('.unit-preview-canvas');
  this.previewUnit={id:'character-preview',type:id,x:20,z:20,hp:100,maxHp:100,move:UNIT_DATA[id]?.move||1.5,movement:UNIT_DATA[id]?.movement||'ground',attack:UNIT_DATA[id]?.attack||'sword',swing:0,path:[],facing:undefined,spawnAt:0,hitAt:null,deathAt:null,moving:false};
  this.simTime=0;
  this.outer.querySelector('.unit-attack-preview').addEventListener('click',()=>{if(this.previewUnit.hp>0){this.previewUnit.swing=.5;this.previewUnit.attackStyle=this.previewUnit.attack;this.previewUnit.moving=false;}});
  this.outer.querySelectorAll('[data-anim]').forEach(btn=>btn.addEventListener('click',()=>{
   const action=btn.dataset.anim,u=this.previewUnit;
   if(action==='respawn'){
    releaseUnitModel(this.model);this.scene.remove(this.model);
    this.previewUnit={...u,hp:u.maxHp,spawnAt:this.simTime,deathAt:null,hitAt:null,hitStrength:0,swing:0,moving:false};
    this.model=unitModel(this.previewUnit);this.scene.add(this.model);return;
   }
   if(u.hp<=0)return;
   if(action==='walk'){u.moving=!u.moving;u.path=[];btn.classList.toggle('active',u.moving);}
   if(action==='hit'){u.hitAt=this.simTime;u.hitStrength=1;}
   if(action==='death')damageUnit(u,u.hp+100,this.simTime);
  }));
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x1e302f);
  this.camera=new THREE.PerspectiveCamera(36,1,.1,120);this.camera.position.set(4.1,3.0,5.5);this.camera.lookAt(0,1.3,0);
  this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'default'});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.7;
  this.mount.append(this.renderer.domElement);this.renderer.domElement.style.touchAction='none';
  const h=new THREE.HemisphereLight(0xe1f8f2,0x385047,2.3);this.scene.add(h);
  const sun=new THREE.DirectionalLight(0xffeacb,3.5);sun.position.set(-4,9,6);this.scene.add(sun);
  const rim=new THREE.DirectionalLight(0x98deff,1.7);rim.position.set(4,4,-5);this.scene.add(rim);
  const ground=new THREE.Mesh(new THREE.CylinderGeometry(1.75,1.91,.14,64),new THREE.MeshStandardMaterial({color:0x3c5850,metalness:.28,roughness:.57}));ground.position.y=-.17;this.scene.add(ground);
  const track=new THREE.Mesh(new THREE.TorusGeometry(1.51,.025,8,64),new THREE.MeshBasicMaterial({color:0xc4a16e}));track.rotation.x=Math.PI/2;track.position.y=-.07;this.scene.add(track);
  this.pointerDown=null;this.pointers=new Map();this.lastPinch=null;this.angle=.28;this.zoom=1;
  const canvas=this.renderer.domElement;
  canvas.addEventListener('pointerdown',e=>{e.preventDefault();this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});this.pointerDown={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!this.pointers.has(e.pointerId))return;this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(this.pointers.size>=2){const pair=[...this.pointers.values()];const d=Math.hypot(pair[0].x-pair[1].x,pair[0].y-pair[1].y);if(this.lastPinch)this.zoom=THREE.MathUtils.clamp(this.zoom*this.lastPinch/d,.72,1.9);this.lastPinch=d;return;}if(!this.pointerDown)return;this.angle+=(e.clientX-this.pointerDown.x)*.012;this.pointerDown={x:e.clientX,y:e.clientY};});
  const end=e=>{this.pointers.delete(e.pointerId);this.pointerDown=null;this.lastPinch=null;};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom=THREE.MathUtils.clamp(this.zoom*(e.deltaY>0?1.10:.90),.72,1.9);},{passive:false});
  this.model=unitModel(this.previewUnit);this.model.rotation.y=this.angle;this.scene.add(this.model);
  this.lastTick=performance.now();
  const animate=()=>{if(!this.active)return;this.raf=requestAnimationFrame(animate);const w=this.mount.clientWidth||500,hh=this.mount.clientHeight||340;
   if(this.renderer.domElement.width!==Math.round(w*this.renderer.getPixelRatio())||this.renderer.domElement.height!==Math.round(hh*this.renderer.getPixelRatio())){this.renderer.setSize(w,hh);this.camera.aspect=w/hh;this.camera.updateProjectionMatrix();}
   if(this.model){const now=performance.now(),dt=Math.min(.07,(now-this.lastTick)/1000);this.lastTick=now;this.simTime+=dt;this.previewUnit.swing=Math.max(0,this.previewUnit.swing-dt);animateUnit(this.model,this.previewUnit,now/1000,this.simTime);this.model.rotation.y=this.angle;}
   this.camera.position.set(4.1*this.zoom,3*this.zoom,5.5*this.zoom);this.camera.lookAt(0,1.15,0);this.renderer.render(this.scene,this.camera);};animate();
 }
 close(){if(!this.active)return;this.active=false;this.serial=(this.serial||0)+1;cancelAnimationFrame(this.raf);this.outer?.remove();this.renderer?.dispose();this.renderer?.forceContextLoss();if(this.model)releaseUnitModel(this.model);this.model=null;this.scene=null;this.renderer=null;}
}
