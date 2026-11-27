import {newGame,validateState,catchUp} from './engine.js';
import {gameplay,evolveQueues} from '../combat/GameCombat.js';
const DB='empire-of-clans-v2';
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains('saves'))db.createObjectStore('saves');};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
async function transaction(mode,fn){const db=await openDB();try{return await new Promise((res,rej)=>{const t=db.transaction('saves',mode);let out;const q=fn(t.objectStore('saves'));q.onsuccess=()=>out=q.result;q.onerror=()=>rej(q.error);t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error);});}finally{db.close();}}
export async function loadGame(mode){try{const result=await transaction('readonly',s=>s.get(mode));if(!result)return newGame(mode);validateState(result);gameplay(result);catchUp(result);evolveQueues(result);return result;}catch(e){console.warn('Save unavailable or invalid; using fresh slot',e);return newGame(mode);}}
export async function saveGame(state){validateState(state);state.clock.lastReal=Date.now();await transaction('readwrite',s=>s.put(structuredClone(state),state.mode));}
export function exportSave(state){validateState(state);return new Blob([JSON.stringify(state,null,2)],{type:'application/json'});}
export function parseSave(text,mode){const s=JSON.parse(text);validateState(s);if(s.mode!==mode)throw Error(`Save is for ${s.mode}, current slot is ${mode}`);catchUp(s);return s;}
