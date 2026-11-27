import {MAP_SIZE,MAX_TH,RESOURCES,TYPES,BUILD_ORDER,TH_THEMES,buildCost,buildSeconds,upgradeCost,capacityOf,rateOf,maxCount,levelCap} from './data.js';
import {gameplay,gameplayCommand,evolveQueues,UNIT_DATA,SPELLS} from '../combat/GameCombat.js';
import {ensureClans,clanCommand,tickClanWorld,validateClans} from '../clans/ClanWorld.js';
import {ensureEvents,eventCommand,eventAction} from '../events/EventWorld.js';
import {ensureNight,validateNight,nightCommand,tickNight} from '../night/KingdomNight.js';
export const MAX_BALANCE=1_000_000_000;
const CLAMP=(n,a,b)=>Math.min(b,Math.max(a,n));
const ID=()=>Math.random().toString(36).slice(2,10);
export function makeBuilding(type,x,z,level=1,ready=true){return {id:ID(),type,x,z,level,ready,rotation:0};}
export function newGame(mode='normal'){
 const t=Date.now();
 const s={version:2,mode,th:1,resources:{gold:2800,mana:2200,crystal:0,emerald:45},builders:2,buildings:[makeBuilding('hall',18,18),makeBuilding('goldMine',12,18),makeBuilding('manaExtractor',25,18),makeBuilding('goldVault',16,25),makeBuilding('manaReservoir',23,25),makeBuilding('rangerTower',24,12),makeBuilding('barracks',6,26)],tasks:[],clock:{now:t,lastReal:t,speed:1},flags:{infinite:false,instantBuild:false,freeUpgrades:false,unlimitedBuilders:false,grid:false,debug:false},stats:{earned:{gold:0,mana:0,crystal:0},builds:5},quality:'HIGH',log:[]};
 ensureNight(s);return gameplay(s);
}
export function validateState(s){
 gameplay(s);
 if(!s||s.version!==2||!['normal','sandbox'].includes(s.mode)||!Number.isInteger(s.th)||s.th<1||s.th>MAX_TH)throw Error('Invalid save format');
 validateClans(s);ensureEvents(s);validateNight(s);
 for(const r of RESOURCES)if(!Number.isFinite(s.resources[r])||s.resources[r]<0||s.resources[r]>MAX_BALANCE)throw Error('Corrupt resource');
 const seen=new Set();let halls=0;
 for(const b of s.buildings){if(!TYPES[b.type]||!Number.isInteger(b.level)||b.level<1||b.level>18||!Number.isInteger(b.x)||!Number.isInteger(b.z))throw Error('Invalid building');if(b.type==='hall')halls++;const d=TYPES[b.type];if(b.x<0||b.z<0||b.x+d.w>MAP_SIZE||b.z+d.h>MAP_SIZE)throw Error('Building out of bounds');for(let x=b.x;x<b.x+d.w;x++)for(let z=b.z;z<b.z+d.h;z++){const c=`${x}:${z}`;if(seen.has(c))throw Error('Overlapping buildings');seen.add(c);}}
 if(halls!==1)throw Error('A village must have exactly one Town Hall');
 if(!Number.isFinite(s.clock.now)||!Number.isFinite(s.clock.lastReal)||!Number.isFinite(s.clock.speed)||s.clock.speed<1||s.clock.speed>1000)throw Error('Invalid clock');
 for(const task of s.tasks){if(!s.buildings.some(b=>b.id===task.id)||!Number.isFinite(task.end)||!['build','upgrade'].includes(task.kind))throw Error('Invalid task');}
 return true;
}
export function occupancy(s,ignoreId=null){const cells=new Set();for(const b of s.buildings){if(b.id===ignoreId)continue;const d=TYPES[b.type];for(let x=b.x;x<b.x+d.w;x++)for(let z=b.z;z<b.z+d.h;z++)cells.add(x+':'+z);}return cells;}
export function canPlace(s,type,x,z,ignoreId=null){const d=TYPES[type];if(!d||!Number.isInteger(x)||!Number.isInteger(z)||x<0||z<0||x+d.w>MAP_SIZE||z+d.h>MAP_SIZE)return false;const occ=occupancy(s,ignoreId);for(let a=x;a<x+d.w;a++)for(let b=z;b<z+d.h;b++)if(occ.has(a+':'+b))return false;return true;}
export function busyBuilders(s){return s.tasks.length;}
export function canAfford(s,cost){return s.flags.infinite||Object.entries(cost).every(([k,v])=>s.resources[k]>=v);}
function charge(s,cost){if(s.flags.infinite)return;for(const [r,n]of Object.entries(cost))s.resources[r]-=n;}
function earn(s,r,n,ignoreCapacity=false){if(!RESOURCES.includes(r)||!Number.isFinite(n)||n<0)throw Error('Invalid resource amount');const cap=capacityOf(s)[r];s.resources[r]=CLAMP(s.resources[r]+n,0,ignoreCapacity?MAX_BALANCE:cap);}
export function advance(s,ms){if(!Number.isFinite(ms)||ms<0||ms>60*24*60*60*1000)throw Error('Invalid time interval');let target=s.clock.now+ms;while(s.clock.now<target){let soon=Math.min(target,...s.tasks.map(t=>t.end).filter(t=>t.end>=s.clock.now));if(soon<=s.clock.now)soon=s.clock.now;const secs=(soon-s.clock.now)/1000;const capacities=capacityOf(s);for(const b of s.buildings){for(const [r,rate]of Object.entries(rateOf(b))){const v=Math.max(s.resources[r],Math.min(capacities[r],s.resources[r]+rate*secs));const inc=Math.max(0,v-s.resources[r]);s.resources[r]=v;s.stats.earned[r]=(s.stats.earned[r]||0)+inc;}}s.clock.now=soon;const completed=s.tasks.filter(t=>t.end<=s.clock.now);for(const task of completed){const b=s.buildings.find(x=>x.id===task.id);if(b){b.ready=true;if(task.kind==='upgrade'){b.level=task.level;if(b.type==='hall')s.th=b.level;}}}s.tasks=s.tasks.filter(t=>t.end>s.clock.now);if(soon===target)break;}evolveQueues(s);tickClanWorld(s);tickNight(s);return s;}
export function catchUp(s,realNow=Date.now()){const elapsed=CLAMP(realNow-s.clock.lastReal,0,24*3600*1000);advance(s,Math.min(elapsed*s.clock.speed,60*24*3600*1000));s.clock.lastReal=realNow;return s;}
const ALL_DEV=new Set(['DEV_ADD','DEV_MAX_RES','DEV_INFINITE','DEV_TH','DEV_TH18','DEV_TH_PLUS','DEV_MAX_BUILDINGS','DEV_MAX_BASE','DEV_GENERATE','DEV_SKIP','DEV_FINISH','DEV_SPEED','DEV_INSTANT','DEV_FREE','DEV_BUILDERS','DEV_PRESET','DEV_GRID','DEV_DEBUG','DEV_RESET_CLOCK']);
function requireSandbox(s){if(s.mode!=='sandbox')throw Error('Enter SANDBOX to use developer commands');}
function changeTH(s,level){const target=CLAMP(level,1,MAX_TH);if(target<s.th){for(const b of s.buildings)if(b.type!=='hall' && (TYPES[b.type].unlock>target||b.level>levelCap(b.type,target)))throw Error('Downgrade blocked: existing buildings exceed the requested Town Hall level');}const hall=s.buildings.find(b=>b.type==='hall');s.tasks=s.tasks.filter(t=>t.id!==hall.id);hall.level=target;hall.ready=true;s.th=target;}
function buildPreset(s,level){const n=newGame('sandbox');s.th=level;s.resources={gold:2800,mana:2200,crystal:0,emerald:45};s.buildings=n.buildings;s.tasks=[];changeTH(s,level);if(level>=9)for(const k of RESOURCES) s.resources[k]=Math.min(capacityOf(s)[k],k==='emerald'?500:25000);}
function generateBase(s,preset='balanced'){
 const positions=[];const used=new Set();const occupied=(x,z,w,h)=>{if(x<0||z<0||x+w>MAP_SIZE||z+h>MAP_SIZE)return true;for(let a=x;a<x+w;a++)for(let b=z;b<z+h;b++)if(used.has(`${a}:${b}`))return true;return false;};
 const add=(type,x,z,level)=>{const d=TYPES[type];if(occupied(x,z,d.w,d.h))return false;const b=makeBuilding(type,x,z,level,true);positions.push(b);for(let a=x;a<x+d.w;a++)for(let c=z;c<z+d.h;c++)used.add(`${a}:${c}`);return true;};
 add('hall',18,18,18);
 const typeOrder=preset==='resource'?['goldVault','manaReservoir','crystalStorage','goldMine','manaExtractor','shadowDrill',...BUILD_ORDER.filter(t=>!['wall','goldVault','manaReservoir','crystalStorage','goldMine','manaExtractor','shadowDrill'].includes(t))]:[...BUILD_ORDER.filter(t=>t!=='wall')];
 const candidates=[];for(let z=2;z<38;z++)for(let x=2;x<38;x++)candidates.push([x,z,Math.abs(x-20)+Math.abs(z-20)]);
 if(preset==='spread')candidates.sort((a,b)=>b[2]-a[2]||a[1]-b[1]);else if(preset==='compact')candidates.sort((a,b)=>a[2]-b[2]||a[1]-b[1]);else candidates.sort((a,b)=>a[2]-b[2]||Math.abs(a[0]-20)-Math.abs(b[0]-20));
 for(const type of typeOrder){for(let i=0;i<maxCount(type,18);i++){let found=false;for(const [x,z]of candidates){if(add(type,x,z,levelCap(type,18))){found=true;break;}}if(!found)throw Error(`Insufficient map space for ${type}`);}}
 // A continuous rectangular defensive ring with a southern gate.
 for(let i=12;i<=27;i++)for(const [x,z]of [[i,11],[i,28],[11,i],[28,i]]){if(z===28&&(x===19||x===20))continue;add('wall',x,z,18);}
 for(const [x,z]of candidates){if(positions.filter(b=>b.type==='wall').length>=maxCount('wall',18))break;if(x%2===0&&z%2===0)add('wall',x,z,18);}
 s.buildings=positions;s.tasks=[];changeTH(s,18);return positions.length;
}
function finish(s){for(const task of s.tasks){const b=s.buildings.find(b=>b.id===task.id);if(!b)continue;b.ready=true;if(task.kind==='upgrade'){b.level=task.level;if(b.type==='hall')s.th=b.level;}}s.tasks=[];}
function implement(s,action,p={}){
 if(action.startsWith('NIGHT_')&&action!=='NIGHT_BATTLE')return nightCommand(s,action,p);
 if(action==='NIGHT_BATTLE')return gameplayCommand(s,'NIGHT_BATTLE',p);
 if(action.startsWith('CLAN_'))return clanCommand(s,action,p);
 if(action==='EVENT_CLAIM'||action==='EVENT_REDEEM'||action==='EVENT_DAILY_CLAIM')return eventCommand(s,action,p);
 if(ALL_DEV.has(action))requireSandbox(s);
 const b=s.buildings.find(v=>v.id===p.id);
 switch(action){
 case 'BUILD':{const type=p.type;if(!TYPES[type]||type==='hall')throw Error('Unknown building');if(s.th<TYPES[type].unlock)throw Error(`Requires Town Hall ${TYPES[type].unlock}`);if(s.buildings.filter(x=>x.type===type).length>=maxCount(type,s.th))throw Error('Building limit reached');if(!canPlace(s,type,p.x,p.z))throw Error('Invalid placement');const cost=buildCost(type);if(!canAfford(s,cost))throw Error('Insufficient resources');if(!s.flags.unlimitedBuilders&&busyBuilders(s)>=s.builders&&!s.flags.instantBuild)throw Error('All builders are busy');charge(s,cost);const n=makeBuilding(type,p.x,p.z,1,s.flags.instantBuild);n.rotation=(Number(p.rotation)||0)%(Math.PI*2);s.buildings.push(n);if(!n.ready)s.tasks.push({id:n.id,kind:'build',end:s.clock.now+buildSeconds(type)*1000,level:1});s.stats.builds++;return `${TYPES[type].name} ${n.ready?'built':'construction started'}`;}
 case 'MOVE':{if(!b)throw Error('Select a building');if(s.tasks.some(t=>t.id===b.id))throw Error('Wait until construction finishes');if(!canPlace(s,b.type,p.x,p.z,b.id))throw Error('Invalid destination');b.x=p.x;b.z=p.z;b.rotation=(Number(p.rotation)||0)%(Math.PI*2);return 'Building moved';}
 case 'UPGRADE':{if(!b||!b.ready)throw Error('Select a completed building');const max=levelCap(b.type,s.th);if(b.type!=='hall'&&b.level>=max||b.type==='hall'&&b.level>=MAX_TH)throw Error('Maximum level reached');const cost=upgradeCost(b.type,b.level);if(!s.flags.freeUpgrades&&!canAfford(s,cost))throw Error('Insufficient resources');if(!s.flags.unlimitedBuilders&&busyBuilders(s)>=s.builders&&!s.flags.instantBuild)throw Error('All builders are busy');if(!s.flags.freeUpgrades)charge(s,cost);if(s.flags.instantBuild){b.level++;if(b.type==='hall')s.th=b.level;}else{b.ready=false;s.tasks.push({id:b.id,kind:'upgrade',end:s.clock.now+buildSeconds(b.type,b.level+1)*1000,level:b.level+1});}return `${TYPES[b.type].name} upgrade ${s.flags.instantBuild?'complete':'started'}`;}
 case 'DEV_ADD':{const amount=Number(p.amount);if(!RESOURCES.includes(p.resource)||!Number.isSafeInteger(amount)||amount<0||amount>MAX_BALANCE)throw Error('Invalid amount');earn(s,p.resource,amount,true);return `Added ${amount.toLocaleString()} ${p.resource}`;}
 case 'DEV_MAX_RES':{const cap=capacityOf(s);for(const r of RESOURCES)s.resources[r]=cap[r];return 'All storages filled';}
 case 'DEV_INFINITE':s.flags.infinite=!!p.enabled;return `Infinite resources ${s.flags.infinite?'enabled':'disabled'}`;
 case 'DEV_TH18':changeTH(s,18);return 'Royal Town Hall upgraded to TH18';
 case 'DEV_TH_PLUS':changeTH(s,s.th+1);return `TH${s.th}`;
 case 'DEV_TH':{const n=Number(p.level);if(!Number.isInteger(n)||n<1||n>18)throw Error('TH level must be 1–18');changeTH(s,n);return `Town Hall set to TH${n}`;}
 case 'DEV_MAX_BUILDINGS':case 'DEV_MAX_BASE':for(const x of s.buildings){x.level=x.type==='hall'?s.th:levelCap(x.type,s.th);x.ready=true;}s.tasks=[];if(action==='DEV_MAX_BASE'){gameplay(s);for(const h of Object.values(s.heroes)){h.unlocked=true;h.level=Math.min(18,s.th);h.recoverUntil=0;}for(const id of Object.keys(UNIT_DATA))s.army.levels[id]=Math.min(18,s.th);for(const id of Object.keys(SPELLS))s.spells.levels[id]=Math.min(18,s.th);}return `Maxed ${s.buildings.length} placed buildings`; 
 case 'DEV_GENERATE':{const count=generateBase(s,p.preset||'balanced');return `Generated TH18 base with ${count} buildings`}
 case 'DEV_SKIP':{const duration=Number(p.ms);if(!Number.isSafeInteger(duration)||duration<0||duration>30*24*3600*1000)throw Error('Skip range is 0–30 days');advance(s,duration);return `Advanced simulation by ${Math.round(duration/60000)} minutes`;}
 case 'DEV_FINISH':finish(s);return 'All construction timers completed';
 case 'DEV_RESET_CLOCK':{const t=Date.now(),shift=t-s.clock.now;for(const task of s.tasks)task.end+=shift;s.clock.now=t;s.clock.lastReal=t;s.clock.speed=1;return 'Test clock reset, timer durations preserved';}
 case 'DEV_SPEED':{const v=Number(p.speed);if(![1,2,5,10,50,100,1000].includes(v))throw Error('Unsupported speed');s.clock.speed=v;return `Simulation speed ${v}×`;}
 case 'DEV_INSTANT':s.flags.instantBuild=!!p.enabled;return `Instant construction ${s.flags.instantBuild?'on':'off'}`;
 case 'DEV_FREE':s.flags.freeUpgrades=!!p.enabled;return `Free upgrades ${s.flags.freeUpgrades?'on':'off'}`;
 case 'DEV_BUILDERS':s.flags.unlimitedBuilders=!!p.enabled;return `Unlimited builders ${s.flags.unlimitedBuilders?'on':'off'}`;
 case 'DEV_PRESET':{const levels={new:1,mid:9,late:15,empty:1};if(p.name==='max'){generateBase(s,'balanced');for(const r of RESOURCES)s.resources[r]=capacityOf(s)[r];return 'MAX TH18 preset loaded';}if(!(p.name in levels))throw Error('Unknown preset');buildPreset(s,levels[p.name]);if(p.name==='empty'){s.buildings=s.buildings.filter(b=>b.type==='hall');s.flags.infinite=true;s.flags.instantBuild=true;}return `${p.name} preset loaded`;}
 case 'DEV_GRID':s.flags.grid=!!p.enabled;return `Grid ${s.flags.grid?'shown':'hidden'}`;
 case 'DEV_DEBUG':s.flags.debug=!!p.enabled;return `Debug overlay ${s.flags.debug?'on':'off'}`;
 case 'QUALITY':{if(!['LOW','MEDIUM','HIGH','ULTRA','EXTREME'].includes(p.quality))throw Error('Unknown graphics preset');s.quality=p.quality;return `Graphics ${s.quality}`;}
 default:return gameplayCommand(s,action,p);
 }
}
export function dispatch(original,action,params={}){
 try{const s=structuredClone(original);const message=implement(s,action,params);eventAction(s,action,params);validateState(s);s.log.unshift({at:s.clock.now,message});s.log=s.log.slice(0,35);return {ok:true,state:s,message};}catch(err){return {ok:false,state:original,message:err.message||String(err)};}
}
export function constructionProgress(s,id){const t=s.tasks.find(t=>t.id===id);if(!t)return null;const b=s.buildings.find(b=>b.id===id);const duration=buildSeconds(b.type,t.level)*1000;return {remaining:Math.max(0,t.end-s.clock.now),percent:Math.max(0,Math.min(100,100-(t.end-s.clock.now)/duration*100)),kind:t.kind};}
