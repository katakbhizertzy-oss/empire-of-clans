/** Lightweight environment dressing, intentionally instanced for Android GPUs. */
import * as THREE from 'three';
const palette={grass:'#548b58',flower:'#dfcb8e'};
const randSeed=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
export function decorateLandscape(world){const rand=randSeed(710291),scene=world.scene,dummy=new THREE.Object3D();
 // Ground cover is *outside* the 40x40 construction region so it cannot mislead placement.
 const bladeGeo=new THREE.ConeGeometry(.10,.35,4);const bladeMat=new THREE.MeshStandardMaterial({color:'#5c9b61',roughness:1,side:THREE.DoubleSide});
 const grasses=new THREE.InstancedMesh(bladeGeo,bladeMat,1100);grasses.instanceMatrix.setUsage(THREE.StaticDrawUsage);
 for(let i=0;i<grasses.count;i++){const a=rand()*Math.PI*2,r=22+rand()*25;dummy.position.set(Math.cos(a)*r,.09,Math.sin(a)*r);dummy.rotation.set(0,rand()*6.283,rand()*.22-.1);dummy.scale.set(.5+rand()*1.2,.55+rand()*1.9,.6+rand());dummy.updateMatrix();grasses.setMatrixAt(i,dummy.matrix);grasses.setColorAt(i,new THREE.Color().setHSL(.29+rand()*.075,.27+rand()*.14,.24+rand()*.16));}grasses.frustumCulled=false;scene.add(grasses);
 // Wildflowers: original low-poly assets; no individual draw calls.
 const flowerGeo=new THREE.IcosahedronGeometry(.11,0),flowerMat=new THREE.MeshStandardMaterial({color:'#f5dfb2',emissive:'#615020',emissiveIntensity:.08,roughness:.84});
 const flowers=new THREE.InstancedMesh(flowerGeo,flowerMat,360);for(let i=0;i<flowers.count;i++){const a=rand()*Math.PI*2,r=22+rand()*26;dummy.position.set(Math.cos(a)*r,.21,Math.sin(a)*r);dummy.rotation.set(rand(),rand()*6.28,rand());dummy.scale.setScalar(.6+rand()*.75);dummy.updateMatrix();flowers.setMatrixAt(i,dummy.matrix);flowers.setColorAt(i,new THREE.Color(['#fbe7b5','#dd99ba','#b8ddf7','#f5b376','#e6d6f0'][Math.floor(rand()*5)]));}scene.add(flowers);
 // Two transparent ripple groups reuse geometry; material displacement is normal-map based.
 const rippleMat=new THREE.MeshBasicMaterial({color:'#c2fbef',transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false});
 const ripple=new THREE.InstancedMesh(new THREE.RingGeometry(.22,.26,20),rippleMat,80);for(let i=0;i<ripple.count;i++){const a=rand()*Math.PI*2,r=31+rand()*14;dummy.position.set(Math.cos(a)*r,-.055,Math.sin(a)*r);dummy.rotation.set(-Math.PI/2,0,rand()*3.14);dummy.scale.setScalar(.4+rand()*2.4);dummy.updateMatrix();ripple.setMatrixAt(i,dummy.matrix);}scene.add(ripple);
 // Add far foliage depth with mid-size rounded shrub masses, instead of only identical cones.
 const shrubGeo=new THREE.IcosahedronGeometry(.75,1),shrubMat=new THREE.MeshStandardMaterial({color:'#36694b',roughness:1});const shrubs=new THREE.InstancedMesh(shrubGeo,shrubMat,135);
 for(let i=0;i<shrubs.count;i++){const a=rand()*Math.PI*2,r=24+rand()*21;dummy.position.set(Math.cos(a)*r,.17,Math.sin(a)*r);dummy.rotation.set(0,rand()*6.28,0);dummy.scale.set(.5+rand()*.8,.25+rand()*.5,.5+rand()*.8);dummy.updateMatrix();shrubs.setMatrixAt(i,dummy.matrix);shrubs.setColorAt(i,new THREE.Color().setHSL(.33+rand()*.09,.25+rand()*.2,.22+rand()*.17));}scene.add(shrubs);
 world.envDetails={grasses,flowers,ripple,shrubs};
}
export function setEnvironmentQuality(world,q){const high=!['LOW','MEDIUM'].includes(q);if(world.envDetails){world.envDetails.grasses.visible=q!=='LOW';world.envDetails.flowers.visible=q!=='LOW';world.envDetails.shrubs.visible=true;world.envDetails.ripple.visible=high;}
 if(!world.water)return;
 const material=world.water.material;material.roughness=q==='EXTREME'?.16:q==='ULTRA'?.2:.31;material.metalness=.08;material.opacity=.91;material.needsUpdate=true;
 if(q==='LOW'){material.map?.dispose();material.normalMap?.dispose();material.map=null;material.normalMap=null;return;}if(q==='MEDIUM'){material.normalMap?.dispose();material.normalMap=null;}
 const loader=new THREE.TextureLoader();const token=world._waterQualityToken=(world._waterQualityToken||0)+1;
 for(const [suffix,property] of [['albedo','map'],['normal','normalMap']]){
  if(q==='MEDIUM'&&suffix==='normal')continue;
  loader.load(`./textures/water-${suffix}.jpg`,tex=>{if(world._waterQualityToken!==token){tex.dispose();return;}tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(5,5);tex.colorSpace=property==='map'?THREE.SRGBColorSpace:THREE.NoColorSpace;tex.anisotropy=q==='EXTREME'?8:4;if(material[property])material[property].dispose();material[property]=tex;if(property==='normalMap')material.normalScale=new THREE.Vector2(.24,.24);material.needsUpdate=true;},undefined,()=>{});
 }
}
export function animateEnvironment(world,t){const mat=world.water?.material;if(mat?.map){mat.map.offset.x=t*.0015;mat.map.offset.y=t*.0024;}if(mat?.normalMap){mat.normalMap.offset.x=-t*.002;mat.normalMap.offset.y=t*.0008;} }
