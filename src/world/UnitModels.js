import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {unitModel as legacyUnit,animateUnit as legacyAnimate} from './UnitModelsLegacy.js';
import {unitMotion} from '../combat/UnitLifecycle.js';

// V10 per-character key poses applied to real GLB mesh pivots. No skeletal asset replacement.
const loader=new GLTFLoader(),cache=new Map();
const types=['swordsman','ranger','colossus','wyvern','rogue','sorcerer','legionnaire','valkyrie','bombardier','frostMage','knight','drake','siegeGolem','healer','assassin','berserker','guardian','phoenix','aldric','sylvara','veyron','tharos'];
const available=new Set(types);
const mount={leg_l:[-.20,.76,0],leg_r:[.20,.76,0],arm_l:[-.48,1.43,0],arm_r:[.48,1.43,0],head:[0,1.76,0],wing_l:[-.26,1.41,-.2],wing_r:[.26,1.41,-.2],tail:[0,.88,.48]};
function load(id){if(!cache.has(id))cache.set(id,new Promise((resolve,reject)=>loader.load(`./models/units/${id}.glb`,g=>{g.scene.traverse(obj=>{if(!obj.isMesh)return;obj.castShadow=true;obj.receiveShadow=true;if(obj.material){obj.material.side=THREE.DoubleSide;obj.material.vertexColors=true;if(/crystal|staff|core|orb|eyes|rune/.test(obj.name)){obj.material=obj.material.clone();obj.material.emissive=new THREE.Color('#15414d');obj.material.emissiveIntensity=.35;}obj.material.needsUpdate=true;}});resolve(g.scene);},undefined,reject)));return cache.get(id);}
export function preloadCombatAssets(ids=[]){return Promise.allSettled(ids.filter(id=>available.has(id)).map(load));}
function rigMesh(scene,id){
 scene.updateMatrixWorld(true);
 const meshes=[];scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
 const dragon=['wyvern','drake','phoenix'].includes(id);
 const rig={};
 for(const [part,point] of Object.entries(mount)){
  const related=meshes.filter(o=>o.name===`${part}_001`||o.name.startsWith(`${part}_`));if(!related.length)continue;
  const p=new THREE.Group();p.position.set(...(dragon&&part==='head'?[0,1.55,-.55]:point));scene.add(p);scene.updateMatrixWorld(true);
  for(const m of related)p.attach(m);rig[part]=p;
 }
 // Equipment is parented to animated hands rather than floating beside them.
 const bind=(target,parts)=>{if(!target)return;for(const m of meshes)if(parts.some(n=>m.name===n+'_001'||m.name.startsWith(n+'_')))target.attach(m);};
 bind(rig.arm_r,['weapon','staff','hammer','bomb','dagger','iron_fist','spiked_fist','bow']);
 bind(rig.arm_l,['shield']);
 bind(rig.head,['helm','crest','hat','hair','hood','mask','crown','horn','beak']);
 scene.userData.rig=rig;return rig;
}
export function unitModel(u){
 const group=new THREE.Group();group.userData.unitId=u.id;group.userData.kind=u.type;
 if(!available.has(u.type)){const old=legacyUnit(u);group.add(old);group.userData.fallback=old;return group;}
 load(u.type).then(template=>{if(group.userData.disposed)return;const model=template.clone(true);model.name=`${u.type}_v10_animated_glb`;group.add(model);group.userData.rig=rigMesh(model,u.type);group.userData.loaded=true;
  const large=['colossus','siegeGolem','guardian','tharos'].includes(u.type);model.scale.setScalar(large?1.13:u.hero?1.15:['wyvern','drake','phoenix'].includes(u.type)?1.07:.96);
 }).catch(err=>{if(group.userData.disposed)return;console.warn('Unit GLB fallback',u.type,err);const old=legacyUnit(u);group.add(old);group.userData.fallback=old;});return group;
}
const smooth=(current,next,f=.22)=>THREE.MathUtils.lerp(current,next,f);
const POSES={
 swordsman:[1.35,.12,.65,1.0,.2],ranger:[.26,1.15,.15,.2,0],colossus:[1.4,1.2,.25,1.4,.6],wyvern:[.9,.9,1.1,.18,.5],
 rogue:[1.7,.45,.2,.7,.75],sorcerer:[.7,1.25,.4,.35,.2],legionnaire:[1.4,.22,.65,.6,.22],valkyrie:[1.65,.75,.65,1.0,.85],
 bombardier:[1.8,.6,.85,.4,.3],frostMage:[.75,1.2,.3,.1,.35],knight:[1.7,.35,.65,1.1,.35],drake:[.8,.8,1.25,.25,.6],
 siegeGolem:[1.55,1.3,.3,1.0,.8],healer:[.45,1.35,.3,.15,.4],assassin:[2.0,.55,.5,1.2,.9],berserker:[2.25,.45,.7,1.0,.95],
 guardian:[1.25,1.0,.4,1.0,.42],phoenix:[.85,1.3,1.5,.2,.8],
 aldric:[1.9,.55,.75,1.25,.5],sylvara:[.45,1.45,.2,.2,.25],veyron:[.8,1.6,.45,.2,.4],tharos:[1.85,1.2,.25,1.5,.7]
};
function pose(type,phase){const a=POSES[type]||POSES.swordsman;const strike=Math.sin(Math.PI*phase)**2;const attackCurve=phase<.27?-.35*(1-phase/.27):Math.sin((phase-.27)/.73*Math.PI);
 let right=-a[0]*attackCurve,left=-a[1]*strike,yaw=a[4]*strike,lean=a[3]*strike,wing=a[2]*strike;
 switch(type){
  case 'ranger':case 'sylvara':right=-.50*strike;left=-1.45*strike;yaw=-.26*strike;break; // draw bow
  case 'sorcerer':case 'frostMage':case 'veyron':right=-1.30*strike;left=-1.20*strike;yaw=.18*Math.sin(phase*Math.PI*2);break; // staff casting
  case 'bombardier':right=-2.05*Math.sin(phase*Math.PI);left=-.6*strike;break; // bomb throw
  case 'rogue':case 'assassin':right=-2.0*Math.sin(phase*Math.PI);left=.75*strike;yaw=1.05*strike;break; // spinning slash
  case 'berserker':right=-1.65*Math.sin(phase*Math.PI*3);left=-1.05*Math.sin(phase*Math.PI*2);yaw=1.2*strike;break;
  case 'colossus':case 'siegeGolem':case 'tharos':right=-1.6*attackCurve;left=-1.5*attackCurve;lean=.8*strike;break;
  case 'wyvern':case 'drake':case 'phoenix':right=0;left=0;wing=1.25*strike;lean=.4*strike;break;
  case 'healer':right=-.85*strike;left=-1.4*strike;wing=.3*strike;break;
  case 'valkyrie':right=-1.8*attackCurve;left=-.6*strike;wing=1.1*strike;yaw=1.4*strike;break;
  case 'guardian':right=-1.35*attackCurve;left=-1.1*strike;break;
 }
 return {right,left,yaw,lean,wing,strike};
}
/**
 * V12 combat animation. All phases are derived from battle elapsed time so
 * switching tabs, lowering FPS and saving/reloading do not restart a corpse.
 * Shared GLB material instances are cloned only when a unit starts dissolving.
 */
