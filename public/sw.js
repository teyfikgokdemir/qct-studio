// Network-only PWA. No CacheStorage, queued form data, push, sync or analytics.
const messages = {
 en:['No internet connection','Reconnect to browse current information. Requests cannot be sent from this screen.','Return to home'],
 sq:['Nuk ka lidhje me internetin','Rilidhuni për të parë informacionin aktual. Kërkesat nuk mund të dërgohen nga ky ekran.','Kthehu në faqen kryesore'],
 mk:['Нема интернет-врска','Поврзете се повторно за тековни информации. Од овој екран не може да испраќате барања.','Назад кон почетната страница'],
 sr:['Nema internet veze','Ponovo se povežite da biste videli aktuelne informacije. Zahtevi se ne mogu poslati sa ovog ekrana.','Povratak na početnu'],
 ro:['Nu există conexiune la internet','Reconectați-vă pentru informații actualizate. Solicitările nu pot fi trimise din acest ecran.','Înapoi la pagina principală'],
 bg:['Няма интернет връзка','Свържете се отново за актуална информация. От този екран не могат да се изпращат заявки.','Към началната страница']
};
const publicRoutes = /^(?:about|ai-automation|careers|contact|cookie-policy|dynamic-seo|e-commerce|meta-ads-landing-pages|pricing|privacy-policy|seo-performance|services|terms-conditions|website-design|whatsapp-commerce|regional-growth-diagnostic|work(?:\/(?:artman|ctseg|headwear|misima|phiaderm))?|insights(?:\/[a-z0-9-]+)?|markets\/[a-z0-9-]+)?$/;
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
function offline(lang){
 const [title,copy,label]=messages[lang];const home=lang==='en'?'/':'/'+lang+'/';
 return new Response('<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>'+title+' | QCT Studio</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#07080b;color:#fff;font:16px system-ui}main{max-width:32rem;padding:2rem}strong{color:#00f5a0;letter-spacing:.1em}h1{font-size:clamp(1.8rem,6vw,2.7rem)}p{line-height:1.6}a{display:inline-block;padding:.8rem 1.2rem;background:#00f5a0;color:#07080b;border-radius:6px;text-decoration:none}</style></head><body><main><strong>QCT STUDIO</strong><h1>'+title+'</h1><p>'+copy+'</p><a href="'+home+'">'+label+'</a></main></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"}});
}
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||r.mode!=='navigate')return;
 const u=new URL(r.url);if(u.origin!==self.location.origin||u.search)return;
 const p=u.pathname.replace(/^\//,'').replace(/\/$/,'').split('/');
 const lang=Object.hasOwn(messages,p[0])?p.shift():'en';
 if(!publicRoutes.test(p.join('/')))return;
 e.respondWith(fetch(r).catch(()=>offline(lang)));
});
