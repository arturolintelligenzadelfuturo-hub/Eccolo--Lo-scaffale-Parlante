// Test sincronizzazione ECCOLO 1.22: tablet (pubblico) + telefono (carico), con un finto Nearby che collega due browser separati.
const {chromium}=require('playwright');const fs=require('fs');
const U='http://localhost:8766/index.html',OUT=(process.env.OUT||'/tmp/eccolo-prove')+'/shots22';fs.mkdirSync(OUT,{recursive:true});
let pass=0,fail=0;const res=[];const ok=(c,m)=>{if(c){pass++;res.push('OK   '+m)}else{fail++;res.push('FAIL '+m)}};
const MOCK=`(()=>{window.__lis={};window.__emit=(ev,x)=>(window.__lis[ev]||[]).forEach(f=>f(x));
 const R=(op,a)=>window.__relay(op,a||{});
 window.Capacitor={Plugins:{Sync:{addListener:(ev,f)=>{(window.__lis[ev]=window.__lis[ev]||[]).push(f);return Promise.resolve({remove(){}})},
  perms:async()=>({ok:true}),check:async()=>({ok:true}),avail:async()=>({ok:true}),start:a=>R('start',a),stopScan:()=>R('stopScan'),stop:()=>R('stop'),connect:a=>R('connect',a),accept:a=>R('accept',a),reject:a=>R('reject',a),disconnect:a=>R('disconnect',a),send:a=>R('send',a)}}}})()`;