function dissolve(group, alpha) {
 if (!group.userData.fadeMeshes) {
  group.userData.fadeMeshes=[];
  group.traverse(o=>{
   if(!o.isMesh)return;
   const originals=Array.isArray(o.material)?o.material:[o.material];
   if(!originals.every(Boolean))return;
   const copies=originals.map(m=>m.clone());
   o.material=Array.isArray(o.material)?copies:copies[0];
   group.userData.fadeMeshes.push(...copies);
  });
 }
 for(const m of group.userData.fadeMeshes){m.transparent=true;m.opacity=alpha;m.depthWrite=alpha>.65;}
}
export function releaseUnitModel(group){
 group.userData.disposed=true;
 for(const material of group.userData.fadeMeshes||[])material.dispose();
 group.userData.fadeMeshes=[];
}
function setRotation(p,axis,value,k){if(p)p.rotation[axis]=smooth(p.rotation[axis],value,k);}
function easeDelta(group,time){const previous=group.userData.lastFrame;
 group.userData.lastFrame=time;
 return previous===undefined?.26:Math.min(.68,1-Math.exp(-Math.max(0,Math.min(.16,time-previous))*13));}
export function animateUnit(group,u,time,battleTime=time){
 const phaseState=unitMotion(u,battleTime),dead=phaseState.kind==='death',air=u.movement==='air';
 const moving=!dead&&u.moving===true;
 const animSpeed=(u.move||1.7)*(u.type==='berserker'?1.27:u.type==='colossus'?.63:1);
 const stride=moving?Math.sin(time*animSpeed*5.2+((u.x*1.73+u.z*.64)%6.28)):0;
 const attack=dead?0:Math.max(0,Math.min(1,(u.swing||0)/(u.attackStyle==='ability'?.65:.5)));
 const phase=1-attack;
 const action=attack>0?pose(u.type,phase):{right:0,left:0,yaw:0,lean:0,wing:0,strike:0};
 const recoil=phaseState.hit||0;
 const k=easeDelta(group,time);
 const spawn=dead?1:phaseState.spawn;
 const airHeight=air?.80:0;
 const idleFloat=dead?0:air?.095*Math.sin(time*4.2+u.x*.3):0;
 const groundBounce=dead?0:moving&&!air?.038*Math.abs(stride):0;
 let fall=0,roll=0,pitch=0,lift=0;
 if(dead){
  const f=phaseState.collapse;
  switch(phaseState.style){
   case 'heavy':roll=-.82*f;fall=-.19*f;pitch=.16*f;break;
   case 'ethereal':roll=-.34*f;lift=.45*f;pitch=-.22*f;break;
   case 'nimble':roll=-1.46*f;fall=-.22*f;pitch=.42*f;break;
   case 'aerial':roll=-1.24*f;pitch=.78*f;fall=-.70*f;break;
   default:roll=-1.29*f;fall=-.19*f;pitch=.23*f;
  }
 }
 group.position.set(u.x-20,(airHeight+idleFloat+groundBounce)*spawn + lift+fall - (1-spawn)*.26 - recoil*.075,u.z-20);
 if(Number.isFinite(u.facing)&&!dead){let delta=((u.facing-group.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI;group.rotation.y+=delta*Math.max(.08,k);}
 group.rotation.z=smooth(group.rotation.z,dead?roll:recoil*.14+Math.sin(time*.9+u.x)*.012,k);
 group.rotation.x=smooth(group.rotation.x,dead?pitch:recoil*.28+Math.sin(time*1.6)*.008,k);
 group.scale.setScalar(Math.max(.001,phaseState.scale*spawn));
 // Individual blend-shapes are lightweight parent groups; no CPU skinning.
 const rig=group.userData.rig;
 if(group.userData.fallback){
  legacyAnimate(group.userData.fallback,{...u,hp:Math.max(1,u.hp)},time);
  group.userData.fallback.position.set(0,0,0);
 }
 if(rig){
  const walkIntensity=moving?(air?.3:.49):0;
  setRotation(rig.leg_l,'x',dead?.22*phaseState.collapse:stride*walkIntensity+(u.type==='assassin'?action.strike*.18:0),k);
  setRotation(rig.leg_r,'x',dead?-.24*phaseState.collapse:-stride*walkIntensity,k);
  setRotation(rig.arm_l,'x',dead?-.55*phaseState.collapse:action.left+stride*.22*(moving?1:0)+recoil*.85,k);
  setRotation(rig.arm_r,'x',dead?-.75*phaseState.collapse:action.right-stride*.22*(moving?1:0)+recoil*.72,k);
  setRotation(rig.arm_r,'z',dead?-.31*phaseState.collapse:action.yaw*.30,k);
  setRotation(rig.head,'x',dead?.51*phaseState.collapse:-action.lean*.19+Math.sin(time*.8)*.023+recoil*.28,k);
  setRotation(rig.head,'y',dead?0:action.yaw*.35+Math.sin(time*.55+u.x)*.035,k);
  const wingFrequency=['phoenix','drake'].includes(u.type)?9:7.3;
  const flap=dead?phaseState.collapse:Math.sin(time*wingFrequency+u.x*.4);
  setRotation(rig.wing_l,'z',dead?-.14-.9*flap:-.35-.30*flap-action.wing*.45,k);
  setRotation(rig.wing_r,'z',dead?.14+.9*flap:.35+.30*flap+action.wing*.45,k);
  setRotation(rig.wing_l,'x',dead?.28*flap:action.strike*.15,k);
  setRotation(rig.wing_r,'x',dead?-.28*flap:-action.strike*.15,k);
  setRotation(rig.tail,'y',dead?.15*phaseState.collapse:Math.sin(time*3+u.x)*.26+action.yaw*.26,k);
 }
 if(dead&&phaseState.opacity<.999){dissolve(group,phaseState.opacity);}
 group.visible=phaseState.visible;
}
export const ATTACK_PROFILES=Object.freeze(POSES);
