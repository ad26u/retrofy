# blender -b --factory-startup -P bake2.py -- <room> <out> <what,..> [scale]     what: still swap arm loop light
# Every picture that already exists is skipped, so it can be stopped and started again at any time.
import sys,os,json,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import room2,themes; from room2 import kids; from kit import *; from bpy_extras.object_utils import world_to_camera_view as w2c
a=sys.argv[sys.argv.index('--')+1:]; era,OUT,what=a[0],os.path.abspath(a[1]),a[2].split(','); K=float(a[3]) if len(a)>3 else 1; QUICK=len(a)>3
R=themes.ALL[era](); sc=C.scene; r=sc.render; G=gpu(); cam=sc.camera; EX,LOOK=R.look
if not os.path.exists(f'{OUT}/off.png') and era!='aero' and not QUICK or not os.path.exists(f'{OUT}/depth.png'): what=['still']+what
sc.cycles.denoising_use_gpu=bool(G); r.use_persistent_data=True; os.makedirs(OUT,exist_ok=True); W=int(2560*K)//16*16; WC=int(1920*K)//16*16
if era=='tokyo':   # what is outside the window is drawn live; here it only gives light
    R.pane.hide_render=True; R.city.visible_camera=False; r.film_transparent=True
# ---------- what the song changes ----------
S=R.sleeves; covers=dict(now=S['now'][1],next=S['next'][1],new=S['new'][1],top=R.top); mats=[]
def own(o,i=0): m=o.data.materials[i]; m=m.copy(); o.data=o.data.copy(); o.data.materials[i]=m; return m
for o in covers.values(): mats.append(own(o))
for m in D.materials:
    if '_song' in m.name: mats.append(m)
    if m.node_tree and ('_live' in m.name or '_glow' in m.name) or m.name.split('.')[0] in ('scr','screen'): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0
def paper(v):
    for m in mats:
        i=m.node_tree.nodes['Principled BSDF'].inputs['Base Color']
        for l in list(i.links): m.node_tree.links.remove(l)
        i.default_value=(v,v,v,1)
# ---------- where things are, for the app (cm; x right, y up, z toward you) ----------
Z=Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1))); S1=Matrix.Diagonal((1/U,1/U,1/U,1))
app=lambda v:[round(v.x/U,3),round(v.z/U,3),round(-v.y/U,3)]
mat4=lambda M:[round(x,5) for row in (Z@S1@M@Z.inverted())[:3] for x in row]
quad=lambda o:[app(o.matrix_world@o.data.vertices[i].co) for i in range(4)]
OWN=Matrix.Scale(U,4) if era=='tokyo' else Matrix.Identity(4)   # the MiniDisc is modelled here, in this file's own units
def state(t):
    room2.pose(R,t); f=dict(q={k:quad(o) for k,o in covers.items()},a=None if R.a.hide_render else mat4(R.a.matrix_world@OWN)); f['b']=None if R.one or R.b.hide_render else mat4(R.b.matrix_world@OWN); return f
x,t,wd,y=R.words; h=wd/2.4; mw=cam.matrix_world
info=dict(cam=dict(pos=app(mw.translation),look=app(mw.translation+mw.to_quaternion()@Vector((0,0,-1))*10),hfov=math.degrees(cam.data.angle)),device=mat4(R.dev[0].matrix_world),words=[[x,t-h,-y],[x+wd,t-h,-y],[x+wd,t,-y],[x,t,-y]],rest=state(None),fps=60,len=R.len,size=[2560,1440])
# ---------- rendering ----------
def box(b): 
    r.use_border=r.use_crop_to_border=bool(b)
    if b: r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=b[0],b[2],1-b[3],1-b[1]
