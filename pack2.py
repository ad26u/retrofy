# python pack2.py <baked folder> <room folder of the app> [fill]    pictures -> webp, moving parts -> VP9 films with every frame reachable
import sys,os,json,subprocess,glob; import numpy as np; from PIL import Image,ImageFilter
src,dst=sys.argv[1:3]; fill=len(sys.argv)>3; era=os.path.basename(src.rstrip('/\\')).replace('t_',''); os.makedirs(dst,exist_ok=True); info=json.load(open(f'{src}/room.json')); tokyo=era=='tokyo'
have=lambda n: os.path.exists(f'{src}/{n}.png')
def near(n,name,i):   # a trial run has only every twelfth picture
    while fill and not have(name(i)) and i>0: i-=1
    return name(i)
def rgb(n):   # with the window in it, colour times cover
    im=Image.open(f'{src}/{n}.png'); a=np.asarray(im.convert('RGBA'),np.float32); return a[...,:3]*(a[...,3:]/255) if tokyo else a[...,:3], a[...,3]
# a lit globe is the brightest thing in its room: the pictures had it duller than its own glow on the wall
globe=os.path.join(os.path.dirname(os.path.abspath(__file__)),'tex',f'globe-{era}.png'); globe=Image.open(globe).convert('L') if os.path.exists(globe) else None
def shine(im,n):
    if globe is None or n not in('b','w'): return im
    a=np.asarray(im.convert('RGB'),np.float32); k=np.asarray(globe.resize(im.size,Image.LANCZOS),np.float32)[...,None]/255; return Image.fromarray(np.clip(a+(np.float32([255,247,236])-a)*k*.78+.5,0,255).astype(np.uint8))
def film(name,frames,w,h,fps,gop,crf):
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r',str(fps),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p','-c:v','libvpx-vp9','-b:v','0','-crf',str(crf),'-g',str(gop),'-keyint_min',str(gop),'-auto-alt-ref','0','-lag-in-frames','0','-row-mt','1','-tile-columns','2','-threads','8','-deadline','good','-cpu-used','2','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',f'{dst}/{name}.tmp.ivf'],stdin=subprocess.PIPE)
    n=0
    for f in frames: assert f.shape==(h,w,3),(f.shape,h,w); p.stdin.write(np.clip(f+.5,0,255).astype(np.uint8).tobytes()); n+=1
    p.stdin.close(); assert p.wait()==0; os.replace(f'{dst}/{name}.tmp.ivf',f'{dst}/{name}.ivf'); print(era,name,n,w,h,round(os.path.getsize(f'{dst}/{name}.ivf')/1e6,2),'MB',flush=True)
only=os.environ.get('ONLY')
if only: _have=have; have=lambda n: _have(n) and n[0]=={'light':'h','loop':'l','arm':'a','swap':'s'}[only]
for n in ('b','w','off','offw'):
    if have(n): im=Image.open(f'{src}/{n}.png'); im=shine(im.convert('RGBA' if tokyo and n=='b' else 'RGB'),n); im.save(f'{dst}/{n}.webp',quality=94,method=6,exact=True)
if tokyo:   # colour times cover for the others too
    for n in ('w','off','offw'): Image.fromarray(np.clip(rgb(n)[0]+.5,0,255).astype(np.uint8)).save(f'{dst}/{n}.webp',quality=94,method=6)
    c,a=rgb('b'); Image.fromarray(np.clip(c+.5,0,255).astype(np.uint8)).save(f'{dst}/b.webp',quality=94,method=6); Image.fromarray(a.astype(np.uint8)).save(f'{dst}/a.webp',lossless=True); Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'tex','city.png')).convert('RGB').save(f'{dst}/city.webp',quality=90)
if not only: d=Image.open(f'{src}/depth.png').convert('L').filter(ImageFilter.GaussianBlur(1.2)); d.save(f'{dst}/depth.webp',quality=92)
def still(n,like,box):   # the resting picture, cut and sized like a frame of the film
    im=shine(Image.open(f'{src}/{n}.png').convert('RGBA'),n).convert('RGBA'); W,H=im.size; a=np.asarray(im,np.float32); a=np.dstack([a[...,:3]*(a[...,3:]/255 if tokyo else 1),a[...,3:]]).astype(np.uint8)
    im=Image.fromarray(a,'RGBA').crop((round(box[0]*W),round(box[1]*H),round(box[2]*W),round(box[3]*H))).resize((like[1],like[0]),Image.LANCZOS); a=np.asarray(im,np.float32); return a[...,:3],a[...,3]
