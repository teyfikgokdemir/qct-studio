(() => {
 'use strict';
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const panel=document.querySelector('[data-project-estimator]'), model=panel?.querySelector('[data-model]');
 const service=panel?.querySelector('[data-estimator-service]'), scope=panel?.querySelector('[data-estimator-scope]');
 const highlight=panel?.querySelector('.result-box--highlight');let pulseTimer;
 function update(animate=false){
  if(!model||!service||!scope)return;
  model.dataset.theme=service.value;model.dataset.scale=scope.value;
  model.querySelector('[data-model-service]').textContent=service.selectedOptions[0]?.textContent.trim()||'';
  model.querySelector('[data-model-scope]').textContent=scope.selectedOptions[0]?.textContent.trim()||'';
  if(animate&&!reduced.matches){
    model.classList.remove('pulse');highlight?.classList.remove('pulse');
    // Restart a single short transition; no continuous animation.
    requestAnimationFrame(()=>{model.classList.add('pulse');highlight?.classList.add('pulse')});
    clearTimeout(pulseTimer);pulseTimer=setTimeout(()=>{model.classList.remove('pulse');highlight?.classList.remove('pulse')},730);
  }
 }
 service?.addEventListener('change',()=>update(true));scope?.addEventListener('change',()=>update(true));update();
 const closing=document.querySelector('.closing-mark'), contact=closing?.parentElement;
 if(closing&&contact){
  let busy=false;
  const draw=()=>{busy=false;const r=contact.getBoundingClientRect();closing.style.setProperty('--finish',reduced.matches?'1':Math.max(0,Math.min(1,(innerHeight-r.top)/Math.max(1,Math.min(r.height,innerHeight)))).toFixed(4))};
  const schedule=()=>{if(!busy){busy=true;requestAnimationFrame(draw)}};
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});draw();
 }
})();
