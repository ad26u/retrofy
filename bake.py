# Renders everything the app needs for one room: the room with black covers and with white ones (so the app can lay any
# cover in the room's own light), its moving parts in each position, and where things are.
import sys,json,os; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import rooms; from kit import *; from bpy_extras.object_utils import world_to_camera_view as w2c
from PIL import Image
a=sys.argv[1:]; era=a[0]; W=int(a[1]); SPP=int(a[2]); OUT=a[3]; only=a[4].split(',') if len(a)>4 else None
os.makedirs(OUT,exist_ok=True); ex,look=getattr(rooms,era)(); sc=C.scene; DEVG,DOBJ=rooms.DEV; C.view_layer.update()
names={o.name.split('.')[0]:o for o in DOBJ}
part=lambda n: names.get('part_'+n)
def kids(o): r=[o]; [r.extend(kids(c)) for c in o.children]; return r
media=next(o for k,o in names.items() if k.startswith('media') and any(c.type=='MESH' for c in kids(o))) if era!='tokyo' else None
# ---------- what the song changes ----------
cv=next(o for o in D.objects if o.type=='MESH' and o.data.materials and o.data.materials[0].name.startswith('cv'))
cards=[o for o in D.objects if o.type=='MESH' and o.data.materials and o.data.materials[0] and o.data.materials[0].name.split('.')[0] in ('case','jc','s0','s1','s2','s3','s4','s5')]
near=[o for o in cards if o.matrix_world.translation.x> 3.5]
if era in('y2k',): near=[o for o in near if o.matrix_world.translation.x<6]
if era=='tokyo': near=[o for o in near if o.matrix_world.translation.x<5.6]
top=max(near,key=lambda o:o.matrix_world.translation.z)
top.data.materials[0]=top.data.materials[0].copy(); songs=[cv.data.materials[0],top.data.materials[0]]
songs+= [m for m in D.materials if '_song' in m.name]
if era=='aero':   # the printed face lies clear of the disc under it
    for o in DOBJ:
        if o.type=='MESH' and any(q.material and '_song' in q.material.name for q in o.material_slots): o.matrix_world=Matrix.Translation(o.matrix_world.to_3x3().normalized()@Vector((0,0,.012)))@o.matrix_world
    C.view_layer.update()
def paper(v):
    for m in songs:
        b=m.node_tree.nodes['Principled BSDF']; i=b.inputs['Base Color']
        for l in list(i.links): m.node_tree.links.remove(l)
        i.default_value=(v,v,v,1)
for m in D.materials:
    n=m.name.split('.')[0]
    if '_live' in m.name or '_glow' in m.name: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0
    if n in('hp','hb'): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=9
    if n=='ring': m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=3.5
def flat(v):
    Image.new('L',(8,8),v).save(T+f'flat{v}.png'); return img(T+f'flat{v}.png',True)
def words(v):
    for m in D.materials:
        if m.node_tree:
            for n in m.node_tree.nodes:
                if n.type=='TEX_IMAGE' and n.image and (n.image.name.startswith('w_') or n.image.name.startswith('words') or n.image.name.startswith('flat')): n.image=flat(v)
words(0)
# ---------- where things are, for the app (cm; x right, y up, z toward you) ----------
def app(v): return [v.x/U,v.z/U,-v.y/U]
cam=sc.camera; mw=cam.matrix_world
def quad(o):
    vs=[o.matrix_world@v.co for v in o.data.vertices]; return [app(v) for v in vs]
M=DEVG.matrix_world; Z=Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1)))   # Blender axes -> app axes
S1=Matrix.Diagonal((1/U,1/U,1/U,1)); dev=Z@S1@M@Z.inverted()
WX=dict(vinyls=(-59,58.5,50,42),y2k=(-62,59.5,56,44),ipod=(-66,59.5,54,44),tokyo=(-60,59.5,56,42),aero=None)[era]
if era=='aero':
    pane=next(o for o in D.objects if o.type=='MESH' and o.data.materials and o.data.materials[0].name.startswith('pane')); mm=pane.matrix_world; h=52/2.4
    wq=[app(mm@Vector((x*U,y*U,.8*U))) for x,y in ((-29,27-h),(23,27-h),(23,27),(-29,27))]
else:
    x,t,wd,y=WX; h=wd/2.4; wq=[[x,t-h,-y],[x+wd,t-h,-y],[x+wd,t,-y],[x,t,-y]]
