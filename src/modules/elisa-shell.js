// Read-only navigation context; never changes permission or workflow state.
const nav=document.querySelector('body>nav');
function label(button){return [...(button?.childNodes||[])].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join('').trim().replace(/^[^\p{L}\p{N}]+/u,'');}
function update(){const m=nav?.querySelector('.module-tab.active'),v=nav?.querySelector('.subnav.active .tab.active');document.getElementById('elisaCurrentModule').textContent=label(m)||'Espacio de trabajo';document.getElementById('elisaCurrentView').textContent=label(v)||'';for(const b of nav?.querySelectorAll('.module-tab,.tab')||[]){if(b.classList.contains('active')&&(b.classList.contains('module-tab')||b.closest('.subnav.active')))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}}
if(nav){new MutationObserver(update).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});update();}
