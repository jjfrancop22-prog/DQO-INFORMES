import {get,put,getAll,tx} from './database.js';
import {STORES} from './schema.js';
import {SYNC_STATUS} from '../sync/sync-constants.js';
const idFor=d=>`sync:${String(d).toUpperCase()}`;
export class SyncStateRepository{
  async get(domain){return await get(STORES.syncState,idFor(domain))||null}
  async ensure(domain){const old=await this.get(domain);if(old)return old;const now=new Date().toISOString();const row={id:idFor(domain),domain:String(domain).toUpperCase(),status:SYNC_STATUS.LOCAL_ONLY,cursor:null,lastPushAt:null,lastPullAt:null,lastSuccessAt:null,lastError:null,updatedAt:now};await put(STORES.syncState,row);return row}
  async patch(domain,patch){let next;const id=idFor(domain);await tx([STORES.syncState],'readwrite',t=>{const store=t.objectStore(STORES.syncState),r=store.get(id);r.onsuccess=()=>{const row=r.result||{id,domain:String(domain).toUpperCase(),status:SYNC_STATUS.LOCAL_ONLY,cursor:null};next={...row,...patch,id,domain:row.domain,updatedAt:new Date().toISOString()};const old=row.cursor,c=patch.cursor;if(old&&c&&(Number(c.timestampMillis)<Number(old.timestampMillis)||(Number(c.timestampMillis)===Number(old.timestampMillis)&&String(c.docId)<String(old.docId))))next.cursor=old;store.put(next)}});return next}
  all(){return getAll(STORES.syncState)}
}
export const syncStateRepository=new SyncStateRepository();
