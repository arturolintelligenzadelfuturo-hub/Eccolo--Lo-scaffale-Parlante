// Test completo ECCOLO 1.28 (Playwright, browser). Uso: NODE_PATH=... node full.js
const {chromium}=require('playwright');const fs=require('fs');
const U='http://localhost:8766/index.html',OUT=(process.env.OUT||'/tmp/eccolo-prove')+'/shots21';fs.mkdirSync(OUT,{recursive:true});
let pass=0,fail=0;const res=[];
const ok=(c,m)=>{if(c){pass++;res.push('OK   '+m)}else{fail++;res.push('FAIL '+m)}};
(async()=>{const b=await chromium.launch();
 const ctxOpts={viewport:{width:1280,height:800},acceptDownloads:true};
 const errs=[],dialogs=[];
 const mk=async(init)=>{const c=await b.newContext(ctxOpts);if(init)await c.addInitScript(init);const pg=await c.newPage();
  pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});pg.on('dialog',d=>{dialogs.push(d.message());d.dismiss()});
  await pg.goto(U);await pg.waitForTimeout(2100);return {c,pg}};
 const st=pg=>pg.evaluate(()=>JSON.parse(localStorage.getItem('scaffale-v3')));
 const setS=(pg,f)=>pg.evaluate(f=>{const S=JSON.parse(localStorage.getItem('scaffale-v3'));(new Function('S',f))(S);localStorage.setItem('scaffale-v3',JSON.stringify(S))},f);
 const reload=async pg=>{await pg.goto(U);await pg.waitForTimeout(2100)};
 const pin=async(pg,p)=>{await pg.click('#lockB');for(const k of p)await pg.click(`#pp [data-k="${k}"]`);await pg.waitForTimeout(250)};
 const typ=async(pg,v)=>{await pg.fill('#inT',v);await pg.click('#goT');await pg.waitForTimeout(400)};
 const tab=async(pg,k)=>{await pg.click(`#tabs [data-t="${k}"]`);await pg.waitForTimeout(200)};
 const txt=async(pg,sel='main')=>(await pg.textContent(sel))||'';

 /* ===== 1. installazione nuova, PIN ===== */
 {const {c,pg}=await mk();let S=await st(pg);
  ok(S.pk.length===0&&S.shop==='','nuova installazione: vuota, nome negozio vuoto');
  ok(!S.pin&&/^[0-9a-f]{64}$/.test(S.ph),'PIN salvato solo come impronta SHA-256 (mai in chiaro)');
  ok(!('dual' in S)&&!!(await pg.$('#modeB')),'Banco incluso: tasto Modalità presente');
  await pin(pg,'1234');ok(await pg.$('.pinw')!==null&&(await txt(pg,'#tabs')).includes('Impostazioni'),'PIN 1234 apre le Impostazioni con avviso rosso');
  ok((await txt(pg,'#duC')).includes('Modalità Banco'),'Impostazioni: scheda Modalità Banco');
  ok(!(await pg.$('#duB')),'nessun acquisto separato');
  await pg.fill('#sP','0000');await pg.click('#sS');await pg.waitForTimeout(200);ok(!(await pg.evaluate(()=>0))&&(await txt(pg,'#toast')).includes('facile'),'PIN facile 0000 rifiutato');
  await pg.fill('#sP','2580');await pg.click('#sS');await pg.waitForTimeout(200);
  await pg.click('#exit');await pg.waitForTimeout(200);
  await pin(pg,'1234');ok((await txt(pg,'#perr')).includes('errato'),'vecchio PIN 1234 non funziona più');
  for(let i=0;i<4;i++){for(const k of '1111')await pg.click(`#pp [data-k="${k}"]`);await pg.waitForTimeout(80)}
  ok(/Riprova tra \d+ secondi/.test(await txt(pg,'#perr')),'5 PIN sbagliati: blocco a tempo');
  await reload(pg);await pin(pg,'2580');ok(/Riprova tra/.test(await txt(pg,'#perr')),'il blocco resta anche ricaricando l\'app');
  await setS(pg,'S.pl=0');await reload(pg);await pin(pg,'2580');ok(await pg.$('#tabs')!==null,'PIN giusto dopo il blocco: area negozio');
  /* ===== 2. carico ===== */
  await tab(pg,'load');
  await pg.click('#sh [data-s="A1"]');await pg.waitForTimeout(300);await pg.fill('#inL','stefania de filippi');await pg.press('#inL','Enter');await pg.waitForTimeout(300);
  ok(await pg.$('#codeUI')!==null,'carico: dopo il nome chiede il codice del pacco');
  await pg.fill('#inC','RR123456785IT');await pg.click('#cOk');await pg.waitForTimeout(200);
  S=await st(pg);ok(S.pk[0]&&S.pk[0].n==='Stefania De Filippi'&&S.pk[0].s==='A1'&&S.pk[0].c==='RR123456785IT','carico A1 con nome in maiuscole corrette e codice');
  await pg.click('#sh [data-s="D"]');await pg.waitForTimeout(200);await pg.fill('#inL','Marco Bianchi');await pg.click('#addL');await pg.waitForTimeout(200);
  ok(await pg.$('#prc')!==null,'scaffale D: chiede il prezzo');await pg.click('#prc [data-v="3"]');await pg.waitForTimeout(200);
  S=await st(pg);ok(S.pk.some(p=>p.s==='D'&&p.pr===3),'pacco in D con prezzo 3 €');
  await pg.click('#seg [data-m="seq"]');await pg.waitForTimeout(150);await pg.click('#sh [data-s="B2"]');await pg.waitForTimeout(100);
  for(const n of ['Mario Rossi','Maria Rossi','Luca Romano','<img src=x onerror=alert(1)>'])await pg.fill('#inL',n),await pg.click('#addL'),await pg.waitForTimeout(120);
  S=await st(pg);ok(['B2','B3','B4','B5'].every((s,i)=>S.pk.find(p=>p.s===s)),'nomi in sequenza: B2, B3, B4, B5');
  await pg.click('#seg [data-m="tap"]');await pg.waitForTimeout(150);
  /* ===== 2b. v1.21: correzione del nome dentro «Carica pacchi» ===== */
  {const mid=S.pk.find(p=>p.n==='Maria Rossi').id;await pg.dblclick(`#lL [data-e="${mid}"]`);await pg.waitForTimeout(200);
   const ed2=await pg.$('#lL .edn');ok(!!ed2,'Carica pacchi: doppio tocco su «Ultimi caricati» apre la correzione');
   if(ed2){await ed2.fill('Mariella Rossi');await pg.click('#lL [data-sv]');await pg.waitForTimeout(200)}
   S=await st(pg);ok(S.pk.some(p=>p.id===mid&&p.n==='Mariella Rossi')&&S.log.some(e=>e.t==='edit'&&e.old==='Maria Rossi'),'Carica pacchi: nome corretto + evento nello Storico');
   ok(!!(await pg.$('#micL'))&&!(await pg.$('#lS')),'dopo la correzione resta in «Carica pacchi»');
   await pg.dblclick(`#lL [data-e="${mid}"]`);await pg.waitForTimeout(150);await pg.click('#lL [data-cx]');await pg.waitForTimeout(150);S=await st(pg);ok(S.pk.some(p=>p.id===mid&&p.n==='Mariella Rossi')&&!!(await pg.$('#micL')),'Annulla: nessuna modifica');
   await pg.screenshot({path:OUT+'/carica-correggi.png'});
   /* subito dopo la dettatura: dalla finestra del codice */
   await pg.click('#sh [data-s="A5"]');await pg.waitForTimeout(200);await pg.fill('#inL','Antonio Fotti');await pg.press('#inL','Enter');await pg.waitForTimeout(250);
   ok(!!(await pg.$('#cFix')),'finestra del codice: tasto «Correggi nome»');await pg.screenshot({path:OUT+'/codice-correggi.png'});
   await pg.click('#cFix');await pg.waitForTimeout(150);await pg.fill('#inF','antonio forti');await pg.click('#fOk');await pg.waitForTimeout(200);
   ok((await txt(pg,'#codeUI .cname')).includes('Antonio Forti'),'dopo la correzione torna alla finestra del codice col nome giusto');
   await pg.click('#cSk');await pg.waitForTimeout(150);S=await st(pg);ok(S.pk.some(p=>p.s==='A5'&&p.n==='Antonio Forti')&&!S.pk.some(p=>p.n==='Antonio Fotti'),'nome corretto subito dopo il carico');
   /* subito dopo la dettatura: dall'avviso «Caricato» (nomi in sequenza) */
   await pg.click('#seg [data-m="seq"]');await pg.waitForTimeout(150);await pg.click('#sh [data-s="B7"]');await pg.waitForTimeout(100);
   await pg.fill('#inL','Paolo Bianci');await pg.click('#addL');await pg.waitForTimeout(200);ok(!!(await pg.$('#tf')),'avviso «Caricato»: tasto «Correggi nome» accanto ad «Annulla»');
   await pg.screenshot({path:OUT+'/avviso-correggi.png'});
   await pg.click('#tf');await pg.waitForTimeout(150);await pg.fill('#inF','Paolo Bianchi');await pg.press('#inF','Enter');await pg.waitForTimeout(200);
   S=await st(pg);ok(S.pk.some(p=>p.s==='B7'&&p.n==='Paolo Bianchi')&&!(await pg.$('#codeUI')),'corretto dall\'avviso, si continua a caricare');
   await pg.click('#seg [data-m="tap"]');await pg.waitForTimeout(150);
  }
  /* ===== 3. scaffale ===== */
  await tab(pg,'shelf');await pg.fill('#qS','RR1234');await pg.waitForTimeout(200);{const L=await pg.$$eval('#lS .it',x=>x.map(e=>e.textContent.slice(0,30)));ok(L.length===1,'ricerca per codice nello Scaffale '+JSON.stringify(L))}
  await pg.fill('#qS','rossi');await pg.waitForTimeout(150);ok((await pg.$$('#lS .it')).length===2,'ricerca normale invariata («rossi»: Mario e Mariella)');
  await pg.fill('#qS','');await pg.waitForTimeout(150);
  const id=S.pk.find(p=>p.n==='Luca Romano').id;await pg.dblclick(`#lS [data-e="${id}"]`);await pg.waitForTimeout(200);
  const ed=await pg.$('#lS .edn');ok(!!ed,'doppio tocco sul nome: modifica');if(ed){await ed.fill('Luca Romani');await pg.click('#lS [data-sv]');await pg.waitForTimeout(200)}
  S=await st(pg);ok(S.pk.some(p=>p.n==='Luca Romani')&&S.log.some(e=>e.t==='edit'&&e.old==='Luca Romano'),'nome corretto + evento nello Storico');
  const xid=S.pk.find(p=>p.n.includes('Img')||p.n.includes('img')).id;
  ok(dialogs.length===0,'nome con codice HTML/JS: nessuno script eseguito');
  await pg.click(`#lS [data-d="${xid}"]`);await pg.waitForTimeout(200);S=await st(pg);ok(!S.pk.some(p=>p.id===xid),'Elimina toglie il pacco');
  await pg.click('#tu');await pg.waitForTimeout(200);S=await st(pg);ok(S.pk.some(p=>p.id===xid),'Annulla rimette il pacco');
  await pg.click(`#lS [data-d="${xid}"]`);await pg.waitForTimeout(150);
  await pg.screenshot({path:OUT+'/shop-scaffale.png'});
  /* ===== 4. backup CSV ===== */
  await tab(pg,'set');await pg.click('#bkE');await pg.waitForTimeout(150);
  const [dl]=await Promise.all([pg.waitForEvent('download'),pg.click('#bkSh')]);const fp=OUT+'/backup.csv';await dl.saveAs(fp);
  const csv=fs.readFileSync(fp,'utf8');ok(csv.startsWith('﻿tipo;')&&csv.includes('Stefania De Filippi')&&csv.includes('RR123456785IT'),'backup CSV con BOM, pacchi e codici');
  ok(!/\bph\b|\bps\b|dual/.test(csv.split('\n').filter(l=>l.startsWith('impostazione')).join('\n')),'backup senza impronta PIN e senza sblocco Dual');
  ok(/\nevento;.*;=|\n[^\n]*;=[^\n]*/.test(csv)===false,'CSV: niente celle che iniziano con = (formule)');
  S=await st(pg);const n0=S.pk.length;await pg.click('#sX');await pg.click('#sX');await pg.waitForTimeout(150);S=await st(pg);ok(S.pk.length===0,'«Cancella tutti i nomi» (doppio tocco)');
  await pg.setInputFiles('#bkF',fp);await pg.waitForTimeout(300);ok((await txt(pg,'#bkM')).includes(`${n0} pacchi`),'ripristino: legge il CSV e chiede conferma');
  await pg.click('#bkG');await pg.waitForTimeout(300);S=await st(pg);ok(S.pk.length===n0&&S.pk.some(p=>p.s==='D'&&p.pr===3),'ripristino completo (anche prezzo D)');
  fs.writeFileSync(OUT+'/bad.csv','tipo;nome\nimpostazione;x\n');await pg.setInputFiles('#bkF',OUT+'/bad.csv');await pg.waitForTimeout(300);ok((await txt(pg,'#bkM')).includes('non valido'),'file non valido rifiutato');
  fs.writeFileSync(OUT+'/hack.csv',csv.replace('impostazione;;;;;;;;;;;;app;','impostazione;;;;;;;;;;;;dual;1\r\nimpostazione;;;;;;;;;;;;app;'));await pg.setInputFiles('#bkF',OUT+'/hack.csv');await pg.waitForTimeout(300);if(await pg.$('#bkG')){await pg.click('#bkG');await pg.waitForTimeout(300)}
  S=await st(pg);ok(!('dual' in S)&&!S.sub,'un backup modificato non aggiunge campi');
  await pg.click('#exit');await pg.waitForTimeout(200);
  /* ===== 5. cliente Pubblico ===== */
  await typ(pg,'De Filippi Stefania');ok((await txt(pg)).includes('A1')&&(await txt(pg)).includes('scansionar')===false,'Pubblico: nome al contrario trova A1');
  ok(await pg.$('.next1')!==null&&await pg.$('.btn3[hidden]')!==null,'1° passaggio: casella e istruzioni, senza tasti');
  await pg.screenshot({path:OUT+'/pub-casella.png'});
  await pg.waitForTimeout(9000);ok((await txt(pg)).includes('Ritira il tuo pacco'),'1° passaggio: torna da solo alla schermata iniziale (cliente successivo)');
  await typ(pg,'Stefania Defilippi');ok(await pg.$('.btn3:not([hidden])')!==null,'2° passaggio (ridice il nome): compaiono Ritirato / Non ritirato / Non trovato');
  await pg.click('#bOk');await pg.waitForTimeout(300);ok((await txt(pg)).includes('Passa in cassa'),'Ritirato: «Passa in cassa»');
  S=await st(pg);ok(!S.pk.some(p=>p.n==='Stefania De Filippi')&&S.log.some(e=>e.t==='taken'&&e.pend),'ritiro registrato e «da scaricare»');
  await reload(pg);await typ(pg,'Marco Bianchi');ok((await txt(pg)).includes('totale da pagare 3 euro'),'scaffale D: totale da pagare');
  await reload(pg);await typ(pg,'Rossi');ok((await txt(pg)).includes('Sei tu?'),'solo cognome con due Rossi: «Sei tu?» (niente telefono)');
  await reload(pg);await typ(pg,'Giuseppe Verdi');ok((await txt(pg)).includes('non risulta ancora arrivato'),'nome assente: «non ancora arrivato»');
  await reload(pg);await typ(pg,'Lucia Romano');ok((await txt(pg)).includes('giusto?'),'nome incerto: «Ho capito …, giusto?»');
  await pg.click('#cfN');await pg.waitForTimeout(200);ok((await txt(pg)).includes('Ritira il tuo pacco'),'«No, riprova» torna all\'inizio');
  await setS(pg,"S.dual=0;S.mode='banco'");await reload(pg);ok((await st(pg)).mode==='pub'&&!('dual' in (await st(pg))),'dati 1.24 senza Dual: si parte da Pubblico, vecchio campo tolto');
  await setS(pg,"S.dual=1;S.mode='banco'");await reload(pg);ok((await st(pg)).mode==='banco','dati 1.24 con Dual: resta in Banco');await pg.click('#modeB');await pg.waitForTimeout(200);
  await pg.click('[data-l="en"]');await pg.waitForTimeout(150);ok((await txt(pg)).includes('Collect your parcel'),'lingua EN');
  await pin(pg,'2580');await tab(pg,'till');ok((await pg.$$('#lT .it')).length===1,'«Da scaricare»: 1 pacco');await pg.click('#lT [data-d]');await pg.waitForTimeout(200);
  S=await st(pg);ok(!S.log.some(e=>e.pend),'«Scaricato» chiude il pacco');
  await c.close()}

 /* ===== 6. Banco, come nell'app Android (Capacitor presente) ===== */
 const mock=()=>{window.Capacitor={Plugins:{}}};
 {const {c,pg}=await mk(mock);
  await pin(pg,'1234');await pg.fill('#sP','2580');await pg.click('#sS');await pg.waitForTimeout(200);
  ok(!(await pg.$('#duB'))&&!(await txt(pg)).includes('2,00'),'Banco libero, nessun acquisto');
  await pg.click('#exit');await pg.waitForTimeout(200);ok(await pg.$('#modeB')!==null,'tasto Modalità visibile');
  await pg.screenshot({path:OUT+'/dual-pubblico.png'});
  await setS(pg,`const t=Date.now();S.pk=[{id:1,n:'De Filippi Stefania',s:'A1',at:t},{id:2,n:'Mario Rossi',s:'B3',at:t,c:'1Z999AA10123456784'},{id:3,n:'Sara Gallo',s:'D',at:t,pr:4}];S.nid=9`);
  await reload(pg);await pg.click('#modeB');await pg.waitForTimeout(250);
  ok((await txt(pg)).includes('PIN per la modalità Banco')&&!(await pg.evaluate(()=>document.documentElement.classList.contains('banco'))),'Pubblico → Banco: chiede il PIN');
  for(const k of '1111')await pg.click(`#pp [data-k="${k}"]`);await pg.waitForTimeout(200);ok((await st(pg)).mode==='pub','PIN sbagliato: resta Pubblico');
  await pg.click('#pback');await pg.waitForTimeout(150);ok((await st(pg)).mode==='pub'&&!!(await pg.$('#modeB')),'Indietro: resta Pubblico');
  await pg.click('#modeB');await pg.waitForTimeout(200);for(const k of '2580')await pg.click(`#pp [data-k="${k}"]`);await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>document.documentElement.classList.contains('banco')),'Banco: tema viola attivo');
  {await pg.click('#modeB');await pg.waitForTimeout(200);ok((await st(pg)).mode==='pub'&&!(await pg.$('#pp')),'Banco → Pubblico: un tocco, senza PIN');
   await pg.click('#modeB');await pg.waitForTimeout(200);for(const k of '2580')await pg.click(`#pp [data-k="${k}"]`);await pg.waitForTimeout(300);ok((await st(pg)).mode==='banco','di nuovo Banco col PIN')}
  await typ(pg,'Stefania De Filippi');ok((await txt(pg,'.bname'))==='De Filippi Stefania'&&(await txt(pg)).includes('A1'),'Banco: nome e casella');
  await pg.screenshot({path:OUT+'/banco-casella.png'});
  await pg.click('#bSt');await pg.waitForTimeout(200);await typ(pg,'Gallo Sara');await pg.click('#bSt');await pg.waitForTimeout(200);
  ok((await pg.$$('#wl .wi')).length===2,'riquadro «In attesa» con 2 clienti');
  await pg.screenshot({path:OUT+'/banco-attesa.png'});
  await pg.click('#wl [data-w="0"]');await pg.waitForTimeout(200);let S=await st(pg);
  ok(!S.pk.some(p=>p.id===1)&&S.log.some(e=>e.t==='hand'&&e.n==='De Filippi Stefania'),'Consegnato dal riquadro: pacco scaricato, evento «Consegnato al banco»');
  await pg.click('#wl [data-x="0"]');await pg.waitForTimeout(200);S=await st(pg);ok(S.pk.some(p=>p.id===3&&!p.wt),'✕: toglie dall\'attesa, il pacco resta nello scaffale');
  await typ(pg,'Mario Rossi');await pg.click('#bOk');await pg.waitForTimeout(200);S=await st(pg);ok(!S.pk.some(p=>p.id===2),'Consegnato subito dalla schermata della casella');
  await reload(pg);ok(await pg.evaluate(()=>document.documentElement.classList.contains('banco')),'la modalità Banco resta salvata');
  await c.close()}


 /* ===== 6b. aggiornamento dalla 1.26 vera (stessa memoria): nessun blocco, nessun dato perso ===== */
 if(process.env.VECCHIA!=='0'){const OLD=U.replace('index.html','old/index.html');
  const oldMock=()=>{window.Capacitor={Plugins:{DualBilling:{status:async()=>{if(localStorage.getItem('__mf')==='1')throw 1;return {sub:localStorage.getItem('__ms')==='1'}},price:async()=>({subPrice:'15,00 €',subPeriod:'P1M',trial:''}),addListener(){}}}}};
  for(const [nome,ms,mf,js] of [['mai abbonato','0','0','S.sub=0;S.subT=0'],['scaduto','0','0','S.sub=0;S.subT=Date.now()-5*864e5'],['attivo','1','0','S.sub=1;S.subT=Date.now()'],['non verificato da 40 giorni','1','1','S.sub=1;S.subT=Date.now()-40*864e5'],['pagamento in attesa','0','0','S.sub=0;S.subPend=1']]){
   const c=await b.newContext(ctxOpts);await c.addInitScript(([a,f])=>{localStorage.setItem('__ms',a);localStorage.setItem('__mf',f)},[ms,mf]);await c.addInitScript(oldMock);const pg=await c.newPage();pg.on('pageerror',e=>errs.push(e.message));
   await pg.goto(OLD);await pg.waitForTimeout(600);
   await setS(pg,`const t=Date.now();S.pk=[{id:1,n:'Mario Rossi',s:'B3',at:t,c:'RR1'},{id:2,n:'Sara Gallo',s:'D',at:t,pr:4}];S.nid=9;S.log=[{t:'load',n:'Mario Rossi',s:'B3',at:t},{t:'notfound',n:'Aldo Neri',s:'A1',at:t-100*864e5}];S.shop='Negozio Prova';S.rows=5;S.cols=7;S.mode='banco';S.syn={peer:5,kind:'t',key:'a'.repeat(64),ack:0,at:t};S.syE=1;S.gone={'77':t};${js}`);
   await pg.goto(OLD);await pg.waitForTimeout(2300);const bloc=!!(await pg.$('#sbB'));const A0=await st(pg);
   await reload(pg);const N=await st(pg);const k='da 1.26 '+nome+': ';
   ok(bloc===(nome!=='attivo'),k+'la 1.26 era '+(bloc?'bloccata':'aperta'));
   ok(!!(await pg.$('#inT'))&&!!(await pg.$('#modeB')),k+'la 1.28 si apre subito');
   const no=['sub','subT','subPend','dual'];const df=Object.keys(A0).filter(x=>!no.includes(x)&&JSON.stringify(A0[x])!==JSON.stringify(N[x]));
   ok(!df.length&&N.pk.length===2&&N.log.length===2&&N.ph===A0.ph&&!!N.syn,k+'dati identici '+df);ok(!no.some(x=>x in N),k+'vecchi campi tolti');
   await typ(pg,'Mario Rossi');ok((await txt(pg)).includes('B3'),k+'il pacco si trova');
   await pg.goto(OLD);await pg.waitForTimeout(600);ok((await st(pg)).pk.length===2,k+'anche tornando indietro i pacchi restano');await c.close()}}

 /* ===== 1.28: gratuita, donazione, guida, due lingue, vari schermi ===== */
 const jobs=[];
 for(const dona of ['','https://example.org/dona'])for(const lg of ['it','en'])for(const [w,h] of [[1280,800],[390,844],[915,412],[320,640]])for(const app of dona?[1,0]:[1])jobs.push(async()=>{const c=await b.newContext({viewport:{width:w,height:h}});if(app)await c.addInitScript(mock);
  await c.route('**/progetto.js',r=>r.fulfill({contentType:'text/javascript',body:'window.ECCOLO_PROGETTO='+JSON.stringify({dona,licenza:dona?'GPL-3.0':'',codice:dona?'https://example.org/codice':''})}));await c.route('**/dona-qr.svg',r=>r.fulfill({path:process.env.QR,contentType:'image/svg+xml'}));
  const pg=await c.newPage();pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(U);await pg.waitForTimeout(400);await setS(pg,`S.lang='${lg}'`);await pg.goto(U,{waitUntil:'load'});await pg.waitForTimeout(500);const k=(dona?'donazione ':'')+(app?'app ':'web ')+lg+' '+w+'x'+h+': ',en=lg==='en';
  const q=await pg.evaluate(()=>{const e=document.querySelector('#intro .in3');return e&&e.textContent});ok(q===(en?'Version':'Versione')+' 1.28',k+'avvio: versione');
  await pg.waitForTimeout(2000);const DN=/donazion|donation|example\.org\/dona/i;ok(!DN.test(await txt(pg,'body')),k+'nessun invito nella schermata dei clienti');
  await pg.click('#credB');await pg.waitForTimeout(250);let T=await txt(pg);ok(T.includes('1.28')&&T.includes('arturoprojectstudio.com')&&!DN.test(T)&&T.includes('GPL-3.0')===!!dona,k+'crediti');ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),k+'crediti senza scorrimento laterale');await pg.screenshot({path:`${OUT}/crediti-${dona?1:0}${app}-${lg}-${w}.png`,fullPage:true});
  await pg.goto(U);await pg.waitForTimeout(2100);await pin(pg,'1234');await tab(pg,'help');T=await txt(pg);
  ok(T.includes(en?'ECCOLO is free':'ECCOLO è gratuita')&&T.includes('Bluetooth')&&!/15 ?€|15,00|Google Play ›|Prova gratis|free trial/i.test(T),k+'guida');if(!dona)await pg.screenshot({path:`${OUT}/guida-${lg}-${w}.png`,fullPage:true});
  await tab(pg,'set');T=await txt(pg,'#frC');ok(T.includes(en?'ECCOLO is free':'ECCOLO è gratuita')&&DN.test(T)===!!dona,k+'Impostazioni: scheda');
  ok((await pg.$$('#frC a')).length===(dona&&!app?1:0)&&(await pg.$$('#frC .dona img')).length===(dona&&app?1:0),k+(app?'testo e QR, nessun link':'link solo sul web'));
  ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),k+'Impostazioni senza scorrimento laterale');await (await pg.$('#frC')).screenshot({path:`${OUT}/gratuita-${dona?1:0}${app}-${lg}-${w}.png`});
  await c.close()});
 await Promise.all([0,1,2,3,4,5].map(async()=>{while(jobs.length)await jobs.shift()()}));
 {const {c,pg}=await mk(mock);await c.route('**/progetto.js',r=>r.fulfill({contentType:'text/javascript',body:'window.ECCOLO_PROGETTO={dona:"javascript:alert(1)",codice:"http://x.y/z",licenza:"<b>x"}'}));await reload(pg);await pin(pg,'1234');ok(!(await txt(pg)).includes('alert')&&!(await txt(pg)).includes('x.y/z'),'indirizzi non https ignorati');await c.close()}

 /* ===== 7. formati: verticale ===== */
 {const c=await b.newContext({viewport:{width:800,height:1280}});await c.addInitScript(mock);const pg=await c.newPage();pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(U);await pg.waitForTimeout(2100);ok(!(await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),'verticale 800×1280: niente scorrimento orizzontale');await c.close()}

 ok(errs.length===0,'nessun errore JavaScript ('+errs.join(' | ')+')');
 console.log(res.join('\n'));console.log(`\n${pass} OK, ${fail} FAIL`);await b.close()})();
