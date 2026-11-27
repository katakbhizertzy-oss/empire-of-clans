/**
 * Empire of Clans V12 — deterministic unit animation lifecycle.
 * Durations use battle simulation seconds, never Date.now() or frame count.
 * Units are retained in the battle state for casualty statistics, even when
 * their corpse's visual has finished and the renderer removes its mesh.
 */
export const DEATH_DURATION = 1.65;
export const HIT_DURATION = 0.3;
export const SPAWN_DURATION = 0.42;
const clamp01 = n => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
export const easeOutCubic = n => 1 - Math.pow(1 - clamp01(n), 3);
export const smoothStep = n => { const t = clamp01(n); return t*t*(3-2*t); };
export const DEATH_STYLES = Object.freeze({
  aerial: ['wyvern','drake','phoenix','valkyrie'],
  heavy: ['colossus','siegeGolem','guardian','tharos'],
  ethereal: ['sorcerer','frostMage','healer','veyron'],
  nimble: ['rogue','assassin','sylvara']
});
export function deathStyle(type, movement) {
  if (movement === 'air' || DEATH_STYLES.aerial.includes(type)) return 'aerial';
  for(const [style, ids] of Object.entries(DEATH_STYLES)) if(ids.includes(type)) return style;
  return 'ground';
}
/** Applies defensive damage exactly once. Used for projectiles and traps. */
export function damageUnit(unit, amount, time) {
  if (!unit || unit.hp <= 0 || !Number.isFinite(amount) || amount <= 0) return {hit:false,died:false};
  const oldHp = unit.hp;
  unit.hp = Math.max(0, oldHp - amount);
  unit.hitAt = time;
  unit.hitStrength = Math.min(1, amount / Math.max(1, unit.maxHp) * 3.2 + .15);
  if (unit.hp > 0) return {hit:true,died:false};
  unit.deathAt = time;
  unit.deathStyle = deathStyle(unit.type, unit.movement);
  unit.moving = false;
  unit.target = null;
  unit.path = [];
  unit.swing = 0;
  unit.boost = 0;
  return {hit:true,died:true};
}
/** Pure projection of saved state into animation state. No state mutation. */
export function unitMotion(unit, time) {
  if (unit.hp <= 0) {
    // Old V11 saves do not have deathAt. Hide them instead of resurrecting corpses.
    const elapsed = Number.isFinite(unit.deathAt) ? Math.max(0,time-unit.deathAt) : DEATH_DURATION;
    const t = clamp01(elapsed / DEATH_DURATION);
    const style = unit.deathStyle || deathStyle(unit.type, unit.movement);
    const collapse = easeOutCubic(elapsed / (style === 'heavy' ? .87 : style === 'aerial' ? 1.06 : .8));
    const fade = 1 - smoothStep((elapsed - .85) / .78);
    const shrink = 1 - .43 * smoothStep((elapsed - 1.03) / .62);
    return {kind:'death',elapsed,progress:t,style,collapse,opacity:clamp01(fade),scale:shrink,visible:elapsed<DEATH_DURATION};
  }
  const sinceHit = Number.isFinite(unit.hitAt) ? time-unit.hitAt : Infinity;
  const sinceSpawn = Number.isFinite(unit.spawnAt) ? time-unit.spawnAt : Infinity;
  const hit = clamp01(1 - Math.max(0,sinceHit)/HIT_DURATION) * (unit.hitStrength ?? 1);
  const spawn = Number.isFinite(unit.spawnAt) ? easeOutCubic(Math.max(0,sinceSpawn)/SPAWN_DURATION) : 1;
  return {kind:(unit.swing||0)>0?'attack':hit>0?'hit':unit.moving?'walk':'idle',hit,spawn,
    opacity:1,scale:1,visible:true,collapse:0,progress:0};
}
export function unitVisible(unit, time) { return unitMotion(unit,time).visible; }