def shot(name,w,spp,b=None,v=None):
    p=f'{OUT}/{name}.png'
    if os.path.exists(p): return
    while os.path.exists(os.path.join(HERE,'PAUSE')): time.sleep(2)
    if v is not None: paper(v)
    box(b); render(p+'.part.png',w,w*9//16,max(4,int(spp*(K if QUICK else 1))),exposure=EX,look=LOOK); os.replace(p+'.part.png',p); print('SHOT',name,round(time.time()-T0,1),flush=True); time.sleep(.12)
T0=time.time(); H=lambda w:w*9//16
def snap(b,w):
    f=lambda v,n,up: max(0,min(1,(math.ceil if up else math.floor)(v*n/16)*16/n)); return [f(b[0],w,0),f(b[1],H(w),0),f(b[2],w,1),f(b[3],H(w),1)]
def seen(objs,pad):
    p=[w2c(sc,cam,o.matrix_world@Vector(c)) for o in objs if o.type=='MESH' for c in o.bound_box]; xs=[q.x for q in p]; ys=[1-q.y for q in p]; return [min(xs)-pad,min(ys)-pad*1.6,max(xs)+pad,max(ys)+pad*1.6]
N_=round(R.len*60); CROP=snap([0,0 if era in('vinyls','ipod') else .12,1,1],WC); info['swap']=dict(box=CROP,n=N_+1)
lamp=[o for o in D.objects if o.type=='LIGHT' and o.data.name.split('.')[0] in('bulb','lv')]; glow=[m for m in D.materials if m.name.split('.')[0] in('opal','ball','washi','wax','neon')]
if 'still' in what:
    room2.pose(R,None); shot('b',W,320,v=0); shot('w',W,320,v=.9)
    # how far everything is, so the room can lean with the mouse
    dm=mat('depth',color=(0,0,0)); n=N(dm); g=n.add('ShaderNodeCameraData'); k=n.add('ShaderNodeMath',{0:7.,1:g.outputs['View Z Depth']},operation='DIVIDE'); n.b.inputs['Base Color'].default_value=(0,0,0,1); n.b.inputs['Specular IOR Level'].default_value=0
    em=n.t.nodes.new('ShaderNodeEmission'); n.t.links.new(k.outputs[0],em.inputs[0]); n.t.links.new(em.outputs[0],next(q for q in n.t.nodes if q.type=='OUTPUT_MATERIAL').inputs['Surface'])
    if not os.path.exists(f'{OUT}/depth.png'):
        C.view_layer.material_override=dm; vt=sc.view_settings.view_transform; paper(0); box(None); r.film_transparent=False
        import kit; r.resolution_x,r.resolution_y=W//2,H(W)//2; sc.view_settings.view_transform='Raw'; sc.view_settings.look='None'; sc.view_settings.exposure=0; sc.cycles.samples=8; sc.cycles.use_denoising=False; f=cam.data.dof.use_dof; cam.data.dof.use_dof=False; r.filepath=f'{OUT}/depth.png'; bpy.ops.render.render(write_still=True)
        cam.data.dof.use_dof=f; sc.view_settings.view_transform=vt; sc.cycles.use_denoising=True; C.view_layer.material_override=None; r.film_transparent=era=='tokyo'
    # the same room with its lamp off
    if lamp or glow:
        keep=[(l,l.data.energy) for l in lamp]; links=[]
        for l,_ in keep: l.data.energy=0
        for m in glow:
            b=m.node_tree.nodes['Principled BSDF']; i=b.inputs['Emission Color']; ls=[(l.from_socket,l.to_socket) for l in b.inputs['Emission Strength'].links]; links.append((m,i.default_value[:],ls,[(l.from_socket,l.to_socket) for l in i.links]))
            for l in list(i.links): m.node_tree.links.remove(l)
            i.default_value=(0,0,0,1)
            if m.name.split('.')[0]!='opal': b.inputs['Base Color'].default_value=(.8,.76,.7,1) if m.name[:3] in('bal','was') else (.45,.12,.2,1)
        shot('off',W,320,v=0); shot('offw',W,320,v=.9); info['off']=True
        for l,e in keep: l.data.energy=e
        for m,c,_,cl in links:
            i=m.node_tree.nodes['Principled BSDF'].inputs['Emission Color']; i.default_value=c; [m.node_tree.links.new(x,y) for x,y in cl]
step=1 if not QUICK else 12
if 'top' in what: what.append('swap'); OLD=os.path.join(OUT,'low'); os.makedirs(OLD,exist_ok=True); [os.replace(f'{OUT}/s{i:03d}{k}.png',f'{OLD}/s{i:03d}{k}.png') for i in range(98,165) for k in 'bw' if os.path.exists(f'{OUT}/s{i:03d}{k}.png') and not os.path.exists(f'{OLD}/s{i:03d}{k}.png')]   # the record rises out of the first cut
if 'swap' in what:
    fr=[]; 
    for i in range(N_+1): fr.append(state(i/60))
    json.dump(fr,open(f'{OUT}/swap.json','w'),separators=(',',':'))
    for i in [i for i in range(0,N_+1,step) if 'top' not in what or 98<=i<=164]: room2.pose(R,i/60); shot(f's{i:03d}b',WC,48,CROP,0); shot(f's{i:03d}w',WC,48,CROP,.9)
if era=='vinyls':
    sw,li=room2.part(R,'part_swing'),room2.part(R,'part_lift'); YAW=[.03-1.446*i/99 for i in range(100)]; LIFT=[-.06,-.033,-.006,.0205]; bs=[]
    for y_ in YAW[::9]: sw.rotation_euler.z=y_; C.view_layer.update(); bs.append(seen(kids(sw),.02))
    b=snap([min(q[0] for q in bs),min(q[1] for q in bs),max(q[2] for q in bs),max(q[3] for q in bs)],W); info['arm']=dict(box=b,yaw=[.03,-1.416,100],lift=LIFT)
    if 'arm' in what:
        room2.pose(R,None)
        for i in range(0,100,step*2 if QUICK else 1):
            for j in range(4):
                if QUICK and j not in(0,3): continue
                sw.rotation_euler.z=YAW[i]; li.rotation_euler.x=LIFT[j]; C.view_layer.update(); shot(f'a{i:03d}{j}b',W,64,b,0); shot(f'a{i:03d}{j}w',W,48,b,.9)
        sw.rotation_euler.z=.03; li.rotation_euler.x=-.06
if era=='y2k':   # the lava lamp, going round in twelve seconds
    lb=next(o for o in D.objects if o.name.startswith('wax')); tops=[w2c(sc,cam,Vector((7+x_,2.8,z_))) for x_ in(-.62,.62) for z_ in(.2,3.6)]; b=snap([min(q.x for q in tops)-.01,1-max(q.y for q in tops)-.01,max(q.x for q in tops)+.01,1-min(q.y for q in tops)+.01],W); info['loop']=dict(box=b,n=288,fps=24)
    if 'loop' in what:
        room2.pose(R,None); home=[(e.co[:],e.radius) for e in R.blobs]
        for i in range(0,288,step*3 if QUICK else 1):
            u=i/288*2*math.pi
            for k,(e,(c,rr)) in enumerate(zip(R.blobs,home)):
                if k in(1,2,3,4): z_=20+ (6.4+k*.5)*(math.sin(u*(1 if k%2 else -1)+k*1.9)-math.sin(k*1.9))*.5+(c[2]/U-20); z_=max(13,min(27.4,z_)); e.co=((c[0]/U+.5*(math.sin(u*2+k)-math.sin(k)))*U,0,z_*U); e.radius=rr*(1+.10*(math.sin(u*2+k*2)-math.sin(k*2)))
            C.view_layer.update(); shot(f'l{i:03d}',W,48,b,0)
        for e,(c,rr) in zip(R.blobs,home): e.co=c; e.radius=rr
if hasattr(R,'sway'):   # the light on the wall, moving a little
    info['light']=dict(n=120,fps=12)
    if 'light' in what:
        room2.pose(R,None)
        for i in range(0,120,step*2 if QUICK else 1): R.sway(i/120*2*math.pi); C.view_layer.update(); shot(f'h{i:03d}',int(640*(1 if not QUICK else .5))//16*16,160,None,.9)   # white covers, so the light on them moves too
        R.sway(0)
json.dump(info,open(f'{OUT}/room.json','w'),separators=(',',':')); print('DONE',era,what,round(time.time()-T0),flush=True)
