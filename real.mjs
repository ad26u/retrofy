// Real songs through Spotify, quietly: play from the shelf, walk in, next, next, back, pause, play, walk out. Puts the volume back.
import fs from 'fs';
const out=process.env.TEMP+'/rprof/real/'; fs.mkdirSync(out,{recursive:true});
const l=await (await fetch('http://127.0.0.1:9333/json')).json(); const p=l.find(x=>x.url.includes('index.html'));
const ws=new WebSocket(p.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r); let id=0; const w={}, logs=[];
ws.onmessage=m=>{const d=JSON.parse(m.data); if(d.method==='Runtime.consoleAPICalled'&&/warn|error/.test(d.params.type))logs.push(d.params.args.map(a=>a.value||a.description).join(' ').slice(0,300)); if(d.method==='Runtime.exceptionThrown')logs.push('EXC '+JSON.stringify(d.params.exceptionDetails).slice(0,400)); w[d.id]?.(d)};
const send=(method,params={})=>new Promise(r=>{w[++id]=r; ws.send(JSON.stringify({id,method,params}))});
const ev=async e=>{const d=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}); return d.result?.result?.value??JSON.stringify(d.result?.exceptionDetails?.exception?.description||'ok')};
const wait=ms=>new Promise(r=>setTimeout(r,ms)); const shot=async n=>{const s=await send('Page.captureScreenshot',{format:'jpeg',quality:88}); fs.writeFileSync(out+n+'.jpg',Buffer.from(s.result.data,'base64'))};
const st=()=>ev(`(async()=>{const s=await window.aero.player.state().catch(e=>({err:String(e)}));return JSON.stringify(s&&{t:s.track&&s.track.name,by:s.track&&s.track.artists,play:s.isPlaying,ms:s.progressMs,vol:s.volume,err:s.err,bar:document.getElementById('np-title').textContent,btn:document.getElementById('play-btn').title,cls:document.body.className})})()`);
await send('Runtime.enable'); const before=await st(); console.log('before',before); const b=JSON.parse(before||'null');
if(b&&b.play){console.log('something is playing: left alone');process.exit()}
const eras=(process.argv[2]||'vinyls,ipod').split(','); const orig=await ev('document.body.dataset.theme');
const v=await ev(`window.aero.player.volume(4).then(r=>'set '+JSON.stringify(r)).catch(e=>'ERR '+e)`); console.log('vol',v); if(/ERR|error/.test(v)&&!process.env.VOL&&process.argv[3]!=='loud'){console.log('cannot make it quiet first: stopped');process.exit()}
const click=i=>ev(`document.getElementById('${i}').click()`);
for(const e of eras){
  await ev(`document.querySelector('#theme-menu [data-theme="${e}"]').click()`); await wait(5000);
  if(e===eras[0]) { await click('play-btn'); await wait(1500); await ev(`window.aero.player.volume(4)`); await wait(5000); }
  console.log(e,'shelf',await st()); await shot(e+'-0shelf'); await click('focus-btn'); await wait(5000); console.log(e,'room',await st()); await shot(e+'-1room');
  await click('p-next'); for(let k=0;k<6;k++){await wait(700); await shot(e+'-2next'+k)} await wait(5000); console.log(e,'next',await st()); await shot(e+'-3after');
  await click('p-next'); await wait(400); await click('p-next'); await wait(9000); console.log(e,'next twice',await st()); await shot(e+'-4twice');
  await click('p-prev'); await wait(8000); console.log(e,'prev',await st()); await shot(e+'-5prev');
  await click('play-btn'); await wait(2500); console.log(e,'pause',await st()); await shot(e+'-6pause'); await click('play-btn'); await wait(2500); console.log(e,'play',await st());
  await click('focus-exit'); await wait(2500); await shot(e+'-7out');
}
await click('play-btn'); await wait(1500); await ev(`window.aero.player.volume(${process.env.VOL||b?.vol||50})`); await wait(800);
await ev(`document.querySelector('#theme-menu [data-theme="${orig}"]').click()`); console.log('end',await st()); console.log('LOGS',JSON.stringify([...new Set(logs)],null,1)); process.exit();
