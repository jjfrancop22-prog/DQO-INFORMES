// Billing users cannot necessarily read the laboratory domain. Use the existing
// billing projection's creation provenance, not absence of a local lab cache.
export function hasOfficialBillingEvidence(row){
 return !!(row?.sampleId && row?.labEntryId && Array.isArray(row.history) && row.history.some(h=>h.action==='BILLING_CREATED_FROM_LAB'));
}
export function billingEligible(row,sample,lab,{canReadLaboratory=false}={}){
 if(!row||!sample||row.sampleId!==sample.id)return false;
 if(sample.workflow?.decisionStatus==='DETENIDA')return false;
 if(canReadLaboratory)return !!(lab?.officialEntryAt && lab.id===row.labEntryId && lab.sampleId===row.sampleId);
 return hasOfficialBillingEvidence(row);
}
