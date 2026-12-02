import {hasOfficialBillingEvidence} from './billing-eligibility.js';
export function preventiveRows(samples,labs,billing,today=new Date().toISOString().slice(0,10),{canReadLaboratory=true}={}){
 const official=new Set(canReadLaboratory?labs.filter(x=>x.officialEntryAt).map(x=>x.sampleId):billing.filter(hasOfficialBillingEvidence).map(x=>x.sampleId));
 const billed=new Set(billing.map(x=>x.sampleId));
 return samples.flatMap(s=>{
 const w=s.workflow||{};let kind,action;
 if(w.decisionStatus==='DETENIDA'&&billed.has(s.id)){kind='Inconsistencia';action='Muestra detenida con facturación existente';}
 else if(official.has(s.id)){if(billed.has(s.id))return [];kind='Inconsistencia';action='Revisar integración';}
 else if(billed.has(s.id)){kind='Inconsistencia';action='Verificar ingreso oficial';}
 else if(w.decisionStatus==='DETENIDA'){kind='Detenida';action='Consulta independiente';}
 else if(w.workflowStage==='WAITING'){kind='En espera';action='Decisión operativa';}
 else if(w.workflowStage==='ANALYSIS_REGISTRATION'){kind='Pendiente de análisis';action='Monitoreo';}
 else if(w.workflowStage==='SAMPLE_REGISTRY'&&w.recordStatus==='INGRESADA'&&w.decisionStatus==='CONTINUAR'){kind='Pendiente de ingreso';action='Laboratorio';}
 else {kind='Por verificar';action='Revisar Monitoreo';}
 const history=(w.history||[]).filter(h=>['ANALYSIS_REGISTERED_CONTINUE','WAITING_CONTINUE','EXCEL_HISTORICAL_IMPORT'].includes(h.action));
 const since=kind==='Pendiente de ingreso'?(history.at(-1)?.at||w.waitingDecision?.decidedAt||w.analysisValues?.registeredAt||''):'';
 const days=since?Math.max(0,Math.floor((Date.parse(today)-Date.parse(String(since).slice(0,10)))/86400000)):null;
 return [{...s,kind,action,days:Number.isFinite(days)?days:null}];
 }).sort((a,b)=>(b.kind==='Inconsistencia')-(a.kind==='Inconsistencia')||(b.days??-1)-(a.days??-1)||String(a.samplingDate||'').localeCompare(String(b.samplingDate||'')));
}
