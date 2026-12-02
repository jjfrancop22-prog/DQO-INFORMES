import {canReadCloudDomain} from '../security/cloud-domain-access.js';
import {outboxRepository} from '../data/outbox-repository.js';
import {inboxRepository} from '../data/inbox-repository.js';
import {syncStateRepository} from '../data/sync-state-repository.js';
import {firebaseCloudAdapterSingleton as adapter} from '../sync/firebase-cloud-adapter.js';
import {eventBus} from '../core/event-bus.js';
const $=id=>document.getElementById(id);
const esc=x=>String(x??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=x=>x&&Number.isFinite(new Date(x).getTime())?new Date(x).toLocaleString('es-EC'):'Sin confirmación registrada';
let lastAck=null,busy=false,again=false,timer=null;
const domains=['SAMPLES','LABORATORY','REPORTS','BILLING','RECEIVABLES','CLIENTS','CATALOGS'];
const labels={SAMPLES:'Monitoreo',LABORATORY:'Laboratorio',REPORTS:'Informes',BILLING:'Facturación',RECEIVABLES:'Cuentas por cobrar',CLIENTS:'Clientes',CATALOGS:'Catálogos'};
function schedule(){clearTimeout(timer);timer=setTimeout(()=>{if(!document.hidden)refresh()},550)}
async function refresh(){if(busy){again=true;return}busy=true;const body=$('pepSyncMonitorBody'),button=$('pepSyncMonitorRefresh');if(button)button.disabled=true;
 try{
  // Diagnóstico exclusivamente local: no fuerza consultas Firestore ni reconexiones.
  const [health,outbox,inbox,states]=await Promise.all([adapter.health(),outboxRepository.all(),inboxRepository.all(),syncStateRepository.all()]);
  const pending=outbox.filter(x=>canReadCloudDomain(x.domain)).filter(x=>['PENDING','ERROR'].includes(String(x.status||'').toUpperCase()));
  const errors=pending.filter(x=>String(x.status).toUpperCase()==='ERROR');
  const incoming=inbox.filter(x=>!x.processed&&canReadCloudDomain(x.domain));
  const stateMap=new Map(states.map(x=>[String(x.domain||'').toUpperCase(),x]));
  const domainsPending=[...new Set([...pending,...incoming].map(x=>x.domain||'SIN DOMINIO'))];
  const connected=!!health.connected;const online=navigator.onLine;
  const acknowledged=[lastAck,...states.map(x=>x.lastAckAt)].filter(Boolean).sort().at(-1)||null;
  const hasErrors=errors.length>0;
  const detail=pending.filter(x=>canReadCloudDomain(x.domain)).slice(0,50).map(x=>`<div class="pep-sync-item"><b>${esc(labels[x.domain]||x.domain)} · ${esc(x.payload?.code||x.entityId)}</b><small>${esc(x.status)} · ${Math.max(0,Math.floor((Date.now()-Date.parse(x.createdAt))/1000))} s · ${Number(x.attempts||0)} intentos</small>${x.lastError?`<small>${esc(x.lastError)}</small>`:""}</div>`).join('');
  const hasPending=pending.length+incoming.length>0;
  // Un adaptador conectado no garantiza que los listeners estén al día: evitar afirmaciones no verificadas.
  const state=hasErrors?'ERROR DE ENVÍO':hasPending?(online?'CAMBIOS PENDIENTES':'PENDIENTE DE CONEXIÓN'):connected&&online?'CONECTADO · SIN PENDIENTES LOCALES':online?'CONEXIÓN NO VERIFICADA':'RED NO DISPONIBLE';
  const firebase=connected?'Adaptador Firebase conectado (no confirma recepción remota)':online?'Estado no verificado (el adaptador no reporta conexión)':'Navegador sin red; estado remoto no verificable';
  const rows=domains.filter(canReadCloudDomain).map(d=>{const s=stateMap.get(d)||{};const n=pending.filter(x=>String(x.domain||'').toUpperCase()===d).length+incoming.filter(x=>String(x.domain||'').toUpperCase()===d).length;return `<div class="pep-sync-monitor-row"><b>${esc(labels[d])}:</b> ${n?`${n} pendiente(s) · `:''}${esc(fmt(s.lastAckAt||s.lastSuccessAt||s.lastPullAt))}</div>`}).join('');
  const waiting=pending.length-errors.length;
  const old=pending.filter(x=>Date.now()-Date.parse(x.createdAt)>60000).length;
  const headline=!online?'Sin conexión':hasErrors?'Envíos requieren revisión':hasPending?'Procesando cambios':'Sin pendientes locales';
  if(body&&!$('pepSyncMonitor')?.hidden)body.innerHTML=`<div class="elisa-sync-summary"><strong>${esc(headline)}</strong><small>${esc(firebase)}</small></div><div class="elisa-sync-grid"><div><b>${waiting}</b><small>Por enviar</small></div><div><b>${incoming.length}</b><small>Por aplicar</small></div><div><b>${errors.length}</b><small>Con error</small></div></div><div class="pep-sync-monitor-row"><b>Último ACK registrado</b>${esc(fmt(acknowledged))}</div>${old?`<p class="pep-sync-error">${old} operaciones llevan más de un minuto en cola. Revise el detalle antes de reintentar.</p>`:''}<details ${hasPending?'open':''}><summary>Detalle por módulo</summary>${rows}${detail?`<strong>Primeros 50 envíos de ${pending.length}</strong>${detail}`:''}</details><small>Los contadores son operaciones locales, no muestras únicas. Un ACK confirma un envío, no la recepción en otro equipo. No borre la caché para resolver pendientes.</small>`;
  const quick=$('pepSyncQuickStatus');
  if(quick){quick.textContent=!online?'○ Sin red':hasErrors?`! Revisar ${errors.length}`:old?`! En cola ${pending.length+incoming.length}`:hasPending?'⟳ Enviando cambios':'✓ Sin pendientes';quick.className=`pep-sync-quick ${!online||hasErrors||old?'warn':hasPending?'syncing':'ok'}`;quick.title=state}

 }catch(e){if(body&&!$('pepSyncMonitor')?.hidden)body.textContent=`No se pudo consultar el diagnóstico local: ${e.message||e}`}
 finally{busy=false;if(button)button.disabled=false;if(again){again=false;schedule()}}
}
$('pepSyncQuickStatus')?.addEventListener('click',()=>{const panel=$('pepSyncMonitor');panel.hidden=!panel.hidden;$('pepSyncQuickStatus').setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)refresh()});
$('pepSyncMonitorClose')?.addEventListener('click',()=>{$('pepSyncMonitor').hidden=true;$('pepSyncQuickStatus').setAttribute('aria-expanded','false')});
$('pepSyncMonitorRefresh')?.addEventListener('click',refresh);
$('pepSyncMonitorRetry')?.addEventListener('click',async()=>{const btn=$('pepSyncMonitorRetry');if(btn.disabled)return;btn.disabled=true;const original=btn.textContent;btn.textContent='Reintentando…';try{const manager=window.pepSyncResilienceManager;if(!manager)throw new Error('Motor no disponible');const result=await manager.recover('MANUAL_ELISA');await refresh();const el=$('pepSyncMonitorBody');el?.insertAdjacentHTML('beforeend',`<p role="status">${result.busy?'Ya existe un ciclo activo.':result.recovered?'Ciclo de recuperación completado.':'Quedan operaciones por confirmar o conexión no disponible.'}</p>`)}catch(e){$('pepSyncMonitorBody')?.insertAdjacentHTML('beforeend',`<p>${esc(e.message)}</p>`)}finally{btn.disabled=false;btn.textContent=original}});
for(const event of ['outbox:changed','sync:ack','sync:sent','sync:error','sync:remote-applied'])eventBus.on(event,e=>{if(event==='sync:ack')lastAck=new Date().toISOString();schedule()});
window.addEventListener('online',schedule);window.addEventListener('offline',schedule);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
setInterval(()=>{if(!document.hidden)schedule()},30000);

window.addEventListener("load",schedule);
