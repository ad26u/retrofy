import asyncio,base64,sys,json
sys.path.insert(0,'/home/claude/h'); from lib import GL
from playwright.async_api import async_playwright
J=r'''async ([style,url,name,artist,color,ms,secs])=>{
 const m=await import('/players3d/'+style+'.mjs'),{THREE}=await import('/players3d/kit.mjs'),{GLTFExporter}=await import('/__G.js');
 const d=await m.build(); d.setVolume(.62); d.place({name,artists:artist,imageUrl:url,id:'x'},color); await new Promise(r=>setTimeout(r,900)); d.setPlaying(true); d.setProgress(.34,ms);
 const api={thud(){},started(){}}; for(let t=0;t<secs;t+=1/60) d.update(1/60,t,api); d.setProgress(.34,ms); for(let t=0;t<.2;t+=1/60) d.update(1/60,secs+t,api);
 for(const [k,o] of Object.entries(d.parts)) if(o.isObject3D) o.name='part_'+k; d.media.two.forEach((m,i)=>{m.g.name='media'+i}); d.root.updateMatrixWorld(true); const kill=[],flat=[]; let n=0; const names=new Map();
 d.root.traverse(o=>{ if(!o.isMesh) return; let v=true,p=o; while(p){ if(!p.visible) v=false; p=p.parent } if(!v){kill.push(o);return}
  const q=o.material; if(q.isShaderMaterial){ o.material=new THREE.MeshStandardMaterial({name:'bow'}); return }
  if(!names.has(q)){ names.set(q,1); q.name=`m${n++}_${q.color.getHexString()}_${q.map?'map':q.emissiveMap?'emap':''}_${(+q.opacity).toFixed(2)}`+(q.map?.userData.song?'_song':q.emissiveMap?.userData.live?'_live':q.emissive&&q.emissive.getHex()?'_glow':''); }
  for(const k of ['bumpMap','roughnessMap','metalnessMap','normalMap']) if(q[k]) q[k]=null;
  if(o.isInstancedMesh) flat.push(o); }); const info={A0:d.parts.A0,A1:d.parts.A1};
 for(const o of flat){ const g=new THREE.Group(); const M=new THREE.Matrix4(); for(let i=0;i<o.count;i++){ o.getMatrixAt(i,M); const e=new THREE.Mesh(o.geometry,o.material); M.decompose(e.position,e.quaternion,e.scale); g.add(e);} g.position.copy(o.position);g.quaternion.copy(o.quaternion);g.scale.copy(o.scale); o.parent.add(g); kill.push(o); }
 kill.forEach(o=>o.parent.remove(o));
 const buf=await new Promise((r,j)=>new GLTFExporter().parse(d.root,r,j,{binary:true,maxTextureSize:4096})); let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));
 return [btoa(s),info,[...names.keys()].map(m=>m.name+` met${m.metalness} r${m.roughness} e${m.emissive?.getHexString()}`)] }'''
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=GL); pg=await b.new_page(); pg.on('pageerror',lambda e:print('ERR',e)); pg.on('console',lambda m:m.type=='error' and print(m.text[:300]))
    await pg.route('**/__G.js',lambda r:r.fulfill(path='np/G.js',content_type='text/javascript')); await pg.route('**/__c.html',lambda r:r.fulfill(path='covers.html',content_type='text/html'))
    await pg.goto('http://localhost:8790/__c.html'); await pg.evaluate("document.fonts.ready")
    art={}
    for k in await pg.evaluate('Object.keys(C)'):
      u=await pg.evaluate(f'C.{k}()'); art[k]=u; open(f'tex/{k}.png','wb').write(base64.b64decode(u.split(',')[1]))
    W={'y':([[['call',.95],['me',.95],['on',.95]],[['the',.95],['midnight',.45],['line',.18]],[['static',.08],['and',.08],['stars',.08]]],"800 200px 'Orbitron','Michroma','Montserrat','Poppins','Inter',sans-serif"),
       'a':([[['hold',.95],['the',.95],['string',.95]],[['and',.95],['let',.5],['it',.2],['go',.2]],[['higher',.09],['than',.09],['blue',.09]]],"600 215px 'Nunito','Quicksand','Inter','Open Sans',sans-serif"),
       't':([[['one',1],['more',1],['stop',1]],[['before',1],['the',.5],['rain',.25]],[['takes',.1],['us',.1],['home',.1]]],"600 215px 'Quicksand','Nunito','Inter',sans-serif"),
       'i':([[['نمشي',.95],['على',.95],['مهلنا',.95]],[['والضوء',.95],['يتبعنا',.4]],[['للبيت',.09],['البعيد',.09]]],"600 215px 'IBM Plex Sans Arabic','Noto Sans Arabic','Cairo','Tajawal',sans-serif")}
    for k,(r,f) in W.items():
      u=await pg.evaluate('([r,f,o])=>words(r,f,o)',[r,f,{'rtl':k=='i','lh':300}]); open(f'tex/w_{k}.png','wb').write(base64.b64decode(u.split(',')[1]))
    for st,a,n,ar,c in (('turntable','i0','Layl','Slow Signals','#3d5a80'),('tapedeck','y0','Starline','dial tone hearts','#ff6fb8'),('cdplayer','a0','Kite Season','Open Sky Club','#2a9be6'),('minidisc','t0','Last Train','Night Platform','#c8323a'),('dock','i0','Sunday Parade','the small hours','#e8364f')):
      s,info,names=await pg.evaluate(J,[st,art[a],n,ar,c,83000,6]); open(f'tex/{st}.glb','wb').write(base64.b64decode(s)); print(st,info,len(s)//1000,'k');print('  '+'\n  '.join(names))
    await b.close()
asyncio.run(main())
