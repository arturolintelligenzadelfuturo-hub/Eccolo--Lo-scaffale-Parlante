// Controlla progetto.js, lo riscrive senza commenti e, se c'è una donazione, disegna il codice QR.
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2],f=path.join(W,'progetto.js'),c={window:{}};
vm.runInNewContext(fs.readFileSync(f,'utf8'),c);const p=c.window.ECCOLO_PROGETTO||{};
for(const k of ['dona','codice'])if(p[k]&&!/^https:\/\/[^\s"'<>]{4,200}$/.test(p[k])){console.error(`progetto.js: «${k}» deve essere un indirizzo https://`);process.exit(1)}
const o={dona:p.dona||'',licenza:p.licenza||'',codice:p.codice||''};
fs.writeFileSync(f,'window.ECCOLO_PROGETTO='+JSON.stringify(o)+';\n');
if(o.dona){const m=require(path.join(process.cwd(),'node_modules/qrcode-generator'));const q=(m.default||m.qrcode||m)(0,'M');q.addData(o.dona);q.make();
 fs.writeFileSync(path.join(W,'dona-qr.svg'),q.createSvgTag({cellSize:4,margin:16}))}
console.log(`donazione ${o.dona||'nessuna'}, licenza ${o.licenza||'non indicata'}, codice ${o.codice||'non indicato'}`);
