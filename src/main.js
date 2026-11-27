import {World} from './world/World.js';
import {UI} from './ui/UI.js';
import {GameplayUI} from './ui/GameplayUI.js';
import {SynthAudio} from './audio/SynthAudio.js';
import {tickBattle,evolveQueues,gameplay} from './combat/GameCombat.js';
import {newGame,dispatch,advance,catchUp} from './core/engine.js';
import {loadGame,saveGame,exportSave,parseSave} from './core/storage.js';
import {DeveloperManager} from './developer/DeveloperManager.js';
import {ImmersiveMode} from './ui/ImmersiveMode.js';

async function boot(){
 const root=document.getElementById('app');root.innerHTML='<div id="viewport"></div><div id="interface"></div>';
 const immersive=new ImmersiveMode(root);
 let state=gameplay(await loadGame('normal'));let ui,world,gp,audio=new SynthAudio(),saveChain=Promise.resolve(),lastSave=Date.now();
 const persist=()=>{const snapshot=structuredClone(state);saveChain=saveChain.catch(()=>{}).then(()=>saveGame(snapshot));return saveChain.then(()=>true).catch(e=>{ui?.msg(`Save failed: ${e.message}`,true);return false;});};
 const commit=(next)=>{state=gameplay(next);audio.setMode(state.battle?.active?'battle':state.battle?.results?'victory':'village');world.sync(state);ui.setState(state);gp?.setState(state);persist();};
 const execute=(action,params={})=>{const result=dispatch(state,action,params);if(result.ok)commit(result.state);ui.msg(result.message,!result.ok);};
 const handlers={
 volume:(kind,value)=>audio.setVolume(kind,value),
 fullscreen:()=>immersive.toggle(),
 sound:()=>audio.unlock(),
 command:execute,
 select(id){world.select(id);ui.setSelected(id);},
 startPlacement(type,id=null){world.select(null);world.setPlacement(type,id);ui.setPlacement(world.placement);ui.msg('Move your finger over the ground, then tap PLACE');},
 confirmPlacement(){const p=world.placement;if(!p)return;if(!p.valid){ui.msg('Invalid footprint',true);return;}const action=state.kingdomNight?.location==='night'?(p.id?'NIGHT_MOVE':'NIGHT_BUILD'):(p.id?'MOVE':'BUILD');const result=dispatch(state,action,{id:p.id,type:p.type,x:p.x,z:p.z,rotation:p.rotation||0});if(!result.ok){ui.msg(result.message,true);return;}world.cancelPlacement();ui.setPlacement(null);commit(result.state);ui.msg(result.message);},
 rotatePlacement(){if(!world.placement)return;world.placement.rotation=((world.placement.rotation||0)+Math.PI/2)%(Math.PI*2);world.preview.rotation.y=world.placement.rotation;ui.renderPlacement();},
 cancelPlacement(){world.cancelPlacement();ui.setPlacement(null);ui.msg('Placement cancelled');},
 focus(){world.focus();},
 async save(){if(await persist())ui.msg('Village saved locally');},
 reset(){world.cancelPlacement();ui.placement=null;ui.selected=null;world.select(null);commit(newGame(state.mode));ui.msg('Current save reset');},
 export(){const blob=exportSave(state),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`empire-of-clans-${state.mode}-TH${state.th}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),2500);ui.msg('Save exported');},
 async import(file){try{const text=await file.text();if(!window.confirm(`Replace your current ${state.mode} save with this file?`))return;const next=parseSave(text,state.mode);commit(next);ui.msg('Save imported successfully');}catch(e){ui.msg(`Import rejected: ${e.message}`,true);}},
 async switchMode(mode){if(mode!=='normal'&&mode!=='sandbox')return;if(mode===state.mode)return;try{if(!(await persist()))return;state=await loadGame(mode);world.cancelPlacement();world.select(null);ui.selected=null;ui.placement=null;ui.panel=null;world.sync(state);ui.setState(state);gp.setState(state);ui.msg(`${mode.toUpperCase()} SAVE LOADED`);}catch(e){ui.msg(`Switch failed: ${e.message}`,true);}}
 };
 world=new World(document.getElementById('viewport'),id=>handlers.select(id),p=>ui?.setPlacement(p));world.onFerryTap=()=>handlers.command('NIGHT_ENTER');world.onBattleTap=(x,z)=>gp?.onMapTap(x,z);
 ui=new UI(document.getElementById('interface'),handlers);gp=new GameplayUI(document.getElementById('interface'),handlers);
 const developer=new DeveloperManager(()=>state,commit);
 handlers.command=(cmd,p)=>{audio.unlock();const result=cmd.startsWith('DEV_')?developer.execute(cmd,p):dispatch(state,cmd,p);if(!cmd.startsWith('DEV_')&&result.ok)commit(result.state);if(result.ok){audio.play(cmd==='TRAIN'?'train':cmd==='CAST'?'cast':cmd==='DEPLOY'?'deploy':['START_BATTLE','START_CLAN_BATTLE','START_EVENT_RAID','CLAN_START_WAR'].includes(cmd)?'attack':cmd==='LEAVE_BATTLE'?'victory':'click');}ui.msg(result.message,!result.ok);};
 world.sync(state);ui.setState(state);gp.setState(state);ui.msg('V13 Kingdom Night: tap the Night Ferry outside your main village!'); immersive.showWelcome();
 let last=performance.now(),renderFPS=0,accum=0,frames=0,hudRefresh=0;
 function frame(now){const elapsed=Math.min(150,Math.max(0,now-last));last=now;advance(state,elapsed*state.clock.speed);state.clock.lastReal=Date.now();if(state.battle?.active){const before=state.battle.active;tickBattle(state,elapsed/1000);if(before&&!state.battle.active){audio.setMode(state.battle.results?.won?'victory':'village');world.sync(state);gp.setState(state);audio.play(state.battle.results?.won?'victory':'defeat');persist();}}evolveQueues(state);
 const stats=world.render(now/1000);frames++;accum+=elapsed;hudRefresh+=elapsed;if(accum>=700){renderFPS=Math.round(frames*1000/accum);accum=0;frames=0;}
 if(hudRefresh>=950){hudRefresh=0;gp.update();if(state.battle?.active)world.sync(state);if(!ui.panel&&!world.placement){ui.setState(state);}else ui.updateLive({fps:renderFPS,frame:elapsed.toFixed(1),calls:stats.calls,triangles:stats.triangles});if(Date.now()-lastSave>8500){lastSave=Date.now();persist();}}
 ui.updateLive({fps:renderFPS,frame:elapsed.toFixed(1),calls:stats.calls,triangles:stats.triangles});requestAnimationFrame(frame);}
 requestAnimationFrame(frame);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)persist();else{catchUp(state);evolveQueues(state);world.sync(state);ui.setState(state);gp.setState(state);}});
 window.addEventListener('pagehide',()=>persist());
}
boot().catch(err=>{console.error(err);document.body.innerHTML=`<div style="background:#132d38;color:#ffdb9b;padding:25px;font:16px system-ui"><h2>Unable to start Empire of Clans</h2><p>${String(err.message).replace(/[<>]/g,'')}</p><p>Run npm install, then npm run dev -- --host 0.0.0.0.</p></div>`;});
