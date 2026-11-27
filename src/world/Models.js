import * as THREE from 'three';
import {TYPES} from '../core/data.js';
const materialCache=new Map(), geometryCache=new Map();
function mat(c,metalness=0,roughness=.77,emissive=0){const key=[c,metalness,roughness,emissive].join(':');if(!materialCache.has(key))materialCache.set(key,new THREE.MeshStandardMaterial({color:c,metalness,roughness,emissive,emissiveIntensity:emissive?.32:0}));return materialCache.get(key);}
const M={stone:mat('#b0a9a0'),cream:mat('#f4deae'),sand:mat('#ccb88d'),trim:mat('#756e70'),dark:mat('#33414c'),wood:mat('#98694b'),roof:mat('#37706b'),gold:mat('#e3b760',.65,.28),ruby:mat('#ba6770',.35),blue:mat('#66e1de',.25,.22,'#145e60'),purple:mat('#be88f7',.25,.22,'#52348c'),iron:mat('#535867',.65,.31),lava:mat('#ff9b54',.1,.4,'#a45017'),grass:mat('#54794f'),water:mat('#4facae',.1,.28,'#174b53')};
function geometry(kind,...params){const key=kind+params.join(',');if(!geometryCache.has(key)){const g= kind==='box'?new THREE.BoxGeometry(...params):kind==='cyl'?new THREE.CylinderGeometry(...params):kind==='cone'?new THREE.ConeGeometry(...params):kind==='sphere'?new THREE.SphereGeometry(...params):kind==='torus'?new THREE.TorusGeometry(...params):new THREE.IcosahedronGeometry(...params);geometryCache.set(key,g);}return geometryCache.get(key);}
function mesh(group,geo,m,x,y,z,sx=1,sy=1,sz=1,rot=0){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=rot;o.castShadow=true;o.receiveShadow=true;group.add(o);return o;}
const cube=(g,m,x,y,z,sx,sy,sz,rot)=>mesh(g,geometry('box',1,1,1),m,x,y,z,sx,sy,sz,rot);
const cyl=(g,m,x,y,z,rt,rb,h,seg=10)=>mesh(g,geometry('cyl',rt,rb,h,seg),m,x,y,z);
const sphere=(g,m,x,y,z,r=1)=>mesh(g,geometry('sphere',r,10,8),m,x,y,z);
const cone=(g,m,x,y,z,r=1,h=1,n=6)=>mesh(g,geometry('cone',r,h,n),m,x,y,z);
function crystal(g,x,y,z,color=M.purple,scale=1){const c=mesh(g,geometry('ico',.48,0),color,x,y,z,scale,scale*1.55,scale);c.rotation.z=.16;return c;}
function pole(g,x,z,h=2,color=M.gold){cyl(g,M.wood,x,h/2,z,.055,.055,h,7);cone(g,color,x+.19,h-.33,z,.3,.37,3);}
function windows(g,w,d,y=1){for(const side of [-1,1])for(const t of [-.25,.25]){cube(g,M.dark,side*w/2-.013,y,t*d,.16,.37,.27);cube(g,M.gold,side*w/2-.095,y+.02,t*d,.05,.28,.19);}for(const side of [-1,1])for(const t of [-.25,.25])cube(g,M.dark,t*w,y,side*d/2-.01,.25,.36,.14);}
function battlements(g,w,d,y=2){for(let x=-w/2+.18;x<w/2;x+=.46){cube(g,M.cream,x,y,-d/2,.27,.28,.22);cube(g,M.cream,x,y,d/2,.27,.28,.22);}for(let z=-d/2+.22;z<d/2;z+=.46){cube(g,M.cream,-w/2,y,z,.22,.28,.27);cube(g,M.cream,w/2,y,z,.22,.28,.27);}}
function foundation(g,w,d){cube(g,M.sand,0,.12,0,w+.12,.24,d+.12);cube(g,M.trim,0,.23,0,w+.22,.06,d+.22);for(const x of [-w/2+.22,w/2-.22])for(const z of [-d/2+.22,d/2-.22])cyl(g,M.gold,x,.27,z,.07,.07,.12,6);}
function townHall(g,lv){const h=1.6+Math.min(lv,18)*.115;const tiers=1+Math.floor((lv-1)/4);cube(g,lv>=7?M.stone:M.wood,0,.40+h/2,0,3.18,h,2.95);cube(g,M.cream,0,.45+h,0,3.35,.25,3.1);for(let i=0;i<tiers;i++){const y=h+.61+i*.42;const scale=1-i*.12;cube(g,i%2?M.roof:M.dark,0,y,0,2.85*scale,.36,2.6*scale);cube(g,M.gold,0,y+.19,0,2.91*scale,.055,2.64*scale);}windows(g,3.18,2.95,.95);battlements(g,3.3,3.1,h+.53);cube(g,M.dark,0,.79,1.58,.65,1.05,.12);cube(g,M.gold,0,1.3,1.64,.82,.1,.15);for(const x of [-1.36,1.36])for(const z of [-1.25,1.25]){const th=1.6+lv*.085;cyl(g,lv>=8?M.stone:M.wood,x,th/2+.25,z,.40,.46,th,8);cyl(g,M.gold,x,th+.32,z,.49,.49,.12,8);cone(g,lv>=9?M.purple:M.roof,x,th+.91,z,.55,1.15,7);if(lv>=13)crystal(g,x,th+1.55,z,M.blue,.40);}if(lv>=5){for(const x of [-.83,.83])pole(g,x,-1.45,2.65,lv>=10?M.ruby:M.gold);}if(lv>=7){crystal(g,0,h+1.75,0,lv>=15?M.blue:M.purple,.58+lv*.018);for(const x of [-.9,.9])for(const z of [-.82,.82])crystal(g,x,h+1.3,z,M.blue,.17);}if(lv>=14){for(let i=0;i<4;i++){const a=i*Math.PI/2;cyl(g,M.gold,Math.cos(a)*1.55,.65,Math.sin(a)*1.55,.2,.23,.6,8);crystal(g,Math.cos(a)*1.55,1.2,Math.sin(a)*1.55,M.purple,.26);}}if(lv>=18){const ring=mesh(g,geometry('torus',1.2,.068,8,24),M.blue,0,h+1.1,0);ring.rotation.x=Math.PI/2;g.userData.spin=ring;for(let i=0;i<6;i++){const a=i*Math.PI/3;crystal(g,Math.cos(a)*1.1,h+1.17,Math.sin(a)*1.1,M.blue,.25);}}}
function mine(g,lv){cube(g,M.trim,0,.7,0,1.5,.85,1.36);cube(g,M.wood,0,1.16,0,1.8,.13,1.65);for(const x of [-.55,.55]){cube(g,M.wood,x,1.65,0,.18,.89,.17);cube(g,M.gold,x,1.5,.80,.12,.64,.1);}cube(g,M.wood,0,2.0,0,1.65,.13,1.3);for(const x of [-.55,0,.55])sphere(g,M.gold,x,.58,1,.23);cyl(g,M.iron,.66,.7,-.64,.37,.37,.18,10).rotation.z=Math.PI/2;cone(g,M.roof,0,2.3,0,1.03,.6,4).rotation.y=Math.PI/4;if(lv>5)crystal(g,-.65,1.7,0,M.gold,.18);}
function extractor(g,lv){cyl(g,M.iron,0,.54,0,.78,.88,.73,12);for(let i=0;i<6;i++){const a=i*Math.PI/3;const x=.68*Math.cos(a),z=.68*Math.sin(a);cyl(g,M.gold,x,1,z,.09,.11,1.15,6);crystal(g,x,1.7,z,M.purple,.16);}crystal(g,0,1.43,0,M.purple,.59+Math.min(lv,.2)*.02);const ring=mesh(g,geometry('torus',.77,.082,6,18),M.blue,0,1.6,0);ring.rotation.x=.45;g.userData.spin=ring;}
function vault(g,lv,purple=false){const color=purple?M.purple:M.gold;cube(g,M.stone,0,.93,0,1.47,1.2,1.48);cyl(g,color,0,1.58,0,.94,.84,.3,8);cone(g,purple?M.roof:M.gold,0,2.1,0,.86,.84,8);cube(g,M.dark,0,.82,.78,.73,.88,.1);cyl(g,color,0,.93,.85,.20,.20,.13,10).rotation.x=Math.PI/2;for(const x of [-.57,.57])for(const z of [-.54,.54])cube(g,color,x,1.1,z,.12,1.4,.12);if(lv>=8)crystal(g,0,2.65,0,color,.25);}
function tower(g,lv,cannon=false){cube(g,M.stone,0,1.0,0,1.14,1.52,1.14);cube(g,M.trim,0,1.8,0,1.55,.21,1.55);battlements(g,1.55,1.55,1.98);if(cannon){cyl(g,M.iron,0,2.1,0,.49,.55,.36,8);const tube=cyl(g,M.iron,0,2.33,.37,.22,.27,1.16,12);tube.rotation.x=Math.PI/2;cyl(g,M.gold,0,2.29,.90,.28,.29,.10,12).rotation.x=Math.PI/2;}else{for(const x of [-.45,.45])pole(g,x,0,3,M.ruby);cone(g,M.roof,0,2.62,0,.89,.92,4).rotation.y=Math.PI/4;}if(lv>=7)crystal(g,0,3.05,0,M.blue,.19);}
function drill(g,lv){cyl(g,M.trim,0,.55,0,.91,.99,.8,10);cyl(g,M.gold,0,1.0,0,.55,.76,.18,10);for(let i=0;i<5;i++){const a=i*2*Math.PI/5;crystal(g,Math.cos(a)*.70,1.26,Math.sin(a)*.70,M.purple,.27);}const spinner=crystal(g,0,1.75,0,M.purple,.49);g.userData.spin=spinner;}
function barracks(g,lv){cube(g,M.wood,0,.75,0,2.12,1,1.94);const r=cone(g,lv>=9?M.purple:M.ruby,0,1.9,0,1.68,1.36,4);r.rotation.y=Math.PI/4;cube(g,M.dark,0,.78,1.0,.65,1.0,.10);for(const x of [-1.1,1.1])pole(g,x,1.05,2.3,M.gold);}
function workshop(g){cube(g,M.wood,0,.77,0,1.45,1.05,1.24);for(const x of [-.7,.7])cube(g,M.stone,x,.84,0,.14,1.35,1.45);cone(g,M.roof,0,1.7,0,.99,.8,4).rotation.y=Math.PI/4;cube(g,M.wood,.75,1.83,0,1.05,.12,.17);cyl(g,M.gold,1.18,1.63,0,.07,.07,.43,7);}
function exotic(g,b){
 const {type,level:lv}=b,d=TYPES[type];const color=mat(d.accent,.2,.48);const royal=['clanFortress','researchAcademy','heroSanctuary','spellLab'].includes(type);
 const h=royal?1.6:1.0;
 cube(g,M.stone,0,.48+h/2,0,d.w*.78,h,d.h*.78);
 for(const x of [-d.w*.31,d.w*.31])for(const z of [-d.h*.31,d.h*.31]){cyl(g,M.trim,x,.85,z,.21,.26,1.45,8);cone(g,color,x,1.87,z,.32,.64,6);}
 if(d.category==='defense'){
  cyl(g,M.trim,0,1.4,0,.62,.58,.33,10);
  if(type==='stoneMortar'){const barrel=cyl(g,M.iron,0,1.72,.27,.37,.37,.73,12);barrel.rotation.x=.65;}
  else if(type==='skyBallista'||type==='airSpire'){cube(g,M.wood,0,1.82,0,.16,.18,1.62);for(const x of [-.7,.7])pole(g,x,0,2.15,color);}
  else if(type.includes('Trap')){cyl(g,color,0,1.85,0,.42,.42,.15,12);}
  else{crystal(g,0,2.03,0,color,.45);const ring=mesh(g,geometry('torus',.65,.065,8,18),M.gold,0,1.78,0);ring.rotation.x=.35;g.userData.spin=ring;}
 }else{
  const roof=cone(g,color,0,1.40+h,0,d.w*.59,1.1,4);roof.rotation.y=Math.PI/4;
  cube(g,M.wood,0,.67,d.h*.40,.55,.80,.12);
  for(const x of [-d.w*.26,d.w*.26]){cube(g,M.gold,x,1.1,d.h*.4,.28,.34,.08);}
  if(['spellLab','researchAcademy','healingShrine'].includes(type))crystal(g,0,2.2+h,0,color,.4);
  else if(type==='trainingCamp')for(let i=-1;i<=1;i++)pole(g,i*.67,-d.h*.31,2,color);
  else for(let i=-1;i<=1;i++)cube(g,M.wood,i*.75,.26,d.h*.51,.5,.15,.65);
 }
 if(lv>8){for(let i=0;i<4;i++){const a=i*Math.PI/2;crystal(g,Math.cos(a)*(d.w*.27),1.25,Math.sin(a)*(d.h*.27),color,.15);}}
}
function wall(g,lv){cube(g,M.stone,0,.45,0,.93,.74,.72);cube(g,M.trim,0,.89,0,1,.12,.83);for(const x of [-.35,.35])cube(g,M.cream,x,1.05,0,.24,.32,.77);if(lv>8)cube(g,M.gold,0,.48,.39,.16,.42,.10);}
export function makeStructure(b){const d=TYPES[b.type];const group=new THREE.Group();group.userData.buildingId=b.id;foundation(group,d.w*.91,d.h*.91);switch(b.type){case 'hall':townHall(group,b.level);break;case 'goldMine':mine(group,b.level);break;case 'manaExtractor':extractor(group,b.level);break;case 'goldVault':vault(group,b.level);break;case 'manaReservoir':vault(group,b.level,true);break;case 'rangerTower':tower(group,b.level);break;case 'ironCannon':tower(group,b.level,true);break;case 'shadowDrill':drill(group,b.level);break;case 'crystalStorage':vault(group,b.level,true);break;case 'barracks':barracks(group,b.level);break;case 'workshop':workshop(group);break;case 'wall':wall(group,b.level);break;default:exotic(group,b);break;}
 if(!b.ready){const scaff=new THREE.Mesh(geometry('box',d.w*.95,2.6,d.h*.95),new THREE.MeshBasicMaterial({color:'#66dcf3',transparent:true,opacity:.14,depthWrite:false}));scaff.position.y=1.3;scaff.userData.construction=true;group.add(scaff);for(const xx of [-d.w*.41,d.w*.41])for(const zz of [-d.h*.41,d.h*.41])cube(group,M.wood,xx,1.5,zz,.095,2.7,.095);}
 return group;}
