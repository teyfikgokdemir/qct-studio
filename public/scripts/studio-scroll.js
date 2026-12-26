(() => {
 'use strict';
 const rack=document.querySelector('.service-rack');if(!rack)return;const sticky=rack.querySelector('.rack-sticky'), cards=[...rack.querySelectorAll('.rack-card')], tabs=[...rack.querySelectorAll('[data-rack-target]')];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'), mobile=matchMedia('(max-width:760px)');
 const entries=[...document.querySelectorAll('.actual-hero,.benchmark-card,.qct-estimator-elite__panel,.elite-prob-card,.elite-service-card,.qct-insights-elite article')];
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{document.body.classList.toggle(e.target.id==='stage'?'is-journey-visible':'is-rack-visible',e.isIntersecting)}),{threshold:0.35});
 const stage=document.getElementById('stage');if(stage)observer.observe(stage);observer.observe(sticky);
 const clamp=n=>Math.max(0,Math.min(1,n));
 let scheduled=false,selected=-1;
 function frame(){
  scheduled=false;
  const h=innerHeight;
  for(const el of entries){const r=el.getBoundingClientRect();const enter=clamp((h-r.top)/(Math.min(r.height,h)*.8));el.style.setProperty('--entry',reduce.matches?'1':enter.toFixed(4))}
  if(reduce.matches){cards.forEach(c=>{c.style.transform='';c.style.opacity='';c.style.pointerEvents='';c.removeAttribute('tabindex')});return}
  const r=rack.getBoundingClientRect();
  const progress=clamp((parseFloat(getComputedStyle(sticky).top)-r.top)/Math.max(1,r.height-sticky.offsetHeight));
  const position=progress*(cards.length-1);const current=Math.round(position);
  rack.style.setProperty('--rack-progress',progress.toFixed(4));
  cards.forEach((card,i)=>{
    const delta=i-position,abs=Math.abs(delta),near=abs<=.50,offset=mobile.matches?Math.min(104,innerWidth*.28):Math.min(265,innerWidth*.25);
    card.style.transform=`translate3d(${delta*offset}px,${Math.min(abs,3)*-13}px,${-abs*(mobile.matches?130:240)}px) rotateY(${Math.max(-60,Math.min(60,delta*-36))}deg) rotateZ(${Math.max(-9,Math.min(9,delta*5))}deg) scale(${Math.max(.64,1-abs*.08)})`;
    card.style.opacity=String(Math.max(0,1-abs*.21));card.style.zIndex=String(20-Math.round(abs*4));card.style.pointerEvents=near?'auto':'none';card.tabIndex=near?0:-1;card.classList.toggle('is-active',i===current);
  });
  if(current!==selected){selected=current;tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===current)))}
 }
 function request(){if(!scheduled){scheduled=true;requestAnimationFrame(frame)}}
 addEventListener('scroll',request,{passive:true});addEventListener('resize',request,{passive:true});reduce.addEventListener('change',request);
 tabs.forEach((b,i)=>b.addEventListener('click',()=>{const top=rack.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(sticky).top);window.scrollTo({top:top+(rack.offsetHeight-sticky.offsetHeight)*i/Math.max(1,cards.length-1),behavior:reduce.matches?'auto':'smooth'})}));
 request();
})();