info=dict(cam=dict(pos=app(mw.translation),look=app(mw.translation+mw.to_quaternion()@Vector((0,0,-1))*10),hfov=math.degrees(cam.data.angle)),device=[list(r) for r in dev],cover=quad(cv),next=quad(top),words=wq,size=[W,W*9//16],parts={})
# ---------- rendering ----------
r=sc.render; H=W*9//16
def box(objs,pad):
    xs=[];ys=[]
    for o in objs:
        if o.type!='MESH' or o.hide_render: continue
        for c in o.bound_box:
            p=w2c(sc,cam,o.matrix_world@Vector(c)); xs.append(p.x); ys.append(1-p.y)
    return [min(xs)-pad,min(ys)-pad*1.6,max(xs)+pad,max(ys)+pad*1.6]
def join(bs): return [min(b[0] for b in bs),min(b[1] for b in bs),max(b[2] for b in bs),max(b[3] for b in bs)]
def snap(b):   # to whole pixels at half size too
    f=lambda v,n,up: max(0,min(1,(math.ceil if up else math.floor)(v*n/8)*8/n)); return [f(b[0],W,0),f(b[1],H,0),f(b[2],W,1),f(b[3],H,1)]
def shot(name,b=None,half=False,spp=SPP):
    if only and not any(name.startswith(o) for o in only): return
    p=f'{OUT}/{name}.png'
    if os.path.exists(p): return
    w=W//2 if half else W; r.use_border=r.use_crop_to_border=bool(b)
    if b: r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=b[0],b[2],1-b[3],1-b[1]
    render(p,w,w*9//16,spp,exposure=ex,look=look); print('SHOT',name,flush=True)
r.use_persistent_data=True
paper(0); shot('b'); paper(.9); shot('w',half=True); paper(0)
def both(name,b,wh=True):
    paper(0); shot(name,b)
    if wh: paper(.9); shot(name+'w',b,half=True); paper(0)
def hide(o,on):
    for k in kids(o): k.hide_render=on
def pose(o,**e):
    o.rotation_mode='XYZ'; x=o.rotation_euler
    for k,v in e.items(): setattr(x,k,v)
    C.view_layer.update()
if era=='vinyls':
    sw,li=part('swing'),part('lift'); A0,A1=-.566,-1.416
    st=[(.03,-.06)]+[(.03+(A0-.03)*(i/6),-.06) for i in range(1,7)]+[(A0+(A1-A0)*i/9,.0205) for i in range(10)]
    bs=[]
    for y,u in st: pose(sw,z=y); pose(li,x=u); bs.append(box(kids(sw),.018))
    b=snap(join(bs)); info['parts']['arm']=dict(box=b,states=st)
    for i,(y,u) in enumerate(st): pose(sw,z=y); pose(li,x=u); both(f'arm{i}',b)
    pose(sw,z=.03); pose(li,x=-.06)
elif era=='y2k':
    door=part('door'); A=[0,.12,.24,.36,.48,.56]; hide(media,True); bs=[]
    for x in A: pose(door,x=x); bs.append(box(kids(door),.03))
    b=snap(join(bs)); info['parts']['lid']=dict(box=b,states=A)
    for i,x in enumerate(A): pose(door,x=x); both(f'lid{i}',b,False)
elif era=='aero':
    hi=part('hinge'); A=[-1.27*i/9 for i in range(10)]; hide(media,True); bs=[box(DOBJ,.03)]
    for x in A: pose(hi,x=x); bs.append(box(kids(hi),.035))
    b=snap(join(bs)); info['parts']['lid']=dict(box=b,states=A)
    for i,x in enumerate(A): pose(hi,x=x); both(f'lid{i}',b,False)
elif era=='ipod':
    b=snap(join([box(kids(media),.03),[.30,.42,.66,.90]])); hide(media,True); info['parts']['lid']=dict(box=b,states=[0]); both('lid0',b,False)
elif era=='tokyo':
    b=snap([.10,.02,.40,.36]); info['parts']['clear']=dict(box=b); words(255); both('clear',b,False); words(0)
if era=='vinyls':
    # the bare platter, the arm at home
    hide(media,False); mb=box(kids(media),.03); hide(media,True); b=snap(join([mb,info['parts']['arm']['box']])); info['parts']['empty']=dict(box=b); both('empty',b,False)
json.dump(info,open(f'{OUT}/room.json','w'),indent=1); print('DONE',era,info['parts'],flush=True)
