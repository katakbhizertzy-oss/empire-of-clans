/** V10 offline festival engine. Completely original event settings and characters. */
import {capacityOf} from '../core/data.js';
export const SEASON_MS=28*86400_000;
export const DAY_MS=86400_000;
export const DAILY_CONTRACTS=Object.freeze([
 {id:'skirmish',name:'First Blood',icon:'⚔️',metric:'battlesWon',goal:1,reward:{tickets:16,gold:500}},
 {id:'demolition',name:'Siegebreaker',icon:'🏰',metric:'buildingsDestroyed',goal:12,reward:{tickets:20,mana:750}},
 {id:'recruit',name:'Royal Recruitment',icon:'🛡️',metric:'troopsTrained',goal:8,reward:{tickets:12,gold:550}},
 {id:'arcana',name:'Arcane Practice',icon:'🔮',metric:'spellsCast',goal:3,reward:{tickets:18,mana:850}},
 {id:'builder',name:'Village Architect',icon:'🔨',metric:'buildingsBuilt',goal:1,reward:{tickets:15,gold:600}},
 {id:'legend',name:'Heroic Deeds',icon:'👑',metric:'heroAbilities',goal:2,reward:{tickets:22,crystal:15}},
 {id:'assault',name:'Frontline Commander',icon:'🏹',metric:'troopsDeployed',goal:18,reward:{tickets:17,mana:700}},
 {id:'stars',name:'Three-Star Hunt',icon:'⭐',metric:'starsWon',goal:3,reward:{tickets:20,emerald:2}},
 {id:'forge',name:'Master of Upgrades',icon:'⚒️',metric:'buildingsUpgraded',goal:1,reward:{tickets:15,crystal:10}}
]);
export function dailyContracts(s){const e=ensureEvents(s),day=e.daily.day;return [0,1,2,3,4,5].map(i=>DAILY_CONTRACTS[(day*7+i*5)%DAILY_CONTRACTS.length]);}
export function dailyTimeRemaining(s){const e=ensureEvents(s);return DAY_MS-(s.clock.now%DAY_MS);}

