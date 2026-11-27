import * as THREE from 'three';
const mat=(color,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness:.55,metalness});
export function makeNightFerry(){
 const group=new THREE.Group();group.name='Night Ferry • entrance to Kingdom Night';
 const oak=mat('#584135'),edge=mat('#b68a56',.23),gold=mat('#ebd38d',.48),midnight=mat('#314c75',.2),veil=new THREE.MeshStandardMaterial({color:'#769df4',emissive:'#4259be',emissiveIntensity:.65,side:THREE.DoubleSide,transparent:true,opacity:.8});
 const hullShape=new THREE.Shape();hullShape.moveTo(-3.0,0);hullShape.quadraticCurveTo(-3.25,-.9,-1.9,-1.22);hullShape.lineTo(1.9,-1.22);hullShape.quadraticCurveTo(3.25,-.9,3,0);hullShape.lineTo(2.2,.85);hullShape.lineTo(-2.2,.85);hullShape.closePath();
 const hull=new THREE.Mesh(new THREE.ExtrudeGeometry(hullShape,{depth:1.0,bevelEnabled:true,bevelSize:.2,bevelThickness:.2,bevelSegments:2,curveSegments:12}),oak);hull.rotation.x=-Math.PI/2;hull.position.set(0,.1,0);hull.castShadow=true;group.add(hull);
 const box=(w,h,d,x,y,z,m=oak)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=true;group.add(mesh);return mesh;};
 box(4.5,.21,1.7,0,.52,0,edge);box(3.5,.15,1.2,0,.68,0,oak);
 for(let i=-2;i<=2;i++){box(.15,.5,1.4,i*.83,.98,0,edge);for(const z of [-.7,.7])box(.13,.82,.13,i*.83,1.27,z,gold);}
 const mast=new THREE.Mesh(new THREE.CylinderGeometry(.10,.15,4.3,10),oak);mast.position.y=2.35;group.add(mast);
 const sail=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0,3.85),new THREE.Vector2(0,1.2),new THREE.Vector2(1.8,1.2)].map(v=>v))),midnight);sail.position.set(.1,0,.12);sail.rotation.y=-Math.PI/7;group.add(sail);
 const frame=new THREE.Mesh(new THREE.TorusGeometry(.92,.16,9,34,Math.PI*2),gold);frame.position.set(-1.05,1.78,0);frame.rotation.y=.15;group.add(frame);
 const portal=new THREE.Mesh(new THREE.CircleGeometry(.80,40),veil);portal.position.set(-1.05,1.78,.02);group.add(portal);
 const crown=new THREE.Mesh(new THREE.OctahedronGeometry(.32,1),new THREE.MeshStandardMaterial({color:'#a8baff',emissive:'#4a64e2',emissiveIntensity:1.6,metalness:.25,roughness:.25}));crown.position.set(-1.05,2.85,.05);group.add(crown);
 for(const x of [-2.0,2.0])for(const z of [-.55,.55]){const lantern=new THREE.Mesh(new THREE.SphereGeometry(.14,12,8),new THREE.MeshStandardMaterial({color:'#ffe4a7',emissive:'#ffb654',emissiveIntensity:1.4}));lantern.position.set(x,1.55,z);group.add(lantern);}
 group.userData.portal=portal;group.userData.crown=crown;group.userData.ferry=true;group.position.set(-24.6,.1,-5.5);return group;
}
export function makeNightSky(){const stars=new THREE.Group(),positions=[];let seed=337;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};for(let i=0;i<370;i++){const a=rnd()*Math.PI*2,r=45+rnd()*85;positions.push(Math.cos(a)*r,35+rnd()*50,Math.sin(a)*r);}const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));const points=new THREE.Points(geom,new THREE.PointsMaterial({color:'#c4d5ff',size:.42,sizeAttenuation:true,transparent:true,opacity:.9}));stars.add(points);const moon=new THREE.Mesh(new THREE.SphereGeometry(3.7,20,16),new THREE.MeshBasicMaterial({color:'#ecf2ff'}));moon.position.set(-55,62,-69);stars.add(moon);return stars;}
export function makeMoonlitDecor(){
 const group=new THREE.Group();group.name='Moonlit crystals and ruins';
 let seed=559;const rand=()=>{seed=(Math.imul(seed,1103515245)+12345)|0;return(seed>>>0)/4294967296;};
 const crystalGeo=new THREE.OctahedronGeometry(.65,0),crystalMat=new THREE.MeshStandardMaterial({color:'#94b5fc',emissive:'#5679d7',emissiveIntensity:.8,roughness:.26,metalness:.15});
 const crystals=new THREE.InstancedMesh(crystalGeo,crystalMat,55),tmp=new THREE.Object3D();
 for(let i=0;i<55;i++){const angle=(i/55)*Math.PI*2+(rand()-.5)*.22,radius=24+rand()*9;
  const x=Math.sin(angle)*radius,z=Math.cos(angle)*radius,h=.4+rand()*1.45;
  tmp.position.set(x,h/2-.04,z);tmp.scale.set(.35+rand()*.4,h,.35+rand()*.4);tmp.rotation.set(rand()*.2,rand()*6.28,rand()*.1);tmp.updateMatrix();crystals.setMatrixAt(i,tmp.matrix);
 }crystals.instanceMatrix.needsUpdate=true;group.add(crystals);
 const mushroomStem=new THREE.CylinderGeometry(.09,.15,.5,7),mushroomCap=new THREE.SphereGeometry(.28,8,6,0,Math.PI*2,0,Math.PI*.52);
 const stems=new THREE.InstancedMesh(mushroomStem,new THREE.MeshStandardMaterial({color:'#e5ddce'}),30);const caps=new THREE.InstancedMesh(mushroomCap,new THREE.MeshStandardMaterial({color:'#7a91df',emissive:'#334e98',emissiveIntensity:.65}),30);
 for(let i=0;i<30;i++){const angle=rand()*6.28,radius=22+rand()*10,x=Math.sin(angle)*radius,z=Math.cos(angle)*radius,k=.6+rand();tmp.position.set(x,.22*k,z);tmp.scale.setScalar(k);tmp.rotation.set(0,rand()*6,0);tmp.updateMatrix();stems.setMatrixAt(i,tmp.matrix);tmp.position.y=.46*k;tmp.updateMatrix();caps.setMatrixAt(i,tmp.matrix);}stems.instanceMatrix.needsUpdate=true;caps.instanceMatrix.needsUpdate=true;group.add(stems,caps);return group;
}
