// Sandbox developer commands are intentionally centralized in the same state transition
// engine as ordinary construction and upgrades; never mutate HUD counters directly.
import {dispatch} from '../core/engine.js';
export class DeveloperManager{
 constructor(getState,commit){this.getState=getState;this.commit=commit;}
 execute(command,params={}){const result=dispatch(this.getState(),command,params);if(result.ok)this.commit(result.state);return result;}
}
