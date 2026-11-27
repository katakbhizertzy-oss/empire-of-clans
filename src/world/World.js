import * as THREE from 'three';
import {MAP_SIZE,TYPES} from '../core/data.js';
import {canPlace} from '../core/engine.js';
import {nightCanPlace} from '../night/KingdomNight.js';
import {makeNightFerry,makeNightSky,makeMoonlitDecor} from './NightFerry.js';
import {makeStructure,animateStructure,installHDMaterials} from './Models.js';
import {unitModel,animateUnit,preloadCombatAssets,releaseUnitModel} from './UnitModels.js';
import {unitVisible,DEATH_DURATION} from '../combat/UnitLifecycle.js';
import {BattleMagicFX} from './MagicVisuals.js';
import {decorateLandscape,setEnvironmentQuality,animateEnvironment} from './ScenePolish.js';
function seedRand(n){let a=n|0;return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
export class World{
 constructor(container,onSelect,onPreview){this.host=container;this.onSelect=onSelect;this.onPreview=onPreview;this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#90c3c0');this.scene.fog=new THREE.FogExp2('#acd3be',.007);
 this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.domElement.style.touchAction='none';container.appendChild(this.renderer.domElement);
 this.camera=new THREE.OrthographicCamera(-16,16,10,-10,.1,200);this.target=new THREE.Vector3(0,0,0);this.distance=40;this.zoom=1;this.yaw=Math.PI/4;this.pitch=.82;
 this.scene.add(new THREE.HemisphereLight('#e4eef2','#597d62',1.9));const sun=new THREE.DirectionalLight('#fff0cf',2.6);sun.position.set(-18,34,22);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-35;sun.shadow.camera.right=35;sun.shadow.camera.top=35;sun.shadow.camera.bottom=-35;sun.shadow.normalBias=.027;this.scene.add(sun);this.sun=sun;
 this.groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);this.ray=new THREE.Raycaster();this.pointer=new THREE.Vector2();this.models=new Map();this.unitModels=new Map();this.unitLayer=new THREE.Group();this.scene.add(this.unitLayer);this.objects=new THREE.Group();this.scene.add(this.objects);this._buildTerrain();decorateLandscape(this);this.ferry=makeNightFerry();this.scene.add(this.ferry);this.nightSky=makeNightSky();this.scene.add(this.nightSky);this.nightSky.visible=false;this.moonlitDecor=makeMoonlitDecor();this.scene.add(this.moonlitDecor);this.moonlitDecor.visible=false;this._resize();this.resizeObserver=new ResizeObserver(()=>this._resize());this.resizeObserver.observe(container);
 this._initCombatVisuals();this.pointers=new Map();this.downPos=null;this._controls();this.quality='';this.selection=null;this.placement=null;this.preview=null;this.grid.visible=false;this._camera();}
 _buildTerrain(){const rand=seedRand(10115);const seg=60;const geom=new THREE.PlaneGeometry(100,100,seg,seg);geom.rotateX(-Math.PI/2);const rgb=[];const palette=['#619b64','#6ba365','#6a9c61','#6ca368','#78a96e'];for(let i=0;i<geom.attributes.position.count;i++){const px=geom.attributes.position.getX(i),pz=geom.attributes.position.getZ(i);const edge=Math.max(Math.abs(px),Math.abs(pz));const c=new THREE.Color(palette[Math.floor(rand()*palette.length)]);if(edge>22)c.lerp(new THREE.Color('#748d66'),Math.min(1,(edge-22)/20));rgb.push(c.r,c.g,c.b);}geom.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));const base=new THREE.Mesh(geom,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}));this.terrainMesh=base;base.receiveShadow=true;base.position.y=-.11;this.scene.add(base);
 const water=new THREE.Mesh(new THREE.RingGeometry(30,47,72),new THREE.MeshStandardMaterial({color:'#4f9ca5',metalness:.16,roughness:.28,transparent:true,opacity:.76,side:THREE.DoubleSide}));water.rotation.x=-Math.PI/2;water.position.y=-.08;this.scene.add(water);this.water=water;
 const grid=new THREE.GridHelper(MAP_SIZE,MAP_SIZE,'#f4e7ae','#d6dcb4');grid.position.y=.035;grid.material.opacity=.28;grid.material.transparent=true;this.scene.add(grid);this.grid=grid;
 const stoneGeo=new THREE.DodecahedronGeometry(1,0);const stoneMat=new THREE.MeshStandardMaterial({color:'#94a89b',roughness:1});const rockCount=170;const rocks=new THREE.InstancedMesh(stoneGeo,stoneMat,rockCount);const dummy=new THREE.Object3D();for(let i=0;i<rockCount;i++){const a=rand()*Math.PI*2,r=21+rand()*25,x=Math.cos(a)*r,z=Math.sin(a)*r;dummy.position.set(x,.18,z);const size=.25+rand()*1.0;dummy.scale.set(size,.23+rand()*.7,size);dummy.rotation.set(rand()*.2,rand()*6.28,rand()*.4);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);}rocks.receiveShadow=true;this.scene.add(rocks);
 const trunkGeo=new THREE.CylinderGeometry(.1,.16,1.6,5);const leavesGeo=new THREE.ConeGeometry(1.0,2.4,7);const trunks=new THREE.InstancedMesh(trunkGeo,new THREE.MeshStandardMaterial({color:'#765d45'}),120);const leaves=new THREE.InstancedMesh(leavesGeo,new THREE.MeshStandardMaterial({color:'#397854',roughness:1}),120);for(let i=0;i<120;i++){const a=rand()*Math.PI*2,r=22+rand()*20,x=Math.cos(a)*r,z=Math.sin(a)*r,s=.55+rand()*1.1;dummy.position.set(x,.62*s,z);dummy.rotation.set(0,rand()*Math.PI*2,0);dummy.scale.set(s,s,s);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);dummy.position.y=2*s;dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);}this.scene.add(trunks,leaves);
 const pathMat=new THREE.MeshStandardMaterial({color:'#dbc89b',roughness:1});const pathGeo=new THREE.BoxGeometry(.78,.035,.78);const tiles=new THREE.InstancedMesh(pathGeo,pathMat,200);let tile=0;for(let t=0;t<40;t++){const pts=[[t-20,0],[0,t-20]];for(const [x,z]of pts){if(tile>=200)break;if(Math.abs(x)<=2&&Math.abs(z)<=2)continue;dummy.position.set(x,.01,z);dummy.scale.set(1,1,1);dummy.rotation.set(0,0,0);dummy.updateMatrix();tiles.setMatrixAt(tile++,dummy.matrix);}}tiles.count=tile;tiles.receiveShadow=true;this.scene.add(tiles);this.pathTiles=tiles;
 const cliff=new THREE.Mesh(new THREE.CylinderGeometry(28.8,32.0,2.1,8,1),new THREE.MeshStandardMaterial({color:'#8a866d',roughness:1}));cliff.position.y=-1.75;cliff.rotation.y=.3927;cliff.receiveShadow=true;this.scene.add(cliff);this.cliff=cliff;this.terrainLoader=new THREE.TextureLoader();
 }
 _initCombatVisuals(){
  const sphere=new THREE.SphereGeometry(.18,8,6),glow=new THREE.MeshBasicMaterial({color:'#ffffff'});
  this.bolts=new THREE.InstancedMesh(sphere,glow,256);this.bolts.count=0;this.bolts.frustumCulled=false;this.scene.add(this.bolts);
  const circle=new THREE.RingGeometry(.90,1.08,30),m=new THREE.MeshBasicMaterial({color:'#66f2ce',side:THREE.DoubleSide,transparent:true,opacity:.57,depthWrite:false});
  this.spellRings=new THREE.InstancedMesh(circle,m,100);this.spellRings.count=0;this.spellRings.frustumCulled=false;this.scene.add(this.spellRings);this.fxDummy=new THREE.Object3D();
  const arcGeo=new THREE.TorusGeometry(.48,.055,5,16,Math.PI*1.05);const arcMat=new THREE.MeshBasicMaterial({color:'#ffffff',side:THREE.DoubleSide,transparent:true,opacity:.77,depthWrite:false});
  this.strikeArcs=new THREE.InstancedMesh(arcGeo,arcMat,160);this.strikeArcs.count=0;this.strikeArcs.frustumCulled=false;this.scene.add(this.strikeArcs);
  // A single dynamically updated points draw call for unit knockouts (mobile-safe).
  this.deathDustGeometry=new THREE.BufferGeometry();
  this.deathDustPosition=new Float32Array(1024*3);
  this.deathDustColors=new Float32Array(1024*3);
  this.deathDustGeometry.setAttribute('position',new THREE.BufferAttribute(this.deathDustPosition,3));
  this.deathDustGeometry.setAttribute('color',new THREE.BufferAttribute(this.deathDustColors,3));
  this.deathDustGeometry.setDrawRange(0,0);
  this.deathDust=new THREE.Points(this.deathDustGeometry,new THREE.PointsMaterial({size:.19,vertexColors:true,transparent:true,opacity:.72,depthWrite:false,blending:THREE.AdditiveBlending}));
  this.deathDust.frustumCulled=false;this.scene.add(this.deathDust);
  this.battleMagic=new BattleMagicFX(this.scene);
 }
 _renderEffects(t){const b=this.state?.battle,d=this.fxDummy;if(!b){this.bolts.count=0;this.spellRings.count=0;this.strikeArcs.count=0;this.deathDustGeometry.setDrawRange(0,0);return;}
  const bolts=[...(b.projectiles||[]),...(b.attackFX||[])];this.bolts.count=Math.min(256,bolts.length);
  for(let i=0;i<this.bolts.count;i++){const p=bolts[i],l=p.kind==='chain'?.31:p.kind==='fire'?.20:.14;
   d.position.set((p.cx??p.x)-20,.75+Math.sin(t*9+i)*l,(p.cz??p.z)-20);d.scale.setScalar(p.kind==='cannon'?.34:p.kind==='arrow'?.12:.22);d.rotation.set(0,0,0);d.updateMatrix();this.bolts.setMatrixAt(i,d.matrix);
   this.bolts.setColorAt(i,new THREE.Color(({fire:'#ff863f',frost:'#8ee7f7',lightning:'#d6f7ff',chain:'#90eaff',arrow:'#ffe6a7',splash:'#ffae76',crystal:'#87ffdf',arcane:'#d6acff',cannon:'#f4d09a'})[p.kind]||'#f8ecae'));}
  this.bolts.instanceMatrix.needsUpdate=true;if(this.bolts.instanceColor)this.bolts.instanceColor.needsUpdate=true;
  let count=0;for(const u of b.units||[]){if((u.swing||0)<=0||u.hp<=0||count>=160||u.range>2.2)continue;
   const pulse=Math.sin(Math.PI*(1-u.swing/.5));if(pulse<=0)continue;d.position.set(u.x-20,.86,u.z-20);d.scale.setScalar(.5+pulse*.6);d.rotation.set(0,u.facing||0,Math.PI*.15);d.updateMatrix();this.strikeArcs.setMatrixAt(count,d.matrix);
   this.strikeArcs.setColorAt(count,new THREE.Color(({fire:'#ff8a48',blade:'#ffe1be',sword:'#ffe1be',smash:'#d2dacb'})[u.attack]||'#ecd9b3'));count++;}
  this.strikeArcs.count=count;this.strikeArcs.instanceMatrix.needsUpdate=true;if(this.strikeArcs.instanceColor)this.strikeArcs.instanceColor.needsUpdate=true;
  const effects=b.effects||[];this.spellRings.count=Math.min(100,effects.length);for(let i=0;i<this.spellRings.count;i++){const e=effects[i];const rad=e.kind==='blast'?Math.max(.2,1-e.remaining)*3:({healing:3.5,fury:3.6,thunder:2.6,frost:3.4,veil:3.6,meteor:3.4})[e.kind]||2;d.position.set(e.x-20,.12+(i%4)*.007,e.z-20);d.scale.setScalar(rad*(1+.018*Math.sin(t*4+i)));d.rotation.set(-Math.PI/2,0,0);d.updateMatrix();this.spellRings.setMatrixAt(i,d.matrix);this.spellRings.setColorAt(i,new THREE.Color(({healing:'#58f8a7',fury:'#ffb35f',thunder:'#d2f7fd',frost:'#9de5ff',veil:'#b89cee',meteor:'#ff875c',blast:'#ffbd61'})[e.kind]||'#ffffff'));}
  this.spellRings.instanceMatrix.needsUpdate=true;if(this.spellRings.instanceColor)this.spellRings.instanceColor.needsUpdate=true;
  // V12: rising spirit embers and settling dust, 12 particles per fallen unit.
  // No new geometry/material/mesh allocations during combat frames.
  let dust=0;const maxDust=this.deathDustPosition.length/3;
  for(const u of b.units||[]){
   if(u.hp>0||!Number.isFinite(u.deathAt))continue;
   const age=b.elapsed-u.deathAt;if(age<0||age>=DEATH_DURATION)continue;
   const fade=Math.max(0,1-age/DEATH_DURATION);
   const ghost=['healer','sorcerer','frostMage','veyron'].includes(u.type);
   const air=u.movement==='air';
   const hue=ghost?new THREE.Color('#8de9ff'):air?new THREE.Color('#ffbd79'):new THREE.Color('#ead2aa');
   for(let j=0;j<12&&dust<maxDust;j++,dust++){
    const seed=(u.id||'unit').split('').reduce((a,c)=>(a*31+c.charCodeAt(0))|0,17)+j*91;
    const angle=((seed*0.61803398875)%1)*Math.PI*2;
    const radius=.15+.68*(1-fade)*(j%4+1)/4;
    const idx=dust*3;
    this.deathDustPosition[idx]=u.x-20+Math.cos(angle)*radius;
    this.deathDustPosition[idx+1]=.10+(air?.4*fade:0)+(ghost?age*.9:age*.27)+j%3*.095;
    this.deathDustPosition[idx+2]=u.z-20+Math.sin(angle)*radius;
    this.deathDustColors[idx]=hue.r*fade;this.deathDustColors[idx+1]=hue.g*fade;this.deathDustColors[idx+2]=hue.b*fade;
   }
  }
  this.deathDustGeometry.setDrawRange(0,dust);
  this.deathDustGeometry.attributes.position.needsUpdate=true;
  this.deathDustGeometry.attributes.color.needsUpdate=true;
 }
 _resize(){const w=this.host.clientWidth||window.innerWidth,h=this.host.clientHeight||window.innerHeight;const aspect=w/h,viewH=25/this.zoom;this.camera.left=-viewH*aspect/2;this.camera.right=viewH*aspect/2;this.camera.top=viewH/2;this.camera.bottom=-viewH/2;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);}
 _camera(){const d=this.distance;this.camera.position.set(this.target.x+Math.cos(this.yaw)*d*Math.cos(this.pitch),d*Math.sin(this.pitch),this.target.z+Math.sin(this.yaw)*d*Math.cos(this.pitch));this.camera.lookAt(this.target);}
 focus(){this.target.set(0,0,0);this.zoom=1;this._resize();this._camera();}
 _getGround(clientX,clientY){const rect=this.renderer.domElement.getBoundingClientRect();this.pointer.set(((clientX-rect.left)/rect.width)*2-1,-((clientY-rect.top)/rect.height)*2+1);this.ray.setFromCamera(this.pointer,this.camera);const hit=new THREE.Vector3();return this.ray.ray.intersectPlane(this.groundPlane,hit)?hit:null;}
 toCell(clientX,clientY,type){const hit=this._getGround(clientX,clientY);if(!hit)return null;const d=TYPES[type];return {x:Math.floor(hit.x+MAP_SIZE/2-d.w/2+.5),z:Math.floor(hit.z+MAP_SIZE/2-d.h/2+.5)};}
 _controls(){const canvas=this.renderer.domElement;canvas.addEventListener('pointerdown',e=>{e.preventDefault();canvas.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(this.pointers.size===1)this.downPos={x:e.clientX,y:e.clientY,t:performance.now(),moved:false};});
 canvas.addEventListener('pointermove',e=>{const previous=this.pointers.get(e.pointerId);if(!previous)return;this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(this.placement){this.updatePreview(e.clientX,e.clientY);return;}if(this.pointers.size===2){const old=[...this.pointers].map(([id,p])=>id===e.pointerId?previous:p),now=[...this.pointers.values()];const d1=Math.hypot(old[0].x-old[1].x,old[0].y-old[1].y),d2=Math.hypot(now[0].x-now[1].x,now[0].y-now[1].y);this.zoom=THREE.MathUtils.clamp(this.zoom*d2/Math.max(1,d1),.45,2.45);this._resize();this._camera();if(this.downPos)this.downPos.moved=true;return;}const dx=e.clientX-previous.x,dy=e.clientY-previous.y;if(Math.hypot(e.clientX-this.downPos?.x,e.clientY-this.downPos?.y)>8&&this.downPos)this.downPos.moved=true;const k=25/this.zoom/Math.max(150,this.host.clientHeight);const right=new THREE.Vector3().subVectors(this.camera.position,this.target);right.y=0;right.normalize();const up=new THREE.Vector3(-right.z,0,right.x);this.target.addScaledVector(up,dx*k).addScaledVector(right,dy*k);this.target.x=THREE.MathUtils.clamp(this.target.x,-19,19);this.target.z=THREE.MathUtils.clamp(this.target.z,-19,19);this._camera();});
 canvas.addEventListener('pointerup',e=>{this.pointers.delete(e.pointerId);if(this.state?.battle?.active){if(this.downPos&&!this.downPos.moved){const at=this._getGround(e.clientX,e.clientY);if(at)this.onBattleTap?.(at.x+20,at.z+20);}this.downPos=null;return;}if(this.placement){this.updatePreview(e.clientX,e.clientY);return;}if(this.downPos&&!this.downPos.moved&&performance.now()-this.downPos.t<350){if(this.lastTap&&performance.now()-this.lastTap<300){this.focus();this.lastTap=0;}else{this.lastTap=performance.now();const hit=this._getGround(e.clientX,e.clientY);let found=null;if(this.state?.kingdomNight?.location!=='night'&&this.ferry.visible){const rect=this.renderer.domElement.getBoundingClientRect();this.pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);this.ray.setFromCamera(this.pointer,this.camera);if(this.ray.intersectObjects(this.ferry.children,true).length){this.onFerryTap?.();this.downPos=null;return;}}if(hit&&this.state?.kingdomNight?.location!=='night'&&Math.hypot(hit.x-this.ferry.position.x,hit.z-this.ferry.position.z)<3.2){this.onFerryTap?.();this.downPos=null;return;}if(hit)for(const [id,item]of [...this.models].reverse()){const {b}=item;const d=TYPES[b.type];if(hit.x>=b.x-20&&hit.x<=b.x-20+d.w&&hit.z>=b.z-20&&hit.z<=b.z-20+d.h){found=id;break;}}this.onSelect(found);}}this.downPos=null;});canvas.addEventListener('pointercancel',e=>{this.pointers.delete(e.pointerId);this.downPos=null;});canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom=THREE.MathUtils.clamp(this.zoom*(e.deltaY>0?.92:1.08),.45,2.45);this._resize();},{passive:false});}
 sync(s){this.state=s;
  const festivalPalette={pokewon:'#9acfb6',narudo:'#b4ccb5',mechara:'#bbaca0',starwake:'#859bc4',dragonveil:'#e9b3a0',neonlotus:'#d3abc7',timeglass:'#d7c6a5',tidalcrest:'#8abec6',runebake:'#d3bea3',moonmask:'#a99fc7',wildroot:'#a6d1ac',solstice:'#e9cfa4'};
  const sky=s.battle?.kind==='event'?festivalPalette[s.battle.eventWorld]:null;
  const night=s.kingdomNight?.location==='night'&&!s.battle;this.ferry.visible=!night&&!s.battle;this.nightSky.visible=night||s.battle?.kind==='night';this.moonlitDecor.visible=night||s.battle?.kind==='night';this.scene.background.set(night||s.battle?.kind==='night'?'#142038':sky||'#90c3c0');this.scene.fog.color.set(night||s.battle?.kind==='night'?'#293956':sky||'#acd3be');this.sun.color.set(night||s.battle?.kind==='night'?'#9db4e8':'#fff0cf');this.sun.intensity=night||s.battle?.kind==='night'?1.05:2.6;this.terrainMesh.material.color.set(night||s.battle?.kind==='night'?'#657ba4':'#ffffff');this.water.material.color.set(night||s.battle?.kind==='night'?'#364b92':'#4f9ca5');if(s.battle?.active&&this._preloadedSeed!==s.battle.seed){this._preloadedSeed=s.battle.seed;preloadCombatAssets([...Object.keys(s.battle.army||{}),...(s.battle.heroes||[])]).catch(()=>{});}this.setQuality(s.quality);this.grid.visible=s.flags.grid;const structures=s.battle?s.battle.buildings:night?s.kingdomNight.buildings:s.buildings;this.selection&& !structures.some(b=>b.id===this.selection)&&(this.selection=null);const existing=new Set(structures.map(b=>b.id));for(const [id,o]of this.models)if(!existing.has(id)){this.objects.remove(o.group);this.models.delete(id);}for(const b of structures){const old=this.models.get(b.id);const key=[b.type,b.x,b.z,b.level,b.ready,b.rotation,b.hp===0?'destroyed':''].join(':');if(old?.key===key)continue;if(old)this.objects.remove(old.group);const group=makeStructure(b);if(b.hp===0){group.scale.y=.23;group.position.y=-.3;}const d=TYPES[b.type];group.position.set(b.x-20+d.w/2,0,b.z-20+d.h/2);group.rotation.y=b.rotation||0;this.objects.add(group);this.models.set(b.id,{group,b,key});}this._highlight();}
 _highlight(){if(this.highlight){this.scene.remove(this.highlight);this.highlight.geometry.dispose();this.highlight.material.dispose();this.highlight=null;}const b=(this.state?.kingdomNight?.location==='night'&&!this.state?.battle?this.state.kingdomNight.buildings:this.state?.buildings)?.find(x=>x.id===this.selection);if(!b)return;const d=TYPES[b.type];this.highlight=new THREE.Mesh(new THREE.BoxGeometry(d.w+.15,.06,d.h+.15),new THREE.MeshBasicMaterial({color:'#f8dd87',transparent:true,opacity:.55}));this.highlight.position.set(b.x-20+d.w/2,.065,b.z-20+d.h/2);this.scene.add(this.highlight);}
 select(id){this.selection=id;this._highlight();}
 setPlacement(type,id=null){this.cancelPlacement();this.placement={type,id,x:19,z:13,valid:false};const d=TYPES[type];const b=id?(this.state.kingdomNight?.location==='night'?this.state.kingdomNight.buildings:this.state.buildings).find(o=>o.id===id):{id:'ghost',type,x:19,z:13,level:1,ready:true};this.preview=makeStructure(b);this.preview.traverse(obj=>{if(obj.isMesh){obj.castShadow=false;obj.material=obj.material.clone();obj.material.transparent=true;obj.material.opacity=.58;}});this.scene.add(this.preview);this.setPreview(19,13);}
 updatePreview(x,y){if(!this.placement)return;const p=this.toCell(x,y,this.placement.type);if(p)this.setPreview(p.x,p.z);}
 setPreview(x,z){if(!this.placement)return;const p=this.placement,d=TYPES[p.type];p.x=x;p.z=z;p.valid=this.state.kingdomNight?.location==='night'?nightCanPlace(this.state.kingdomNight,p.type,x,z,p.id):canPlace(this.state,p.type,x,z,p.id);this.preview.position.set(x-20+d.w/2,.05,z-20+d.h/2);this.preview.traverse(o=>{if(o.isMesh&&o.material.color)o.material.color.set(p.valid?'#a2f3c6':'#f8a8a4');});this.onPreview?.(p);}
 cancelPlacement(){if(this.preview){this.scene.remove(this.preview);this.preview.traverse(o=>{if(o.isMesh&&o.material.isMaterial&&o.material.transparent)o.material.dispose();});}this.preview=null;this.placement=null;}
 setQuality(q){if(this.quality===q)return;this.quality=q;installHDMaterials(q);if(q==='LOW'){this.terrainMesh.material.map=null;this.pathTiles.material.map=null;this.pathTiles.material.normalMap=null;this.pathTiles.material.needsUpdate=true;this.terrainMesh.material.needsUpdate=true;}else{this.terrainLoader.load('./textures/grass-albedo.jpg',map=>{map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(4,4);this.terrainMesh.material.map=map;this.terrainMesh.material.needsUpdate=true;},undefined,()=>{});if(['HIGH','ULTRA','EXTREME'].includes(q)){this.terrainLoader.load('./textures/paths-albedo.jpg',map=>{map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;this.pathTiles.material.map=map;this.pathTiles.material.needsUpdate=true;},undefined,()=>{});this.terrainLoader.load('./textures/paths-normal.jpg',normal=>{normal.wrapS=normal.wrapT=THREE.RepeatWrapping;this.pathTiles.material.normalMap=normal;this.pathTiles.material.normalScale=new THREE.Vector2(.27,.27);this.pathTiles.material.needsUpdate=true;},undefined,()=>{});}}const configs={LOW:[.8,false],MEDIUM:[1,false],HIGH:[1.4,true],ULTRA:[1.8,true],EXTREME:[2,true]};const [ratio,shadow]=configs[q]||configs.HIGH;setEnvironmentQuality(this,q);this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,ratio));this.renderer.shadowMap.enabled=shadow;this.sun.castShadow=shadow;this._resize();}
 render(t){
  animateEnvironment(this,t);if(this.ferry?.visible){this.ferry.userData.portal.material.opacity=.62+.15*Math.sin(t*2);this.ferry.userData.crown.rotation.y=t*.9;this.ferry.position.y=.1+Math.sin(t*1.2)*.09;}
  for(const {group} of this.models.values())animateStructure(group,t);
  const battle=this.state?.battle;
  const battleTime=battle?.elapsed??0;
  const units=(battle?.units||[]).filter(u=>unitVisible(u,battleTime));
  const ids=new Set(units.map(u=>u.id));
  for(const [id,g]of this.unitModels)if(!ids.has(id)){
   releaseUnitModel(g);
   this.unitLayer.remove(g);
   this.unitModels.delete(id);
  }
  for(const u of units){
   let g=this.unitModels.get(u.id);
   if(!g){g=unitModel(u);this.unitLayer.add(g);this.unitModels.set(u.id,g);}
   animateUnit(g,u,t,battleTime);
  }
  this._renderEffects(t);
  this.battleMagic.update(battle,t);
  this.renderer.render(this.scene,this.camera);
  return this.renderer.info.render;
 }
}
