(()=>{

const canvas=document.getElementById('qmark'), scene=document.getElementById('scene'), stage=document.getElementById('stage'), journey=document.getElementById('journey');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const chapters=JSON.parse(journey.dataset.chapters);
let current=0, progress=0, smooth=0, active=true, px=0,py=0,last=0,lastQProgress=-1;
function sync(){
  const rect=journey.getBoundingClientRect();
  progress=Math.max(0,Math.min(1,-rect.top/Math.max(1,journey.offsetHeight-stage.offsetHeight)));
  const chapter=progress<.31?0:progress<.68?1:2;
  document.getElementById('stage-progress').style.transform='scaleX('+progress+')';
  if(!reduced.matches&&chapter!==current){current=chapter;const c=chapters[chapter];stage.dataset.chapter=chapter;document.getElementById('chapter-line').textContent=c.line;document.getElementById('chapter-name').textContent=c.word;document.getElementById('chapter-count').textContent=(chapter+1)+' / 3';document.getElementById('stage-title').innerHTML=c.title;document.getElementById('stage-desc').textContent=c.desc;document.querySelectorAll('[data-chapter-target]').forEach((b,i)=>{if(i===chapter)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')})}
}
addEventListener('scroll',sync,{passive:true});addEventListener('resize',sync);sync();
document.querySelectorAll('[data-chapter-target]').forEach(b=>b.addEventListener('click',()=>{const p=[0,.5,.88][Number(b.dataset.chapterTarget)];window.scrollTo({top:journey.getBoundingClientRect().top+scrollY+p*(journey.offsetHeight-stage.offsetHeight),behavior:reduced.matches?'auto':'smooth'})}));
scene.addEventListener('pointermove',e=>{const b=scene.getBoundingClientRect();px=(e.clientX-b.left)/b.width-.5;py=(e.clientY-b.top)/b.height-.5});
scene.addEventListener('pointerleave',()=>{px=0;py=0});
new IntersectionObserver(([e])=>{active=e.isIntersecting}).observe(stage);
function renderer(){
const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,powerPreference:'low-power'});
if(!gl)throw Error('WebGL unavailable');
const vs=`attribute vec3 aP;attribute vec3 aN;uniform vec3 uRotate,uOffset;uniform float uScale,uAspect;varying vec3 vN,vP;
vec3 r(vec3 p){float cx=cos(uRotate.x),sx=sin(uRotate.x),cy=cos(uRotate.y),sy=sin(uRotate.y),cz=cos(uRotate.z),sz=sin(uRotate.z);p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx);p=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy);return vec3(p.x*cz-p.y*sz,p.x*sz+p.y*cz,p.z);}
void main(){vec3 p=r(aP*uScale)+uOffset;vP=p;vN=r(aN);float depth=6.2-p.z;gl_Position=vec4(p.x*2.9/uAspect,p.y*2.9,depth*.25-2.0,depth);}`;
const fs=`precision mediump float;varying vec3 vN,vP;uniform vec3 uTint;uniform float uAlpha;
void main(){vec3 n=normalize(vN),v=normalize(vec3(0.,0.,6.2)-vP),r=reflect(-v,n);float fres=pow(1.-max(dot(n,v),0.),3.);float l=max(dot(n,normalize(vec3(-.4,.65,.9))),0.);float s=pow(max(dot(r,normalize(vec3(-.65,.6,.7))),0.),30.);float strip=pow(max(0.,cos(r.y*11.+r.x*2.5)),15.);float side=pow(max(0.,cos(r.x*9.-r.y*3.)),23.);float band=smoothstep(-.1,.4,r.y)*.22;
vec3 dark=uTint*.13+vec3(.025,.035,.045);vec3 c=dark+uTint*(l*.37+band)+vec3(.91,1.,.98)*(s*.78+strip*.46+side*.35)+uTint*fres*.6;c+=vec3(.8,.95,1.)*pow(fres,3.)*.4;gl_FragColor=vec4(c,uAlpha);}`;
function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
const pr=gl.createProgram();gl.attachShader(pr,shader(gl.VERTEX_SHADER,vs));gl.attachShader(pr,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
const ap=gl.getAttribLocation(pr,'aP'),an=gl.getAttribLocation(pr,'aN');const U={};for(const name of ['uRotate','uOffset','uScale','uAspect','uTint','uAlpha'])U[name]=gl.getUniformLocation(pr,name);
function mesh(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return {b,n:data.length/6}}
const tor=[];function vertex(u,v){const R=1.12,B=.28,c=Math.cos(v),s=Math.sin(v),x=Math.cos(u),y=Math.sin(u);return [(R+B*c)*x,(R+B*c)*y,B*s,c*x,c*y,s]}
const TAU=Math.PI*2;for(let i=0;i<80;i++)for(let j=0;j<24;j++){const u=i*TAU/80,v=j*TAU/24,du=TAU/80,dv=TAU/24;const a=vertex(u,v),b=vertex(u+du,v),c=vertex(u+du,v+dv),d=vertex(u,v+dv);tor.push(...a,...b,...c,...a,...c,...d)}
const ring=mesh(tor);
// Rounded 3D stem, aligned along the diagonal of the letter Q.
const stem=[];const A=[.45,-.44,0],B=[1.38,-1.37,0],radius=.19;
function sv(u,lat,cap){const k=Math.cos(lat),l=Math.sin(lat),norm=[(Math.cos(u)*k+l*cap)/Math.sqrt(2),(Math.cos(u)*k-l*cap)/Math.sqrt(2),Math.sin(u)*k];const c=cap>0?B:A;return [c[0]+norm[0]*radius,c[1]+norm[1]*radius,c[2]+norm[2]*radius,...norm]}
for(let u=0;u<32;u++){const a=u*TAU/32,b=(u+1)*TAU/32;let p=sv(a,0,-1),q=sv(b,0,-1),r=sv(b,0,1),s=sv(a,0,1);stem.push(...p,...q,...r,...p,...r,...s);for(let cap of [-1,1])for(let j=0;j<8;j++){let v=j*Math.PI/16,w=(j+1)*Math.PI/16;let p=sv(a,v,cap),q=sv(b,v,cap),r=sv(b,w,cap),s=sv(a,w,cap);stem.push(...p,...q,...r,...p,...r,...s)}}
const tail=mesh(stem);
let width=0,height=0;
function resize(){const b=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.6);width=Math.max(1,Math.round(b.width*d));height=Math.max(1,Math.round(b.height*d));canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);last=0}
new ResizeObserver(resize).observe(canvas);resize();gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
function draw(m,rot,offset,scale,tint,alpha=1){if(scale<.02||alpha<.02)return;gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(an);gl.vertexAttribPointer(an,3,gl.FLOAT,false,24,12);gl.uniform3fv(U.uRotate,rot);gl.uniform3fv(U.uOffset,offset);gl.uniform1f(U.uScale,scale);gl.uniform1f(U.uAspect,width/height);gl.uniform3fv(U.uTint,tint);gl.uniform1f(U.uAlpha,alpha);gl.drawArrays(gl.TRIANGLES,0,m.n)}
const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
function render(t){if(width<1||height<1)return;gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const idle=reduced.matches?0:t*.00055;const p=smooth;const morph=ease((p-.12)/.34),final=ease((p-.55)/.37);const mobile=matchMedia('(max-width:760px)').matches;const overall=mobile?1.25:1.34;const roll=idle*.3+p*4.8;const spin=idle*1.5+p*8.3;const tint=[mix(mix(.30,.60,morph),.95,final),mix(mix(.84,.46,morph),.52,final),mix(mix(.73,.95,morph),.30,final)];const base=[.26+Math.sin(spin*.8)*.47+py*.4,spin+px*.7,-.2+roll*.25];const mainScale=overall*mix(mix(1,.78,morph),.70,final);draw(ring,base,[0,mix(0,.25,final),0],mainScale,tint);
if(morph<.95)draw(tail,base,[0,0,0],mainScale*(1-morph),tint);
for(let i=0;i<2;i++){const sign=i?1:-1,theta=spin+sign*1.6;const sc=overall*morph*mix(.67,.51,final);const shift=sign*morph*(mobile?.50:.79);const x=mix(shift,Math.cos(theta)*.88,final),y=mix(sign*.43*morph,Math.sin(theta)*.62,final),z=mix(sign*.47,Math.sin(theta+Math.PI/2)*.65,final);draw(ring,[base[0]+sign*1.06+final*.5,spin*.74+sign*1.24,roll*.44+sign*.60],[x,y,z],sc,[mix(tint[0],.8,.27),mix(tint[1],.93,.2),mix(tint[2],.99,.18)])}
}
function frame(t){if(active&&!document.hidden&&t-last>32){smooth=reduced.matches?progress:mix(smooth,progress,.22);if(!reduced.matches||Math.abs(smooth-progress)>.0001||last===0||progress!==lastQProgress){render(t);lastQProgress=progress}last=t}requestAnimationFrame(frame)}
requestAnimationFrame(frame);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();scene.classList.add('no-canvas')});canvas.addEventListener('webglcontextrestored',()=>{scene.classList.remove('no-canvas');last=0});}
function canvasFallback(){
 let el=canvas,ctx=el.getContext('2d',{alpha:true});if(!ctx){el=document.createElement('canvas');el.className='canvas';el.id='qmark';el.setAttribute('aria-label','Animated three-dimensional Q');canvas.replaceWith(el);ctx=el.getContext('2d',{alpha:true})}if(!ctx)throw Error('Canvas unavailable');
 const TAU=2*Math.PI,faces=[],stem=[],N=80,M=28;
 function v(u,z){const a=1.12+.29*Math.cos(z);return[a*Math.cos(u),a*Math.sin(u),.29*Math.sin(z)]}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){let u=i*TAU/N,z=j*TAU/M,du=TAU/N,dz=TAU/M;faces.push({p:[v(u,z),v(u+du,z),v(u+du,z+dz),v(u,z+dz)],n:[Math.cos(u+du/2)*Math.cos(z+dz/2),Math.sin(u+du/2)*Math.cos(z+dz/2),Math.sin(z+dz/2)]})}
 const A=[.47,-.47,0],B=[1.39,-1.39,0],r=.19;function sv(u,l,c){let q=Math.cos(l),z=Math.sin(l),nx=(Math.cos(u)*q+z*c)/Math.SQRT2,ny=(Math.cos(u)*q-z*c)/Math.SQRT2,nz=Math.sin(u)*q,p=c>0?B:A;return {p:[p[0]+r*nx,p[1]+r*ny,r*nz],n:[nx,ny,nz]}}
 function face(a,b,c,d){return {p:[a.p,b.p,c.p,d.p],n:a.n.map((x,i)=>(x+b.n[i]+c.n[i]+d.n[i])/4)}}
 for(let i=0;i<32;i++){let u=i*TAU/32,w=(i+1)*TAU/32;stem.push(face(sv(u,0,-1),sv(w,0,-1),sv(w,0,1),sv(u,0,1)));for(let cap of [-1,1])for(let j=0;j<7;j++){let l=j*Math.PI/14,k=(j+1)*Math.PI/14;stem.push(face(sv(u,l,cap),sv(w,l,cap),sv(w,k,cap),sv(u,k,cap)))}}
 let width=0,height=0;
 function size(){let b=el.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.5);width=b.width;height=b.height;el.width=Math.round(width*d);el.height=Math.round(height*d);ctx.setTransform(d,0,0,d,0,0);last=0}
 new ResizeObserver(size).observe(el);size();
 const mix=(a,b,t)=>a+(b-a)*t,cl=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=cl(x);return x*x*(3-2*x)};
 function render(t){
 ctx.clearRect(0,0,width,height);if(width<1||height<1)return;let p=smooth,idle=reduced.matches?0:t*.00068,morph=ease((p-.12)/.34),fin=ease((p-.55)/.37),mobile=matchMedia('(max-width:760px)').matches,base=Math.min(width*.29,height*.29),cx=width*.5,cy=height*.49,spin=idle*1.35+p*8,roll=idle*.25+p*2.3;
 // Smooth shading, bright reflected strips, and soft chromatic highlights.
 let tint=[mix(mix(45,130,morph),230,fin),mix(mix(179,112,morph),140,fin),mix(mix(156,238,morph),76,fin)],rot0=[.25+Math.sin(spin*.65)*.52+py*.45,spin+px*.7,-.18+roll*.22],sc=mix(mix(1,.79,morph),.69,fin);
 let g=ctx.createRadialGradient(cx,cy,base*.1,cx,cy,base*1.8);g.addColorStop(0,'rgba('+tint.map(Math.round).join(',')+',.18)');g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
 const polys=[];
 function collect(mesh,rot,off,scale,color){if(scale<.03)return;let ca=Math.cos(rot[0]),sa=Math.sin(rot[0]),cb=Math.cos(rot[1]),sb=Math.sin(rot[1]),cc=Math.cos(rot[2]),ss=Math.sin(rot[2]);function turn(q){let x=q[0],y=q[1]*ca-q[2]*sa,z=q[1]*sa+q[2]*ca;let xx=x*cb+z*sb,zz=-x*sb+z*cb;return [xx*cc-y*ss,xx*ss+y*cc,zz]}
 for(let f of mesh){const n=turn(f.n);if(n[2]<-.18)continue;const ps=f.p.map(q=>{let v=turn(q);return v.map((x,i)=>x*scale+off[i])});let z=ps.reduce((a,v)=>a+v[2],0)/4;polys.push({ps,n,z,color})}}
 collect(faces,rot0,[0,0,0],sc,tint);if(morph<.95)collect(stem,rot0,[0,0,0],sc*(1-morph),tint);
 for(let i=0;i<2;i++){let sign=i?1:-1,theta=spin+sign*1.6,shift=sign*morph*(mobile?.43:.63),x=mix(shift,Math.cos(theta)*.70,fin),y=mix(sign*.48*morph,Math.sin(theta)*.57,fin),z=mix(sign*.45,Math.sin(theta+Math.PI/2)*.63,fin);collect(faces,[rot0[0]+sign*1.06+fin*.5,spin*.74+sign*1.24,roll*.44+sign*.60],[x,y,z],morph*mix(.71,.59,fin),tint.map((x,i)=>mix(x,[210,238,255][i],.25)))}
 function project(p){let k=5.5/(5.5-p[2]);return[cx+p[0]*base*k,cy-p[1]*base*k]}
 polys.sort((a,b)=>a.z-b.z);
 for(let f of polys){let [x,y,z]=f.n,rx=2*x*z,ry=2*y*z,light=Math.max(0,-x*.35+y*.6+z*.72),fres=Math.pow(1-Math.abs(z),1.35),strip=Math.pow(Math.max(0,Math.cos(ry*4+rx*1.2)),7),side=Math.pow(Math.max(0,Math.cos(rx*3-ry*1.2)),12),spec=Math.pow(Math.max(0,-rx*.4+ry*.5+(2*z*z-1)*.77),17),white=strip*.26+side*.19+spec*.34+fres*.28;const rgb=f.color.map((c,i)=>Math.round(Math.min(255,10+c*(.17+light*.52+fres*.5)+white*[238,252,255][i])));ctx.fillStyle='rgb('+rgb.join(',')+')';ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.8;ctx.beginPath();f.ps.map(project).forEach((q,i)=>i?ctx.lineTo(...q):ctx.moveTo(...q));ctx.closePath();ctx.fill();ctx.stroke()}
 }
 function frame(t){if(active&&!document.hidden&&t-last>50){smooth=reduced.matches?progress:mix(smooth,progress,.25);if(!reduced.matches||last===0||progress!==lastQProgress){render(t);lastQProgress=progress}last=t}requestAnimationFrame(frame)}requestAnimationFrame(frame)
}
if(!reduced.matches){try{renderer()}catch(e){try{canvasFallback()}catch(err){scene.classList.add('no-canvas')}}}else{scene.classList.add('no-canvas')}

})();
