export const MAP_SIZE=40;
export const MAX_TH=18;
export const RESOURCES=['gold','mana','crystal','emerald'];
export const TH_THEMES=['Wooden Fortress','Stone Settlement','Reinforced Castle','Iron Stronghold','Royal Fortress','Golden Citadel','Arcane Kingdom','Crystal Fortress','Shadow Castle','Infernal Citadel','Celestial Fortress','Thunder Kingdom','Frozen Citadel','Ancient Kingdom','Titan Fortress','Dragon Empire','Eternal Kingdom','Divine Royal Citadel'];
const define=(name,category,w,h,cost,rate,storage,unlock,maxCount,accent,description)=>({name,category,w,h,cost,rate,storage,unlock,maxCount,accent,description,maxLevel:18});
export const TYPES={
  hall:define('Royal Town Hall','royal',4,4,{gold:0,mana:0},{},{},1,1,'#f8d98b','The heart of your kingdom. Upgrade it to unlock new structures and architecture.'),
  goldMine:define('Gold Mine','economy',2,2,{gold:180,mana:40},{gold:1.2},{},1,6,'#f4c563','Mines gold automatically, even while you are offline.'),
  manaExtractor:define('Mana Extractor','economy',2,2,{gold:210,mana:70},{mana:1.0},{},1,6,'#a990ff','Harvests magical mana from the ground.'),
  goldVault:define('Gold Vault','storage',2,2,{gold:260,mana:90},{},{gold:2000},1,4,'#e6b855','Increases total gold storage capacity.'),
  manaReservoir:define('Mana Reservoir','storage',2,2,{gold:260,mana:90},{},{mana:2000},1,4,'#9f83ff','Increases total mana storage capacity.'),
  rangerTower:define('Ranger Tower','defense',2,2,{gold:380,mana:130},{},{},1,6,'#92cc7a','Scouting tower. Its automated combat targeting arrives with Phase 5.'),
  shadowDrill:define('Shadow Crystal Drill','economy',2,2,{gold:780,mana:600},{crystal:0.09},{},8,3,'#cf86ff','Extracts rare crystals once TH8 is unlocked.'),
  crystalStorage:define('Crystal Storage','storage',2,2,{gold:620,mana:460},{},{crystal:1000},8,3,'#da9cff','Safeguards a large supply of rare crystals.'),
  ironCannon:define('Iron Cannon','defense',2,2,{gold:520,mana:180},{},{},2,6,'#f59b6c','Heavy cannon. Automated projectile combat arrives with Phase 5.'),
  barracks:define('Warrior Barracks','military',3,3,{gold:580,mana:250},{},{},3,3,'#d38178','Army recruitment unlocks in the Troops & Combat phase.'),
  workshop:define('Builder Workshop','support',2,2,{gold:420,mana:220},{},{},4,2,'#dfb57a','Maintains the builders who construct and upgrade your kingdom.'),
  wall:define('Fortress Wall','defense',1,1,{gold:95,mana:0},{},{},2,100,'#a6acb2','Place walls to shape your defenses ahead of battle mode.')
};
export const BUILD_ORDER=['goldMine','manaExtractor','goldVault','manaReservoir','rangerTower','ironCannon','barracks','workshop','shadowDrill','crystalStorage','wall'];
export const CURRENCY={gold:'🪙',mana:'🔮',crystal:'💠',emerald:'💚'};
export const BUILD_SECONDS= {hall:18,goldMine:10,manaExtractor:10,goldVault:14,manaReservoir:14,rangerTower:20,shadowDrill:36,crystalStorage:28,ironCannon:26,barracks:29,workshop:22,wall:4};
export function maxCount(type, th){const d=TYPES[type];if(!d || th<d.unlock) return 0;if(type==='hall')return 1;if(type==='wall')return Math.min(100,10+th*5);return Math.min(d.maxCount,2+Math.floor((th-d.unlock)/3));}
export function levelCap(type,th){return type==='hall'?18:Math.min(18, Math.max(1, th*2));}
export function upgradeCost(type,level){ if(type==='hall'){return {gold:Math.round(800*Math.pow(1.32,level-1)),mana:Math.round(340*Math.pow(1.34,level-1))};} const d=TYPES[type];return Object.fromEntries(Object.entries(d.cost).filter(([,v])=>v>0).map(([r,v])=>[r,Math.round(v*Math.pow(1.27,level))]));}
export function buildCost(type){return {...TYPES[type].cost};}
export function buildSeconds(type,level=1){return Math.round(BUILD_SECONDS[type]*Math.pow(1.33,Math.max(0,level-1)));}
export function buildingHp(b){return Math.round((b.type==='hall'?900: b.type==='wall'?340:440)*Math.pow(1.35,b.level-1));}
export function rateOf(b){if(!b.ready)return {};return Object.fromEntries(Object.entries(TYPES[b.type].rate).map(([r,v])=>[r,v*(1+(b.level-1)*0.65)]));}
export function capacityOf(state){const cap={gold:4000+state.th*1000,mana:4000+state.th*1000,crystal:1000+state.th*170,emerald:1000000000};for(const b of state.buildings){if(!b.ready)continue;for(const [k,v] of Object.entries(TYPES[b.type].storage)){cap[k]+=Math.round(v*(1+(b.level-1)*0.8));}}return cap;}
TYPES.barracks.unlock=1;
export function numeric(v){return Intl.NumberFormat('en',{notation:Math.abs(v)>=10000?'compact':'standard',maximumFractionDigits:0}).format(Math.floor(v));}
// V5 content expansion: original defensive, arcane and economic architecture.
const EXTRAS=[
 ['trainingCamp','Training Camp','military',3,3,3,'#ceaf75'],
 ['arcaneBarracks','Arcane Barracks','military',3,3,6,'#ac96e2'],
 ['heroSanctuary','Hero Sanctuary','military',3,3,4,'#e4bc82'],
 ['siegeWorkshop','Siege Workshop','military',3,3,6,'#c1a37d'],
 ['spellLab','Spell Laboratory','military',3,3,3,'#b68fef'],
 ['stoneMortar','Stone Mortar','defense',2,2,3,'#d8a27e'],
 ['arcaneTower','Arcane Tower','defense',2,2,5,'#a68df4'],
 ['thunderCoil','Thunder Coil','defense',2,2,10,'#8ce5ed'],
 ['infernalBeacon','Infernal Beacon','defense',2,2,11,'#f49a58'],
 ['frostTower','Frost Tower','defense',2,2,12,'#8ce0fb'],
 ['skyBallista','Skybreaker Ballista','defense',2,2,7,'#b6d2bc'],
 ['explosiveTrap','Explosive Trap','defense',1,1,3,'#e1a44e'],
 ['springTrap','Spring Trap','defense',1,1,4,'#caa777'],
 ['airSpire','Air Defense Spire','defense',2,2,7,'#70c4e6'],
 ['clanFortress','Clan Fortress','support',3,3,5,'#e1c578'],
 ['researchAcademy','Research Academy','support',3,3,5,'#ddabd8'],
 ['healingShrine','Healing Shrine','support',2,2,6,'#96dfa7'],
 ['watchtower','Watchtower','defense',2,2,2,'#a9cd83']
];
for(const [id,name,category,w,h,unlock,accent] of EXTRAS){TYPES[id]=define(name,category,w,h,{gold:380+unlock*60,mana:200+unlock*42},{},{},unlock,category==='defense'?5:3,accent,`${name} with functional game progression and tactical role.`);BUILD_ORDER.push(id);BUILD_SECONDS[id]=20+unlock*6;}
