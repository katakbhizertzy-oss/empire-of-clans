import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const scene=new THREE.Scene();scene.background=new THREE.Color('#25423b');
scene.add(new THREE.HemisphereLight(0xedf9ed,0x243b31,2.2));
const light=new THREE.DirectionalLight(0xffebcd,3.0);light.position.set(-6,12,9);scene.add(light);
const rim=new THREE.DirectionalLight(0x9ee6fc,1.6);rim.position.set(6,5,-6);scene.add(rim);
const ground=new THREE.Mesh(new THREE.CylinderGeometry(1.85,1.95,.17,64),new THREE.MeshStandardMaterial({color:0x32493d,roughness:.6,metalness:.35}));ground.position.y=-.15;scene.add(ground);
const camera=new THREE.PerspectiveCamera(36,1,.1,100);camera.position.set(4.2,3.15,6.5);camera.lookAt(0,1.12,0);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'default'});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.6;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
const host=document.getElementById('viewer');host.append(renderer.domElement);const canvas=renderer.domElement;canvas.style.width=canvas.style.height='100%';canvas.style.touchAction='none';
const loader=new GLTFLoader();let angle=.20,zoom=1,dragX=null,pointers=new Map(),lastPinch=null,current=null,items=[],index=0,serial=0;
const [units,spells]=await Promise.all([fetch('./models/units/manifest.json').then(r=>r.json()),fetch('./models/spells/manifest.json').then(r=>r.json())]);
items=[...Object.entries(units).map(([id,r])=>({id,...r,category:'units'})),...Object.entries(spells).map(([id,r])=>({id,...r,name:id[0].toUpperCase()+id.slice(1)+' Spell',category:'spells'}))];
function choose(i){index=(i+items.length)%items.length;const d=items[index],ticket=++serial;
 document.getElementById('name').textContent=d.name;document.querySelectorAll('#catalog button').forEach((b,n)=>b.classList.toggle('active',n===index));
 document.getElementById('stats').textContent=`${d.category==='units'?d.triangles.toLocaleString()+' triangles':'Spell relic •'} • Drag to rotate`;
 loader.load(d.file,g=>{if(serial!==ticket)return;if(current)scene.remove(current);current=g.scene;scene.add(current);
  current.traverse(o=>{if(o.isMesh&&o.material){o.material.side=THREE.DoubleSide;o.material.needsUpdate=true;}});
  const b=new THREE.Box3().setFromObject(current),dims=b.getSize(new THREE.Vector3());const s=Math.min(1.2,3.6/Math.max(dims.x,dims.y,dims.z));current.scale.setScalar(s);
  const center=b.getCenter(new THREE.Vector3());current.position.y=-b.min.y*s;
  angle=.2;
 },undefined,err=>{document.getElementById('stats').textContent='GLB failed: '+err.message;});
}
const nav=document.getElementById('catalog');for(let i=0;i<items.length;i++){const d=items[i];const b=document.createElement('button');const icon=d.category==='units'?`./icons/troops/${d.id}.webp`:`./icons/spells/${d.id}.webp`;b.innerHTML=`<img src="${icon}" loading="lazy" alt=""><span>${d.name}</span>`;b.addEventListener('click',()=>choose(i));nav.append(b);}
document.getElementById('prev').onclick=()=>choose(index-1);document.getElementById('next').onclick=()=>choose(index+1);choose(0);
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});dragX=e.clientX;});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>1){const p=[...pointers.values()];const d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);if(lastPinch!==null)zoom=THREE.MathUtils.clamp(zoom*lastPinch/d,.65,1.95);lastPinch=d;return;}if(dragX!==null){angle+=(e.clientX-dragX)*.012;dragX=e.clientX;}});
const end=e=>{pointers.delete(e.pointerId);dragX=null;lastPinch=null;};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=THREE.MathUtils.clamp(zoom*(e.deltaY>0?1.09:.91),.65,1.95);},{passive:false});
function frame(){requestAnimationFrame(frame);const w=host.clientWidth||300,h=host.clientHeight||300;
 if(renderer.domElement.width!==Math.round(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.round(h*renderer.getPixelRatio())){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 if(current)current.rotation.y=angle;
 camera.position.set(4.2*zoom,3.15*zoom,6.5*zoom);camera.lookAt(0,1.12,0);renderer.render(scene,camera);
}frame();