export const EVENT_WORLDS=[
 ['pokewon','Pokewon Wildlands','Creature Bond Festival','🐾','#76b987','Elemental companions and fantasy creatures'],
 ['narudo','Narudo Wind Trials','Hidden Wind Tournament','🍃','#a2c99c','Shadow runners and ancient wind arts'],
 ['mechara','Mechara Uprising','Clockwork Invasion','⚙️','#e6b875','Brass automatons and mechanical fortresses'],
 ['starwake','Starwake Corsairs','Starlight Armada','🚀','#9bbcf2','Crystal skyships and cosmic explorers'],
 ['dragonveil','Dragonveil Academy','Dragonbound Games','🐉','#eda07f','Sky beasts and ember mastery'],
 ['neonlotus','Neon Lotus Arena','Arcade Dynasty','🌸','#e898d8','Luminous garden champions'],
 ['timeglass','Timeglass Rift','Chrono Carnival','⌛','#eed397','Forgotten relics and drifting timelines'],
 ['tidalcrest','Tidalcrest Odyssey','Sea Crown Expedition','🌊','#80cbd5','Pearl knights and ocean kingdoms'],
 ['runebake','Runebake Kingdom','Royal Feast Games','🥐','#eac088','Kitchen alchemists and feasting knights'],
 ['moonmask','Moonmask Masquerade','Midnight Festival','🎭','#b4a2e9','Phantom courts and moonlight mysteries'],
 ['wildroot','Wildroot Festival','Verdant Awakening','🌿','#9bd68b','Living forests and spirit guardians'],
 ['solstice','Solstice Kingdom','Festival of Twin Suns','☀️','#f3bb78','Radiant palaces and solar champions']
].map(([id,name,tag,icon,color,desc])=>({id,name,tag,icon,color,desc}));
const CHALLENGES=[
 ['battlesWon','Win a battle',1,'battle'],['starsWon','Earn battle stars',3,'battle'],
 ['buildingsDestroyed','Destroy enemy buildings',6,'battle'],['troopsDeployed','Deploy real troops',8,'deploy'],
 ['spellsCast','Cast combat spells',2,'magic'],['troopsTrained','Train troops',4,'training'],
 ['buildingsBuilt','Construct new buildings',1,'village'],['buildingsUpgraded','Upgrade your buildings',1,'village'],
 ['heroAbilities','Activate hero abilities',1,'hero'],['eventRaidsWon','Defeat the themed raid fortress',1,'raid']
];
const TITLES=[
 ['Companion Calling','Wild Crown','Beastbreaker','Forest Migration','Primal Magic','Creature Keepers','Sanctuary Builder','Crystal Evolution','Spirit Awakening','Grand Pokewon Hunt'],
 ['Wind Summoning','Honor Medals','Gate of Shadows','Silent Footsteps','Talismans of Power','Wind Clan Recruits','Hidden Dojo','Sacred Scroll Forge','Ultimate Technique','The Narudo Trials'],
 ['Brass Alarm','Copper Honors','Broken Gears','Mechanical March','Voltage Discharge','Assembly Line','Factory Foundation','Engine Upgrade','Overdrive Skill','Core Reactor'],
 ['Captain’s Signal','Starlight Medals','Starbreaker Siege','Cosmic Fleet','Nova Pulse','Recruit the Crew','Dockyard Duty','Warp Drive','Astral Powers','Nebula Fortress'],
 ['Ember Oath','Skybound Merit','Scales of Stone','Drake Parade','Fire Magic','Wyrm Riders','Hatchery Foundations','Dragon Forge','Legendary Flight','Dragon Summit'],
 ['Opening Night','Victory Lights','Arena Breaker','Lotus Procession','Neon Illusion','Luminous Recruits','Bright Foundations','Prismatic Upgrade','Stage Superstar','The Final Encore'],
 ['Clockwork Dawn','Warden’s Medals','Timeworn Ruins','March Through Eras','Hourglass Casting','Eternal Battalion','Time Masonry','Chrono Reinforcement','Watchman’s Power','Rift Keeper'],
 ['Pearl Discovery','Admiral’s Stars','Cracked Reefs','Tidebound Landing','Coral Magic','Ocean Recruitment','Harbor Builders','Upgrade the Fleet','Tidal Monarch','The Deep Citadel'],
 ['Banquet Opening','Dessert Medals','Crack the Crust','Chef Brigade','Enchanted Recipes','Kitchen Militia','Royal Ovens','Golden Utensils','Master Chef','The Grand Feast'],
 ['Midnight Invitation','Masked Honors','Shatter Illusions','Phantom March','Moonlit Charms','Masquerade Guard','Secret Ballroom','Veil Renovation','Midnight Waltz','Masked Monarch'],
 ['The Green Call','Ancient Stars','Fallen Branches','Forest Parade','Nature Blessing','Gather Wardens','Groves of Hope','Living Ramparts','Forest Guardian','Heartwood Siege'],
 ['Sunrise Festival','Glory of Two Suns','Golden Gate Siege','Solar Parade','Radiant Invocation','Sun Guard Training','Golden Builders','Solar Upgrade','Radiant Champion','Solstice Crown']
];
export const EVENTS=Object.freeze(EVENT_WORLDS.flatMap((w,i)=>CHALLENGES.map(([metric,description,base,kind],j)=>({
 id:`${w.id}-${j+1}`,world:w.id,worldIndex:i,slot:j,kind,name:TITLES[i][j],metric,description,
 tiers:[1,2,5].map((k,t)=>Math.ceil(base*k*(1+(i%3)*.22)*(1+t*.08))),
 rewards:[0,1,2].map(t=>({gold:160+i*65+t*120,mana:140+i*50+t*130,crystal:t===2?5+i:0,emerald:t===2?2:0,tickets:9+i*2+t*7}))
}))));
const lookup=new Map(EVENTS.map(x=>[x.id,x]));
export const getEvent=id=>lookup.get(id)||null;
export const getWorld=id=>EVENT_WORLDS.find(w=>w.id===id)||null;
export function ensureEvents(s){
 if(!s.events||typeof s.events!=='object')s.events={seasonStart:s.clock?.now||Date.now(),progress:{},claimed:{},tickets:0,redemptions:{},history:[],raidPlayed:{}};
 const e=s.events;e.seasonStart=Number.isFinite(e.seasonStart)?e.seasonStart:(s.clock?.now||Date.now());
 for(const field of ['progress','claimed','redemptions','raidPlayed'])if(!e[field]||typeof e[field]!=='object'||Array.isArray(e[field]))e[field]={};
 if(!Array.isArray(e.history))e.history=[];
 if(!Number.isSafeInteger(e.tickets)||e.tickets<0)e.tickets=0;
 const day=Math.floor(s.clock.now/DAY_MS);
 if(!e.daily||!Number.isInteger(e.daily.day)||e.daily.day!==day)e.daily={day,progress:{},claimed:{}};
 if(!e.daily.progress||typeof e.daily.progress!=='object')e.daily.progress={};
 if(!e.daily.claimed||typeof e.daily.claimed!=='object')e.daily.claimed={};
 if(s.clock.now-e.seasonStart>=SEASON_MS){const cycles=Math.floor((s.clock.now-e.seasonStart)/SEASON_MS);e.seasonStart+=cycles*SEASON_MS;e.progress={};e.claimed={};e.raidPlayed={};e.redemptions={};e.history.unshift({at:s.clock.now,title:'A new festival season begins'});}
 return e;
}
function increment(s,metric,count,world=null){
 const e=ensureEvents(s);if(!Number.isFinite(count)||count<=0)return;
 for(const q of EVENTS)if(q.metric===metric&&(metric!=='eventRaidsWon'||q.world===world))e.progress[q.id]=Math.min(1_000_000,Math.max(0,e.progress[q.id]||0)+count);
 for(const q of dailyContracts(s))if(q.metric===metric)e.daily.progress[q.id]=Math.min(1_000_000,Math.max(0,e.daily.progress[q.id]||0)+count);
}
export function eventAction(s,action,p={}){
 if(action.startsWith('DEV_'))return;
 if(action==='TRAIN')increment(s,'troopsTrained',Number(p.qty||1));
 if(action==='BUILD')increment(s,'buildingsBuilt',1);
 if(action==='UPGRADE')increment(s,'buildingsUpgraded',1);
}
export function eventBattleResult(s,b,result){
 if(result.forced)return;
 increment(s,'troopsDeployed',b.deployed);increment(s,'spellsCast',b.spellsUsed||0);increment(s,'heroAbilities',b.abilitiesUsed||0);
 increment(s,'buildingsDestroyed',b.buildings.filter(x=>x.hp===0&&x.type!=='wall').length);
 if(result.won){increment(s,'battlesWon',1);increment(s,'starsWon',result.stars);}
 if(result.won&&b.kind==='event'){increment(s,'eventRaidsWon',1,b.eventWorld);const e=ensureEvents(s);e.raidPlayed[b.eventWorld]=(e.raidPlayed[b.eventWorld]||0)+1;}
}
export const EVENT_MARKET=[
 {id:'gold',name:'Golden Treasury',icon:'🪙',cost:25,reward:{gold:2200}},
 {id:'mana',name:'Arcane Reserves',icon:'🔮',cost:25,reward:{mana:2200}},
 {id:'crystal',name:'Crystal Cache',icon:'💎',cost:55,reward:{crystal:140}},
 {id:'emerald',name:'Emerald Satchel',icon:'💚',cost:85,reward:{emerald:12}},
 {id:'chest',name:'Grand Festival Chest',icon:'🎁',cost:140,reward:{gold:3800,mana:3800,crystal:180,emerald:9}}
];
export function eventCommand(s,action,p={}){
 const e=ensureEvents(s);
 if(action==='EVENT_DAILY_CLAIM'){
  const q=dailyContracts(s).find(x=>x.id===p.id);if(!q)throw Error('Daily contract unavailable');
  if(e.daily.claimed[q.id])throw Error('Daily reward already claimed');
  if((e.daily.progress[q.id]||0)<q.goal)throw Error('Complete daily contract first');
  e.daily.claimed[q.id]=true;const cap=capacityOf(s);
  for(const [key,amount]of Object.entries(q.reward))if(key==='tickets')e.tickets=Math.min(1_000_000,e.tickets+amount);else s.resources[key]=Math.min(cap[key]??1_000_000_000,s.resources[key]+amount);
  e.history.unshift({at:s.clock.now,title:`Daily: ${q.name} collected`});e.history=e.history.slice(0,35);return `${q.name} daily reward collected`;
 }
 if(action==='EVENT_CLAIM'){
  const q=getEvent(p.id),tier=Number(p.tier);if(!q||!Number.isInteger(tier)||tier<0||tier>2)throw Error('Invalid event milestone');
  if((e.progress[q.id]||0)<q.tiers[tier])throw Error('Complete this objective first');
  const flag=1<<tier;if((e.claimed[q.id]||0)&flag)throw Error('Reward already claimed');
  e.claimed[q.id]=(e.claimed[q.id]||0)|flag;const cap=capacityOf(s);
  for(const [key,amount]of Object.entries(q.rewards[tier]))if(key==='tickets')e.tickets=Math.min(1_000_000,e.tickets+amount);else s.resources[key]=Math.min(cap[key]??1_000_000_000,s.resources[key]+amount);
  e.history.unshift({at:s.clock.now,title:`${q.name} — ${tier+1}★ collected`});e.history=e.history.slice(0,35);
  return `${q.name}: ${tier+1}★ collected`;
 }
 if(action==='EVENT_REDEEM'){
  const item=EVENT_MARKET.find(x=>x.id===p.id);if(!item)throw Error('Unknown reward');if(e.tickets<item.cost)throw Error('Not enough Festival Tickets');
  e.tickets-=item.cost;const cap=capacityOf(s);for(const [key,n]of Object.entries(item.reward))s.resources[key]=Math.min(cap[key]??1_000_000_000,s.resources[key]+n);
  e.redemptions[item.id]=(e.redemptions[item.id]||0)+1;e.history.unshift({at:s.clock.now,title:`Redeemed ${item.name}`});e.history=e.history.slice(0,35);return `${item.name} redeemed`;
 }
 throw Error('Unknown event command');
}
export function featuredWorlds(s){const e=ensureEvents(s),week=Math.floor((s.clock.now-e.seasonStart)/(7*86400_000));return [0,4,8].map(offset=>EVENT_WORLDS[(week+offset)%12]);}
export function eventStats(s){const e=ensureEvents(s);let completed=0,claimed=0;for(const q of EVENTS){if((e.progress[q.id]||0)>=q.tiers[2])completed++;for(let t=0;t<3;t++)if((e.claimed[q.id]||0)&(1<<t))claimed++;}return {completed,claimed,total:EVENTS.length,tickets:e.tickets,remaining:Math.max(0,e.seasonStart+SEASON_MS-s.clock.now)};}
