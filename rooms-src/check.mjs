// Looks at the installed Retrofy through its own debugging port. args: play (real Spotify) or not
import fs from 'fs';
const out=process.env.TEMP+'/rprof/v4/'; fs.mkdirSync(out,{recursive:true}); const only=(process.argv[2]||'vinyls,y2k,aero,tokyo,ipod').split(',');
const l=await (await fetch('http://127.0.0.1:9333/json')).json(); const p=l.find(x=>x.url.includes('index.html'));
const ws=new WebSocket(p.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r); let id=0; const w={}, logs=[];
ws.onmessage=m=>{const d=JSON.parse(m.data); if(d.method==='Runtime.consoleAPICalled'&&/warn|error/.test(d.params.type))logs.push(d.params.args.map(a=>a.value||a.description).join(' ').slice(0,300)); if(d.method==='Runtime.exceptionThrown')logs.push('EXC '+JSON.stringify(d.params.exceptionDetails).slice(0,400)); w[d.id]?.(d)};
const send=(method,params={})=>new Promise(r=>{w[++id]=r; ws.send(JSON.stringify({id,method,params}))});
const ev=async e=>{const d=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}); return d.result?.result?.value??JSON.stringify(d.result?.exceptionDetails?.exception?.description||'ok')};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const shot=async n=>{const s=await send('Page.captureScreenshot',{format:'jpeg',quality:88}); fs.writeFileSync(out+n+'.jpg',Buffer.from(s.result.data,'base64'))};
const frames=(name,act)=>ev(`(async()=>{const t=[];let on=true,l=performance.now();const f=n=>{t.push(n-l);l=n;on&&requestAnimationFrame(f)};requestAnimationFrame(f);${act};on=false;t.shift();const late=t.filter(x=>x>20).length;t.sort((a,b)=>a-b);const q=p=>+t[Math.min(t.length-1,Math.floor(t.length*p))].toFixed(1);return '${name}: med '+q(.5)+' p99 '+q(.99)+' max '+q(1)+' over20ms '+late+'/'+t.length})()`);
await send('Runtime.enable');
console.log(await ev(`JSON.stringify({w:innerWidth,h:innerHeight,dpr:devicePixelRatio,theme:document.body.dataset.theme,cls:document.body.className,vis:document.visibilityState,np:document.getElementById('np-title').textContent})`));
const orig=await ev('document.body.dataset.theme'), dark=await ev("document.body.classList.contains('dark')");
console.log(await ev(`(async()=>{ const P=await import(new URL('player.mjs',location.href)), D=await import(new URL('deckController.mjs',location.href)), L=await import(new URL('library.mjs',location.href)); P.stopPolling(); window.T={deck:D.deck,tracks:L.state.tracks,i:0,on:true};
 T.put=async i=>{T.i=i;const t=T.tracks[i]; T.t0=performance.now()-60000; T.deck.setTrack(t); T.deck.setPlaying(true); T.deck.setNext(T.tracks[i+1]); T.deck.setLyrics({kind:'loading',lines:[]}); document.getElementById('lyrics').classList.add('run'); const r=await window.aero.lyrics.get(t); T.deck.setLyrics(r&&r.lines?r:{kind:'none',lines:[]}); return t.name+' / '+(r&&r.kind)+' '+(r&&r.lines&&r.lines.length)};
 const f=()=>{ if(!T.on)return; const ms=performance.now()-T.t0, d=T.tracks[T.i].durationMs||200000; T.deck.setProgress(ms/d,ms); requestAnimationFrame(f)}; f(); return T.tracks.length+' songs'; })()`));
for(const [n,t] of only.entries()){
  await ev(`document.querySelector('#theme-menu [data-theme="${t}"]').click()`); await wait(2500);
  console.log('== '+t, await ev(`T.put(${n*4+1})`)); await wait(3500); await shot('shelf-'+t);
  console.log(await frames('shelf still','await new Promise(r=>setTimeout(r,2500))'));
  console.log(await frames('way in',`const a=performance.now();document.getElementById('focus-btn').click();while(!document.body.classList.contains('room')&&performance.now()-a<9000)await new Promise(r=>setTimeout(r,10));window.__o=Math.round(performance.now()-a);await new Promise(r=>setTimeout(r,1500))`), 'open ms', await ev('window.__o'));
  await wait(4000); await shot('room-'+t); console.log(await frames('room still','await new Promise(r=>setTimeout(r,3000))'));
  console.log(await frames('song change',`T.put(${n*4+2});await new Promise(r=>setTimeout(r,5200))`));
  const go=ev(`T.put(${n*4+3})`); for(let k=0;k<7;k++){ await wait(k?420:900); await shot(`swap-${t}-${k}`); } await go; await wait(3000);
  console.log(await frames('skipping fast',`for(const k of [0,1,2,3]){T.put(${n*4}+k);await new Promise(r=>setTimeout(r,350))}await new Promise(r=>setTimeout(r,7000))`), 'on:', await ev(`T.tracks[T.i].name`)); await shot('after-'+t);
  if(t==='vinyls') console.log(await frames('arm up and down',`T.deck.setPlaying(false);await new Promise(r=>setTimeout(r,1800));T.deck.setPlaying(true);await new Promise(r=>setTimeout(r,1800))`));
  console.log(await frames('way out',`document.getElementById('focus-exit').click();await new Promise(r=>setTimeout(r,1500))`)); await wait(800);
}
await ev(`T.on=false;document.querySelector('#theme-menu [data-theme="${orig}"]').click()`); console.log('dark before',dark);
console.log('LOGS',JSON.stringify([...new Set(logs)],null,1)); process.exit();