def calm(f,r,own=None,lo=2.5,hi=7):   # what has not moved is the resting picture itself: no shimmer, and small films. `own`: where that picture was made brighter, the film is held against its own first frame
    d=np.abs(f-r).max(-1)
    if own is not None: d=np.where(own[1],np.abs(f-own[0]).max(-1),d)
    d=d.astype(np.uint8); d=np.asarray(Image.fromarray(d).filter(ImageFilter.GaussianBlur(1.6)).filter(ImageFilter.MaxFilter(5)),np.float32); m=np.clip((d-lo)/(hi-lo),0,1)[...,None]; return r+(f-r)*m
s=info.get('swap')
if s and have('s000b'):
    n=s['n']; f0,_=rgb('s000b'); w=f0.shape[1]; h=round((s['box'][3]-s['box'][1])*w*9/16); f0=np.zeros((h,w,3)); h-=h%2; rb,ra=still('b',f0.shape,s['box']); rw,_=still('w',f0.shape,s['box']); planes=3 if tokyo else 2
    def full(x,r): return x if x.shape[0]==r.shape[0] else np.concatenate([r[:r.shape[0]-x.shape[0]],x])   # what lies above a lower cut is at rest
    ob=ow=None
    if globe is not None: k=np.asarray(globe.resize((rb.shape[1],round(rb.shape[1]*9/16)),Image.LANCZOS))[-rb.shape[0]:]>2; ob,ow=(full(rgb('s000b')[0],rb),k),(full(rgb('s000w')[0],rw),k)
    def go():
        for i in range(n):
            b,a=rgb(near(0,lambda k:f's{k:03d}b',i)); wh,_=rgb(near(0,lambda k:f's{k:03d}w',i)); b,wh,a=full(b,rb),full(wh,rw),full(a,ra); L=[calm(b,rb,ob)[:h],calm(wh,rw,ow)[:h]]
            if tokyo: L.append(np.repeat(a[:h,:,None],3,2))
            yield np.concatenate(L)
    film('swap',go(),w,h*planes,60,30,19); s['planes']=planes
a=info.get('arm')
if a and have('a0000b'):
    f0,_=rgb('a0000b'); h,w=f0.shape[:2]; ny=a['yaw'][2]; rb,_=still('b',f0.shape,a['box']); rw,_=still('w',f0.shape,a['box'])
    def go():
        for i in range(ny):
            for j in range(4):
                k=i; jj=j if not fill else (0 if j<2 else 3)
                while fill and not have(f'a{k:03d}{jj}b'): k-=1
                yield np.concatenate([calm(rgb(f'a{k:03d}{jj}b')[0],rb),calm(rgb(f'a{k:03d}{jj}w')[0],rw)])
    film('arm',go(),w,h*2,60,4,17)
l=info.get('loop')
if l and have('l000'):
    f0,_=rgb('l000'); h,w=f0.shape[:2]; film('loop',(rgb(near(0,lambda k:f'l{k:03d}',i))[0] for i in range(l['n'])),w,h-h%2,l['fps'],24,20)
g=info.get('light')
if g and have('h000'):   # what the moving light adds or takes away, against the resting picture: 128 is nothing, and small changes get most of the steps
    f0,_=rgb('h000'); h,w=f0.shape[:2]; soft=lambda f: np.asarray(Image.fromarray(np.clip(f,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)),np.float32); r0=soft(f0)
    def go():
        for i in range(g['n']): d=(soft(rgb(near(0,lambda k:f'h{k:03d}',i))[0])-r0)/255; yield (128+127*np.sign(d)*np.sqrt(np.abs(d)))[:h-h%2]
    film('light',go(),w,h-h%2,g['fps'],24,12)
for k in('loop','light'):
    if k in info and not os.path.exists(f'{dst}/{k}.ivf'): del info[k]
fr=json.load(open(f'{src}/swap.json')); info['frames']=fr
json.dump(info,open(f'{dst}/room.json','w'),separators=(',',':')); print(era,'packed',round(sum(os.path.getsize(f) for f in glob.glob(f'{dst}/*'))/1e6,1),'MB',flush=True)