(async()=>{const b=await chromium.launch();const errs=[];
 const side={};const N={A:{},B:{}};let link={conn:false,acc:{},init:false,drop:false};const other=s=>s==='A'?'B':'A';const sent={A:0,B:0};
 const emit=(s,ev,x)=>setTimeout(()=>side[s].evaluate(([ev,x])=>window.__emit(ev,x),[ev,x]).catch(()=>{}),20);
 const relay=async(s,op,a)=>{const o=other(s);
  if(op==='start'){N[s].name=a.name;N[s].adv=true;if(N[o].adv&&!link.conn){emit(s,'found',{id:'ep'+o,name:N[o].name});emit(o,'found',{id:'ep'+s,name:N[s].name})}return}
  if(op==='stopScan'){N[s].adv=false;return}
  if(op==='stop'){N[s].adv=false;if(link.conn){link.conn=false;emit(o,'gone',{id:'ep'+s})}link.init=false;link.acc={};return}
  if(op==='connect'){if(link.init||link.conn)throw new Error('busy');link.init=true;link.n=(link.n||0)+1;link.acc={};emit(s,'init',{id:'ep'+o,name:N[o].name,token:'4821',raw:(link.rawDiff?s:'ab')+link.n});emit(o,'init',{id:'ep'+s,name:N[s].name,token:'4821',raw:(link.rawDiff?o:'ab')+link.n});return}
  if(op==='accept'){link.acc[s]=true;if(link.acc.A&&link.acc.B){link.conn=true;link.init=false;emit('A','result',{id:'epB',ok:true});emit('B','result',{id:'epA',ok:true})}return}
  if(op==='reject'){link.init=false;link.acc={};emit('A','result',{id:'epB',ok:false});emit('B','result',{id:'epA',ok:false});return}
  if(op==='disconnect'){if(link.conn){link.conn=false;emit(s,'gone',{id:'ep'+o});emit(o,'gone',{id:'ep'+s})}return}
  if(op==='send'){if(!link.conn||link.drop)throw new Error('not connected');if(Buffer.byteLength(a.data)>32768)throw new Error('big');sent[s]++;emit(o,'msg',{id:'ep'+s,data:a.data});return}};
 const mk=async(s,vp)=>{const c=await b.newContext({viewport:vp,hasTouch:vp.width<600,isMobile:vp.width<600});await c.exposeBinding('__relay',(src,op,a)=>relay(s,op,a));await c.addInitScript(MOCK);
  const pg=await c.newPage();pg.on('pageerror',e=>errs.push(s+': '+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(s+': '+m.text())});side[s]=pg;await pg.goto(U);await pg.waitForTimeout(2100);return pg};
 const st=pg=>pg.evaluate(()=>JSON.parse(localStorage.getItem('scaffale-v3')));
 const pin=async(pg,p)=>{await pg.click('#lockB');for(const k of p)await pg.click(`#pp [data-k="${k}"]`);await pg.waitForTimeout(300)};
 const tab=async(pg,k)=>{await pg.click(`#tabs [data-t="${k}"]`);await pg.waitForTimeout(250)};
 const txt=async(pg,sel='main')=>(await pg.textContent(sel).catch(()=>''))||'';
 const typ=async(pg,v)=>{await pg.fill('#inT',v);await pg.click('#goT');await pg.waitForTimeout(400)};
 const T=await mk('A',{width:1280,height:800}),P=await mk('B',{width:390,height:844});
 /* tablet: prima dell'abbinamento ha già 1 pacco; il telefono 1 diverso */
 for(const [pg,n,sl] of [[T,'Giulia Verdi','A2'],[P,'Paolo Neri','C3']]){await pin(pg,'1234');await tab(pg,'load');await pg.click(`#sh [data-s="${sl}"]`);await pg.waitForTimeout(200);await pg.fill('#inL',n);await pg.press('#inL','Enter');await pg.waitForTimeout(250);if(await pg.$('#cOk'))await pg.click('#cSk').catch(()=>pg.keyboard.press('Escape'));await pg.waitForTimeout(250)}
 let a=await st(T),c=await st(P);ok(a.pk.length===1&&c.pk.length===1&&a.dev!==c.dev,'prima: un pacco ciascuno, numeri di dispositivo diversi');
 ok(!(await T.$('.syd')),'non abbinati: nessuna spia di collegamento');
 await tab(T,'set');await tab(P,'set');ok((await txt(T,'#syC')).includes('Telefono e tablet insieme')&&!!(await P.$('#syB')),'Impostazioni: riquadro «Telefono e tablet insieme» con «Collega»');
 await T.click('#syB');await T.waitForTimeout(150);ok((await txt(T,'#syS')).includes('Cerco'),'tablet: «Cerco l\'altro dispositivo»');
 await P.click('#syB');await P.waitForTimeout(500);
 ok((await txt(T,'#syP')).includes('4821')&&(await txt(T,'#syP')).includes('telefono')&&(await txt(P,'#syP')).includes('tablet'),'stesso codice sui due schermi, ognuno vede l\'altro (telefono / tablet)');
 await T.screenshot({path:OUT+'/tablet-codice.png'});await P.screenshot({path:OUT+'/telefono-codice.png',fullPage:false});
 await T.click('#syY');await T.waitForTimeout(150);ok(!link.conn,'serve la conferma su TUTTI E DUE');await P.click('#syY');await P.waitForTimeout(1200);
 a=await st(T);c=await st(P);ok(!!a.syn&&!!c.syn&&a.syn.key===c.syn.key&&/^[0-9a-f]{64}$/.test(a.syn.key),'abbinati: stessa chiave segreta su tutti e due');
 const names=s=>s.pk.map(p=>p.n).sort().join(',');
 ok(names(a)==='Giulia Verdi,Paolo Neri'&&names(c)==='Giulia Verdi,Paolo Neri','dopo l\'abbinamento: i pacchi dei due si uniscono (2 e 2)');
 ok(new Set(a.pk.map(p=>p.id)).size===2&&a.pk.every(p=>c.pk.some(q=>q.id===p.id&&q.s===p.s)),'stessi numeri dei pacchi sui due, senza doppioni');
 ok((await txt(T,'#syC')).includes('Collegato con il telefono')&&(await txt(P,'#syC')).includes('Collegato con il tablet'),'Impostazioni: «Collegato con il telefono / tablet»');
 await T.click('#exit');await T.waitForTimeout(300);ok(!!(await T.$('.syd.on')),'tablet al pubblico: spia verde in alto');
 await T.screenshot({path:OUT+'/tablet-pubblico-spia.png'});
 /* telefono carica, il tablet lo trova */
 await tab(P,'load');await P.screenshot({path:OUT+'/telefono-carica.png'});
 const w=await P.evaluate(()=>document.documentElement.scrollWidth);ok(w<=392,'telefono: «Carica pacchi» sta nello schermo (niente scorrimento laterale), larghezza '+w);
 await P.click('#sh [data-s="B4"]');await P.waitForTimeout(200);await P.fill('#inL','Stefania De Filippi');await P.press('#inL','Enter');await P.waitForTimeout(250);
 if(await P.$('#cOk')){await P.fill('#inC','RR123456785IT');await P.click('#cOk')}await P.waitForTimeout(900);
 a=await st(T);ok(a.pk.some(p=>p.n==='Stefania De Filippi'&&p.s==='B4'&&p.c==='RR123456785IT'),'telefono carica B4 con codice → arriva sul tablet');
 ok(a.log.some(e=>e.t==='load'&&e.n==='Stefania De Filippi'),'anche lo Storico del tablet ha il carico');
 await typ(T,'Stefania De Filippi');ok((await txt(T)).includes('B4'),'il cliente al tablet trova B4');
 /* correzione nome sul telefono */
 c=await st(P);const sid=c.pk.find(p=>p.n==='Paolo Neri').id;await P.dblclick(`#lL [data-e="${sid}"]`);await P.waitForTimeout(200);
 const ed=await P.$('#lL .edn');if(ed){await ed.fill('Paolo Nerini');await P.click('#lL [data-sv]')}await P.waitForTimeout(900);
 a=await st(T);ok(a.pk.some(p=>p.id===sid&&p.n==='Paolo Nerini')&&!a.pk.some(p=>p.n==='Paolo Neri'),'nome corretto sul telefono → corretto anche sul tablet');
 /* ritiro sul tablet → sparisce dal telefono */
 await T.waitForTimeout(9000);await typ(T,'Giulia Verdi');await T.waitForTimeout(9000);await typ(T,'Giulia Verdi');
 if(await T.$('#bOk:not([hidden])'))await T.click('#bOk');await T.waitForTimeout(1200);
 c=await st(P);ok(!c.pk.some(p=>p.n==='Giulia Verdi')&&c.log.some(e=>e.t==='taken'&&e.n==='Giulia Verdi'),'ritirato al tablet → tolto anche dal telefono, con il ritiro nello Storico');
 /* scollegati: tutti e due lavorano, poi si rimettono in pari */
 link.drop=true;await relay('A','disconnect',{id:'epB'});link.drop=false;await T.waitForTimeout(400);
 ok(!(await T.$('.syd.on'))&&!!(await T.$('.syd')),'scollegati: spia grigia');
 await P.click('#sh [data-s="C5"]');await P.waitForTimeout(150);await P.fill('#inL','Marco Gialli');await P.press('#inL','Enter');await P.waitForTimeout(250);if(await P.$('#cOk'))await P.click('#cSk').catch(()=>{});await P.waitForTimeout(300);
 a=await st(T);ok(!a.pk.some(p=>p.n==='Marco Gialli'),'senza collegamento il tablet non lo ha ancora');
 await T.waitForTimeout(2500);/* dopo 2 s ricomincia a cercare da solo */
 await P.waitForTimeout(1500);a=await st(T);ok(a.pk.some(p=>p.n==='Marco Gialli'),'si ricollegano da soli (con la chiave) e si rimettono in pari');
 ok(!!(await T.$('.syd.on')),'spia di nuovo verde');

 /* ripetitore in mezzo (codici di collegamento diversi ai due capi): niente riconoscimento, niente dati */
 link.rawDiff=true;await relay('A','disconnect',{id:'epB'});await T.waitForTimeout(3500);
 await P.click('#sh [data-s="C6"]');await P.waitForTimeout(150);await P.fill('#inL','Luca Spia');await P.press('#inL','Enter');await P.waitForTimeout(250);if(await P.$('#cOk'))await P.click('#cSk').catch(()=>{});await P.waitForTimeout(1500);
 a=await st(T);ok(!a.pk.some(p=>p.n==='Luca Spia')&&!(await T.$('.syd.on')),'collegamento con codici diversi ai due capi (ripetitore): non si riconoscono, nessun dato passa');
 link.rawDiff=false;await T.waitForTimeout(14000);a=await st(T);ok(a.pk.some(p=>p.n==='Luca Spia'),'tolto il disturbo, si ricollegano da soli e si rimettono in pari');
 /* due eventi nello stesso millisecondo e stessa casella: restano due */
 await T.evaluate(()=>syncApply({pk:[],log:[{i:7e9+1,t:'taken',n:'Anna Blu',s:'D',at:1797000000000,u:Date.now()+1,pend:1},{i:7e9+2,t:'taken',n:'Anna Blu',s:'D',at:1797000000000,u:Date.now()+1,pend:1}]}));
 a=await st(T);ok(a.log.filter(e=>e.n==='Anna Blu').length===2,'due ritiri nello stesso istante e casella: restano due (numero unico per evento)');
 /* un pacco ritirato non ritorna anche se arriva una sua modifica più recente */
 await T.evaluate(()=>syncApply({gone:{'7000099':Date.now()}}));await T.evaluate(()=>syncApply({pk:[{id:7000099,n:'Zombi Rossi',s:'A3',at:1,u:Date.now()+99999}]}));
 a=await st(T);ok(!a.pk.some(p=>p.id===7000099),'pacco tolto: una modifica arrivata dopo non lo fa ricomparire');
 /* «scaricato»/«risolto» valgono anche se arrivano da una copia più vecchia */
 await T.evaluate(()=>syncApply({log:[{i:7e9+3,t:'notfound',n:'Ugo',s:'A1',at:1797000000001,u:Date.now()+50}]}));await T.evaluate(()=>syncApply({log:[{i:7e9+3,t:'notfound',n:'Ugo',s:'A1',at:1797000000001,u:5,ok:1}]}));
 a=await st(T);ok(a.log.some(e=>e.i===7e9+3&&e.ok===1),'«risolto» arrivato da una copia più vecchia: vale lo stesso');
 /* un estraneo con lo stesso nome non entra */

 c=await st(P);ok(c.pk.length===a.pk.length,'stesso numero di pacchi sui due: '+c.pk.length+' / '+a.pk.length);
 /* dati maligni dall'altra parte vengono filtrati */
 await T.evaluate(()=>{syncApply({k:'st',pk:[{id:5000005,n:'<img src=x onerror=alert(1)>',s:'A1',u:Date.now()+5},{id:'x',n:'a',s:'A1',u:1},{id:6,n:'Piccolo',s:'A1',u:9},{id:7,n:'Z',s:'Q99',u:9}],log:[{i:5e9,t:'evil',n:'x',s:'A1',at:1,u:2}],gone:{'abc':1}})});
 await T.waitForTimeout(300);a=await st(T);ok(a.pk.some(p=>p.id===5000005)&&!a.pk.some(p=>p.id===7||p.n==='Piccolo')&&!a.log.some(e=>e.t==='evil'),'dati strani dall\'altro dispositivo: scartati (casella inesistente, tipo evento sconosciuto)');
 ok(!(await T.evaluate(()=>!!document.querySelector('main img[src="x"]'))),'nome con HTML: mostrato come testo, mai eseguito');
 /* scollega */
 await pin(T,'1234');await tab(T,'set');await T.click('#syX');await T.click('#syX');await T.waitForTimeout(900);a=await st(T);c=await st(P);ok(!c.syn&&!(await P.$('.syd')),'«Scollega» su uno: si scollega anche l\'altro');ok(!a.syn&&!!(await T.$('#syB')),'«Scollega» (due tocchi): abbinamento tolto, i pacchi restano ('+a.pk.length+')');
 /* di nuovo insieme dopo lo scollegamento: un pacco tolto mentre erano separati non ricompare */
 c=await st(P);const victim=c.pk[0];await P.dblclick(`#lL [data-e="${victim.id}"]`).catch(()=>{});await P.waitForTimeout(150);if(await P.$('#lL [data-cx]'))await P.click('#lL [data-cx]');
 await P.evaluate(()=>{});
 await P.click('#tabs [data-t="shelf"]');await P.waitForTimeout(250);const dl=await P.$(`[data-d="${victim.id}"]`);if(dl){await dl.click();await P.waitForTimeout(300)}
 c=await st(P);const gone1=!c.pk.some(p=>p.id===victim.id);
 await tab(T,'set');await tab(P,'set');await T.click('#syB');await P.click('#syB');await P.waitForTimeout(600);await T.click('#syY');await P.click('#syY');await P.waitForTimeout(2500);
 a=await st(T);c=await st(P);ok(gone1&&!!a.syn&&!a.pk.some(p=>p.id===victim.id)&&a.pk.length===c.pk.length,'riabbinati: il pacco tolto mentre erano scollegati non ricompare, stessi pacchi ('+a.pk.length+'/'+c.pk.length+')');
 ok(errs.length===0,'nessun errore JavaScript'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
 await b.close();console.log(res.join('\n'));console.log(`\n${pass} OK, ${fail} FAIL`)})().catch(e=>{console.log(res.join('\n'));console.log('CRASH',e);process.exit(1)});
