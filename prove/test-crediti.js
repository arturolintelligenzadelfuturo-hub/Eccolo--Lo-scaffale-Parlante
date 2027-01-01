// Crediti 1.24: «Arturo Project Studio» ovunque, niente testo che esce dallo schermo
const {chromium}=require('playwright');const fs=require('fs');
const U='http://localhost:8766/index.html',OUT=(process.env.OUT||'/tmp/eccolo-prove')+'/cred124';fs.mkdirSync(OUT,{recursive:true});
let ok=0,ko=0;const R=(c,m)=>{if(c)ok++;else{ko++;console.log('FAIL',m)}};
(async()=>{const b=await chromium.launch();
 for(const [w,h] of (process.env.SZ?JSON.parse(process.env.SZ):[[320,640],[360,780],[412,915],[915,412],[1280,800]]))for(const lg of ['it','en'])for(const z of [1,1.3]){
  const c=await b.newContext({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700});const pg=await c.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  const tag=`${lg}-${w}x${h}-z${z}`;
  await pg.goto(U);await pg.waitForTimeout(300);
  // intro: testo nell'avvio
  const intro=await pg.evaluate(()=>{const e=document.querySelector('#intro .in2');return e?e.textContent:null});
  if(lg==='it')R(intro===null||intro==='di Arturo Project Studio','intro it '+intro);
  await pg.evaluate(lg=>{const S=JSON.parse(localStorage.getItem('scaffale-v3')||'{}');Object.assign(S,{shop:'Tabaccheria Demo',lang:lg,helpSeen:1,pin:'2580'});localStorage.setItem('scaffale-v3',JSON.stringify(S))},lg);
  await pg.goto(U);
  if(lg==='en'){await pg.waitForTimeout(150);const ie=await pg.evaluate(()=>{const e=document.querySelector('#intro .in2');return e?e.textContent:null});R(ie===null||ie==='by Arturo Project Studio','intro en '+ie)}
  await pg.waitForTimeout(2300);
  if(z>1)await pg.evaluate(z=>{document.documentElement.style.zoom=z},z);
  const fb=await pg.evaluate(()=>{const e=document.getElementById('credB');return e?{t:e.textContent,sp:e.scrollWidth>e.clientWidth+2}:null});
  R(fb&&/Arturo Project Studio$/.test(fb.t),tag+' footer '+JSON.stringify(fb));R(fb&&!fb.sp,tag+' footer spill');
  await pg.click('#credB');await pg.waitForTimeout(500);
  const r=await pg.evaluate(()=>{const m=document.querySelector('main.about');if(!m)return null;const h=m.querySelector('h1'),p=m.querySelector('p.sub');const W=document.documentElement.clientWidth;
   const out=[...m.querySelectorAll('*')].filter(e=>{const q=e.getBoundingClientRect();return q.width&&(q.right>W+1||q.left<-1)}).map(e=>e.tagName+'.'+e.className);
   return{h:h.textContent,p:p.textContent,hs:h.scrollWidth>h.clientWidth+2,out,hscroll:document.documentElement.scrollWidth>W+1,txt:m.innerText}});
  R(r&&r.h==='Arturo Project Studio',tag+' h1 '+(r&&r.h));
  R(r&&/(App realizzata da|App made by|Made by|Realizzat).*Arturo Project Studio · Eccolo!/i.test(r.p)||(r&&r.p.includes('Arturo Project Studio · Eccolo!')),tag+' sub '+(r&&r.p));
  R(r&&!/Arturo Project(?! Studio)/.test(r.txt),tag+' nome senza Studio');
  R(r&&!r.hs,tag+' h1 esce');R(r&&!r.out.length,tag+' fuori '+(r&&r.out));R(r&&!r.hscroll,tag+' scroll orizzontale');
  R(!errs.length,tag+' errori '+errs);
  await pg.screenshot({path:`${OUT}/${tag}.png`});
  await c.close()}
 await b.close();console.log('OK',ok,'FAIL',ko)})();
