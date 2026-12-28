import sys,os,glob; import numpy as np; from PIL import Image; import shutil
src,dst=sys.argv[1:3]; os.makedirs(dst,exist_ok=True)
for p in sorted(glob.glob(src+'/*-wall.png')):
    n=os.path.basename(p)[:-9]; im=Image.open(p)
    if n.startswith('tokyo'):
        a=np.asarray(im.convert('RGBA'),np.float32); Image.fromarray(np.clip(a[...,:3]*a[...,3:]/255+.5,0,255).astype(np.uint8)).save(f'{dst}/{n}-wall.webp',quality=93,method=6); Image.fromarray(a[...,3].astype(np.uint8)).save(f'{dst}/{n}-cover.webp',lossless=True)
    else: im.convert('RGB').save(f'{dst}/{n}-wall.webp',quality=93,method=6)
    d=np.asarray(Image.open(f'{src}/{n}-desk.png').convert('RGB')); y=np.where(d.max((1,2))>6)[0]; Image.fromarray(d[y[0]+3:y[-1]-2]).save(f'{dst}/{n}-desk.webp',quality=92,method=6); shutil.copy(f'{src}/{n}-env.hdr',f'{dst}/{n}-env.hdr'); print(n,im.size,d[y[0]:y[-1]].shape,flush=True)
