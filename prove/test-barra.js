// Barra in alto su schermi stretti: niente sovrapposizioni, niente uscite dallo schermo
const {chromium}=require('playwright');const fs=require('fs');
const U='http://localhost:8766/index.html',OUT=(process.env.OUT||'/tmp/eccolo-prove')+'/bar123';fs.mkdirSync(OUT,{recursive:true});
let ok=0,ko=0;const R=(c,m)=>{if(c)ok++;else{ko++;console.log('FAIL',m)}};
(async()=>{const b=await chromium.launch();
 for(const [w,h] of (process.env.SZ?JSON.parse(process.env.SZ):[[320,640],[360,780],[393,873],[412,915],[480,900],[600,960],[800,1280],[1280,800]]))for(const lg of ['it','en'])for(const z of [1,1.3,1.6])for(const mode of ['pub','banco','shop']){
  if(w>=800&&z>1.3)continue;
  const c=await b.newContext({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700});await c.addInitScript(()=>{const P=()=>Promise.resolve({ok:true});window.Capacitor={Plugins:{Sync:{addListener:()=>Promise.resolve({remove(){}}),perms:P,check:P,avail:P,start:P,stopScan:P,stop:P,connect:P,accept:P,reject:P,disconnect:P,send:P}}}});const pg=await c.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(U);await pg.waitForTimeout(400);
  await pg.evaluate(([lg,mode])=>{const S=JSON.parse(localStorage.getItem('scaffale-v3')||'{}');Object.assign(S,{shop:'Tabaccheria Demo',lang:lg,dual:1,mode:mode==='banco'?'banco':'pub',helpSeen:1,pin:'2580',syn:{peer:5,kind:'t',key:'a'.repeat(64),ack:0,at:Date.now()},syE:1});localStorage.setItem('scaffale-v3',JSON.stringify(S))},[lg,mode]);
  await pg.goto(U);await pg.waitForTimeout(2300);
  if(z>1)await pg.evaluate(z=>{document.documentElement.style.zoom=z},z);
  if(mode==='shop'){await pg.click('#lockB');for(const k of '2580')await pg.click(`#pp [data-k="${k}"]`);await pg.waitForTimeout(400)}
  await pg.waitForTimeout(200);
  const r=await pg.evaluate(()=>{const t=document.querySelector('.top');if(!t)return{err:'no top'};const els=[t.querySelector('.nm .brand'),t.querySelector('.nm small'),...t.querySelectorAll('.tc>*')].filter(Boolean);
   const bx=els.map(e=>{const q=e.getBoundingClientRect();return{n:e.className||e.tagName,l:q.left,r:q.right,t:q.top,b:q.bottom}});
   const W=document.documentElement.clientWidth;const over=[];for(let i=0;i<bx.length;i++)for(let j=i+1;j<bx.length;j++){const a=bx[i],c=bx[j];if(a.l<c.r-1&&c.l<a.r-1&&a.t<c.b-1&&c.t<a.b-1)over.push(a.n+'×'+c.n)}
   const out=bx.filter(q=>q.r>W+1||q.l<-1).map(q=>q.n);
   // testo che esce dal proprio tasto
   const spill=[...t.querySelectorAll('.tc button')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.id||e.className);
   return{dot:!!t.querySelector('.syd'),mb:!!t.querySelector('#modeB')||document.querySelector('#pp')!=null,over,out,spill,h:t.getBoundingClientRect().height,sx:document.documentElement.scrollWidth>W+1}});
  const tag=`${w}x${h} ${lg} z${z} ${mode}`;
  R(!r.err,tag+' '+r.err);R(r.dot,tag+' manca spia');R(!r.over||!r.over.length,tag+' sovrapposti '+JSON.stringify(r.over));R(!r.out||!r.out.length,tag+' fuori schermo '+JSON.stringify(r.out));R(!r.spill||!r.spill.length,tag+' testo esce '+JSON.stringify(r.spill));R(!r.sx,tag+' scorrimento orizzontale');R(!errs.length,tag+' errori '+errs);
  if((w===412||w===360||w===320||w===1280)&&(z===1||z===1.3))await pg.screenshot({path:`${OUT}/${lg}-${mode}-${w}-z${z}.png`,clip:{x:0,y:0,width:w,height:Math.min(h,320)}});
  await c.close()}
 await b.close();console.log('OK',ok,'FAIL',ko)})();