export function animateStructure(group,time){if(group.userData.spin){group.userData.spin.rotation.y=time*.5;group.userData.spin.position.y+=Math.sin(time*2)*.00055;}}
// Tiered on-demand 2K PBR packs. Geometry remains playable if images fail to load.
let loadEpoch=0;
export function installHDMaterials(quality){
 const epoch=++loadEpoch;
 const names={stone:'stone',cream:'paths',sand:'sand',trim:'cliff',dark:'obsidian',wood:'wood',roof:'roof',gold:'gold',ruby:'cloth',blue:'crystal',purple:'rune',iron:'metal',lava:'lava',grass:'grass',water:'water'};
 const tiers={LOW:[],MEDIUM:['stone','roof'],HIGH:['stone','roof','wood','gold','metal'],ULTRA:Object.keys(names).slice(0,11),EXTREME:Object.keys(names)};
 const chosen=new Set(tiers[quality]||tiers.HIGH),loader=new THREE.TextureLoader();
 for(const [key,base]of Object.entries(names)){
  const target=M[key];if(!chosen.has(key)){target.map=null;target.normalMap=null;target.needsUpdate=true;continue;}
  for(const [suffix,prop]of [['albedo','map'],['normal','normalMap']]){
   loader.load(`./textures/${base}-${suffix}.jpg`,texture=>{if(epoch!==loadEpoch){texture.dispose();return;}texture.colorSpace=prop==='map'?THREE.SRGBColorSpace:THREE.NoColorSpace;texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=quality==='EXTREME'?8:4;target[prop]=texture;target.needsUpdate=true;},undefined,()=>{ /* original flat PBR material is the fallback */ });
  }
 }
}
