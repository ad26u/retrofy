# invented covers and the words on the wall
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np, math, random
def F(s,b=False,i=False):
    import glob
    c=[f for f in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True)+glob.glob('/usr/share/fonts/**/*.otf',recursive=True)]
    want=['Lora-Italic' if i else 'Lora-Variable','Lora','EBGaramond','CrimsonPro','LiberationSerif-Italic' if i else 'LiberationSerif-Regular','DejaVuSerif']
    for w in want:
        for f in c:
            if w in f: return ImageFont.truetype(f,s)
def grain(im,a=9):
    x=np.asarray(im).astype(float); n=np.random.default_rng(3).normal(0,a,x.shape[:2])[...,None]; return Image.fromarray(np.clip(x+n,0,255).astype('uint8'))
S=1400
def grad(a,b):
    t=np.linspace(0,1,S)[:,None,None]; return Image.fromarray((np.array(a)*(1-t)+np.array(b)*t).repeat(S,1).astype('uint8'))
# 1 main: night dunes and a low sun
im=grad((24,34,58),(214,104,58)); d=ImageDraw.Draw(im)
g=Image.new('L',(S,S),0); ImageDraw.Draw(g).ellipse([430,360,970,900],fill=255)
im.paste((255,196,120),mask=g.filter(ImageFilter.GaussianBlur(60)).point(lambda v:v*.45)); im.paste((250,214,150),mask=g)
for k,(y,c) in enumerate([(760,(150,62,44)),(900,(104,40,40)),(1060,(58,26,36)),(1220,(26,16,28))]):
    p=[(x,y+70*math.sin(x/260+k*1.9)+34*math.sin(x/110+k)) for x in range(0,S+1,10)]; d.polygon(p+[(S,S),(0,S)],fill=c)
d.text((80,70),'Layl',font=F(190),fill=(250,232,204)); d.text((90,290),'SLOW SIGNALS',font=F(46),fill=(250,232,204))
grain(im).save('tex/c0.png')
im=grad((226,214,190),(214,196,166)); d=ImageDraw.Draw(im)
for i in range(9): d.arc([200+i*55,250+i*55,1200-i*55,1250-i*55],180,360,fill=(40,74,66) if i%2 else (196,84,48),width=30)
d.text((90,80),'Quarter Moon Club',font=F(110),fill=(40,40,36)); grain(im).save('tex/c1.png')
im=grad((18,58,62),(10,24,30)); d=ImageDraw.Draw(im); random.seed(4)
for i in range(60): x=random.randint(0,S); d.line([x,0,x-300,S],fill=(30+i,110+i,104+i),width=random.randint(1,8))
d.text((90,1180),'After Rain',font=F(150,i=True),fill=(222,236,220)); grain(im).save('tex/c2.png')
im=grad((190,60,44),(150,36,34)); d=ImageDraw.Draw(im); d.ellipse([260,300,1140,1180],fill=(240,206,160)); d.rectangle([260,740,1140,1180],fill=(150,36,34)); d.text((90,80),'MIRAGE',font=F(170),fill=(244,220,186)); grain(im).save('tex/c3.png')
# words on the wall: sung dark, the rest still faint
W,H=2400,1000; m=Image.new('L',(W,H),0); f=F(210)
lines=[('the city hums',1,3),('in amber light',1,2),('and we stay up',0,0)]
for r,(t,on,n) in enumerate(lines):
    x=20
    for i,w in enumerate(t.split()):
        a=235 if (r==0 or (r==1 and i<1)) else (120 if r==1 and i==1 else (52 if r==1 else 26))
        l=Image.new('L',(W,H),0); ImageDraw.Draw(l).text((x,20+r*290),w,font=f,fill=a)
        if a<100: l=l.filter(ImageFilter.GaussianBlur(3 if a>40 else 6))
        m=Image.fromarray(np.maximum(np.asarray(m),np.asarray(l))); x+=f.getlength(w+' ')
m.save('tex/words.png'); print(f.getname())
