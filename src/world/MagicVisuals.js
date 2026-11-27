import * as THREE from 'three';

// Six spell families with differentiated particle language; pooled instance geometry.
// VFX-only: spell mechanics, cooldown and costs remain authoritative in GameCombat.js.
const PALETTE={healing:'#60f6ae',fury:'#ffa94a',thunder:'#c6edff',frost:'#b6edff',veil:'#a17ce8',meteor:'#ff6f3b',blast:'#f6c978'};
const palette=k=>new THREE.Color(PALETTE[k]||'#ffffff');
export class BattleMagicFX{
 constructor(scene){
  this.scene=scene;
  const material=(opacity)=>new THREE.MeshBasicMaterial({color:'#ffffff',vertexColors:false,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false});
  this.dummy=new THREE.Object3D();
  this.particles=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.13,1),material(.89),1100);
  this.shards=new THREE.InstancedMesh(new THREE.ConeGeometry(.11,.37,5),material(.92),450);
  this.runes=new THREE.InstancedMesh(new THREE.TorusGeometry(1,.033,5,42),material(.45),90);
  this.particles.frustumCulled=this.shards.frustumCulled=this.runes.frustumCulled=false;
  scene.add(this.particles,this.shards,this.runes);
  this.particles.count=this.shards.count=this.runes.count=0;
 }
 update(b,time){
  const d=this.dummy;let pi=0,si=0,ri=0;
  const effects=b?.effects||[];
  const add=(mesh,idx,x,y,z,sx,sy,sz,c,rx=0,rz=0)=>{
   if(idx>=mesh.instanceMatrix.count)return idx;
   d.position.set(x-20,y,z-20);d.scale.set(sx,sy,sz);d.rotation.set(rx,time*.15+idx*.12,rz);d.updateMatrix();mesh.setMatrixAt(idx,d.matrix);mesh.setColorAt(idx,palette(c));return idx+1;
  };
  for(const e of effects){
   const kind=e.kind, r=({healing:3.5,fury:3.6,thunder:2.6,frost:3.4,veil:3.6,meteor:3.4,blast:2.5})[kind]||2;
   if(ri<90)ri=add(this.runes,ri,e.x,.09,e.z,r,.5,r,kind,Math.PI/2);
   if(kind==='frost'||kind==='veil'){
    if(ri<90)ri=add(this.runes,ri,e.x,.12,e.z,r*.82,.5,r*.82,kind,Math.PI/2);
   }
   const n=kind==='meteor'||kind==='thunder'?48:kind==='healing'?35:kind==='blast'?23:27;
   for(let i=0;i<n;i++){
    const seed=(i*19.17+e.x*7.13+e.z*13.7),ang=i*Math.PI*(3-Math.sqrt(5))+time*(kind==='fury'?.95:.25),
     q=Math.sqrt((i+.5)/n)*r,vel=(time*.68+seed*.19)%1;
    let x=e.x+Math.cos(ang)*q,z=e.z+Math.sin(ang)*q,y=.25+(kind==='veil'?.8:kind==='frost'?.2:1.7)*vel;
    let size=.08;
    if(kind==='meteor'){x=e.x+Math.cos(ang)*q*.8;z=e.z+Math.sin(ang)*q*.8;y=.25+5*(1-vel);size=.16;}
    if(kind==='thunder'){y=.20+2.6*Math.abs(Math.sin(time*9+i*.63));size=.12;}
    if(kind==='blast'){y=.20+1.4*vel;size=.15;}
    if(kind==='frost'){y=.12+.35*Math.abs(Math.sin(time+i*.4));size=.10;}
    if(kind==='healing'){y=.2+2.7*vel;size=.095;}
    if(kind==='fury'){y=.2+1.1*vel;size=.12;}
    if(kind==='veil'){y=.25+1.5*vel;size=.10;}
    if(pi<1100)pi=add(this.particles,pi,x,y,z,size,size,size,kind);
    if((kind==='frost'||kind==='fury'||kind==='meteor'||kind==='thunder')&&i%3===0&&si<450){
     const H=kind==='meteor'?.68:kind==='thunder'?.46:.34;
     si=add(this.shards,si,x,y+H*.4,z,.14,H,.14,kind,kind==='meteor'?.9:0,i*.8);
    }
   }
  }
  // Active hero abilities receive their own aura, including in a live battle.
  for(const u of b?.units||[]){
   if(!u.hero||u.hp<=0||!(u.boost>0))continue;
   const c={aldric:'fury',sylvara:'frost',veyron:'thunder',tharos:'healing'}[u.type]||'fury';
   if(ri<90)ri=add(this.runes,ri,u.x,.14,u.z,1.15,.5,1.15,c,Math.PI/2);
   for(let j=0;j<12;j++){
    const a=time*2.2+j*Math.PI/6,x=u.x+Math.cos(a)*.74,z=u.z+Math.sin(a)*.74;
    if(pi<1100)pi=add(this.particles,pi,x,.4+j%4*.27,z,.075,.075,.075,c);
   }
  }
  for(const [mesh,count] of [[this.particles,pi],[this.shards,si],[this.runes,ri]]){
   mesh.count=count;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
 }
}
