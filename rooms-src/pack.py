import sys,os,glob,json,shutil
from PIL import Image
src,era,q=sys.argv[1],sys.argv[2],int(sys.argv[3]); out=f'/home/claude/retrofy/src/renderer/rooms/{era}'; os.makedirs(out,exist_ok=True); n=0
for p in glob.glob(src+'/*.png'):
    o=f"{out}/{os.path.basename(p)[:-4]}.webp"; Image.open(p).convert('RGB').save(o,quality=q,method=4); n+=os.path.getsize(o)
shutil.copy(src+'/room.json',out); print(era,n//1000,'KB')
