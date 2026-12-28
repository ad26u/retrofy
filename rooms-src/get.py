import json,sys,os,urllib.request
H={'User-Agent':'retrofy-room/1.0'}
def j(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=H)))
def dl(u,p):
    if os.path.exists(p): return
    os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers=H)).read())
kind,res,*names=sys.argv[1:]
for n in names:
    f=j(f'https://api.polyhaven.com/files/{n}')
    if kind=='tex':
        for m in ('Diffuse','Rough','nor_gl'):
            if m in f: dl(f[m][res]['jpg']['url'],f'tex/{n}/{m}.jpg')
        print(n,[k for k in f][:12])
    if kind=='model':
        g=f['gltf'][res]['gltf']; dl(g['url'],f'tex/{n}/{n}.gltf')
        for p,i in g['include'].items(): dl(i['url'],f'tex/{n}/{p}')
        print(n,'ok')
    if kind=='thumb': dl(f'https://cdn.polyhaven.com/asset_img/thumbs/{n}.png?height=256',f'tex/th/{n}.png')
