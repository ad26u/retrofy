# Workshop for the rooms: everything is given in cm; 1 Blender unit = 10 cm.
import bpy, bmesh, math, os
from mathutils import Vector, Matrix, Euler
HERE=os.path.dirname(os.path.abspath(__file__)); T=HERE.replace('\\','/')+'/tex/'; U=.1; TAU=math.tau
D=bpy.data; C=bpy.context
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=C.scene; s.render.engine='CYCLES'; w=D.worlds.new('w'); s.world=w; w.use_nodes=True; return s
def link(o,parent=None):
    C.scene.collection.objects.link(o)
    if parent: o.parent=parent
    return o
def empty(at=(0,0,0),rot=(0,0,0),parent=None):
    o=D.objects.new('g',None); o.location=[a*U for a in at]; o.rotation_euler=rot; return link(o,parent)
def mesh(bm,name,mat,at=(0,0,0),rot=(0,0,0),parent=None,smooth=35):
    me=D.meshes.new(name); bm.to_mesh(me); bm.free(); o=D.objects.new(name,me); link(o,parent)
    if mat: me.materials.append(mat)
    o.location=[a*U for a in at]; o.rotation_euler=rot
    if smooth: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(smooth))
    return o
def lathe(pts,mat,n=128,uv=False,**k):
    bm=bmesh.new(); rings=[]
    for r,z in pts:
        rings.append([bm.verts.new((r*U*math.cos(a),r*U*math.sin(a),z*U)) for a in (i/n*TAU for i in range(n))] if r>1e-5 else [bm.verts.new((0,0,z*U))])
    for a,b in zip(rings,rings[1:]):
        for i in range(n):
            j=(i+1)%n
            f=[a[i%len(a)],a[j%len(a)],b[j%len(b)],b[i%len(b)]]; f=list(dict.fromkeys(f))
            if len(f)>2: bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    return mesh(bm,'lathe',mat,**k)
def slab(w,d,h,mat,r=1,b=.15,seg=5,**k):
    """rounded box standing on z=0: r plan corner radius, b edge bevel. UVs in cm across the top, wrapping the sides."""
    bm=bmesh.new(); r=min(r,w/2-.001,d/2-.001); vs=[]
    def ring(ins,z):
        o=[]; rr=max(r-ins,.001)
        for cx,cy,a0 in ((w/2-r,d/2-r,0),(-w/2+r,d/2-r,90),(-w/2+r,-d/2+r,180),(w/2-r,-d/2+r,270)):
            for i in range(9):
                a=math.radians(a0+i*90/8); o.append(bm.verts.new(((cx+rr*math.cos(a))*U,(cy+rr*math.sin(a))*U,z*U)))
        return o
    prof=[(b*(1-math.sin(a)),b*(1-math.cos(a))) for a in (i/seg*math.pi/2 for i in range(seg+1))]
    rs=[ring(i,z) for i,z in prof]+[ring(i,h-z) for i,z in reversed(prof)]
    for a,c in zip(rs,rs[1:]):
        for i in range(len(a)): j=(i+1)%len(a); bm.faces.new((a[i],a[j],c[j],c[i]))
    bm.faces.new(list(reversed(rs[0]))); bm.faces.new(rs[-1])
    o=mesh(bm,'slab',mat,smooth=50,**k); return o
def disc(r0,r1,mat,n=256,**k):
    bm=bmesh.new(); uvl=bm.loops.layers.uv.new('UVMap')
    a=[bm.verts.new((r0*U*math.cos(i/n*TAU),r0*U*math.sin(i/n*TAU),0)) for i in range(n)] if r0 else None
    b=[bm.verts.new((r1*U*math.cos(i/n*TAU),r1*U*math.sin(i/n*TAU),0)) for i in range(n)]
    if a:
        for i in range(n): bm.faces.new((a[i],b[i],b[(i+1)%n],a[(i+1)%n]))
    else: bm.faces.new(b)
    for f in bm.faces:
        for l in f.loops: l[uvl].uv=(l.vert.co.x/(2*r1*U)+.5,l.vert.co.y/(2*r1*U)+.5)
    return mesh(bm,'disc',mat,**k)
def card(w,h,mat,**k):
    """a flat picture w x h lying on z=0, facing up, its bottom edge toward -y"""
    bm=bmesh.new(); uvl=bm.loops.layers.uv.new('UVMap')
    v=[bm.verts.new((x*w/2*U,y*h/2*U,0)) for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))]; f=bm.faces.new(v)
    for l,uv in zip(f.loops,((0,0),(1,0),(1,1),(0,1))): l[uvl].uv=uv
    return mesh(bm,'card',mat,smooth=0,**k)
def tube(pts,r,mat,at=(0,0,0),rot=(0,0,0),parent=None,kind='BEZIER'):
    c=D.curves.new('tube','CURVE'); c.dimensions='3D'; c.bevel_depth=r*U; c.bevel_resolution=8; c.resolution_u=24; c.use_fill_caps=True
    s=c.splines.new(kind)
    if kind=='BEZIER':
        s.bezier_points.add(len(pts)-1)
        for p,q in zip(s.bezier_points,pts): p.co=[a*U for a in q]; p.handle_left_type=p.handle_right_type='AUTO'
    o=D.objects.new('tube',c); c.materials.append(mat); o.location=[a*U for a in at]; o.rotation_euler=rot; return link(o,parent)
# ---------- materials ----------
def mat(name,**p):
    m=D.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; setp(b,**p); return m
def setp(b,**p):
    names=dict(color='Base Color',rough='Roughness',metal='Metallic',coat='Coat Weight',coatr='Coat Roughness',aniso='Anisotropic',arot='Anisotropic Rotation',emit='Emission Color',power='Emission Strength',trans='Transmission Weight',ior='IOR',sheen='Sheen Weight',sss='Subsurface Weight',spec='Specular IOR Level')
    for k,v in p.items():
        if isinstance(v,tuple) and len(v)==3: v=(*v,1)
        b.inputs[names[k]].default_value=v
def hexc(h):
    v=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v)
class N:
    def __init__(s,m): s.m=m; s.t=m.node_tree; s.n=s.t.nodes; s.l=s.t.links; s.b=s.n.get('Principled BSDF')
    def add(s,kind,ins={},**a):
        x=s.n.new(kind)
        for k,v in a.items(): setattr(x,k,v)
        for k,v in ins.items():
            if hasattr(v,'node'): s.l.new(v,x.inputs[k])
            else: x.inputs[k].default_value=v
        return x
    def to(s,out,inp): s.l.new(out,s.b.inputs[inp])
def img(path,data=False):
    i=D.images.load(path,check_existing=True)
    if data: i.colorspace_settings.name='Non-Color'
    return i
def photo(name,folder,size=100,rot=0,tint=None,hsv=(.5,1,1),rmul=1,radd=0,nor=1,axis='box',off=(0,0,0),**p):
    """a photographed material; `size` cm per repeat, mapped by object position"""
    m=mat(name,**p); n=N(m); tc=n.add('ShaderNodeTexCoord'); s=1/(size*U)
    mp=n.add('ShaderNodeMapping',{'Vector':tc.outputs['Object'],'Scale':(s,s,s),'Rotation':(0,0,rot) if not isinstance(rot,tuple) else rot,'Location':off})
    def t(f,data): return n.add('ShaderNodeTexImage',{'Vector':mp.outputs[0]},image=img(T+folder+'/'+f+'.jpg',data),projection='BOX',projection_blend=.05)
    c=n.add('ShaderNodeHueSaturation',{'Color':t('Diffuse',0).outputs[0],'Hue':hsv[0],'Saturation':hsv[1],'Value':hsv[2]}).outputs[0]
    if tint: c=n.add('ShaderNodeMix',{'Factor':1.0,6:c,7:(*tint,1)},data_type='RGBA',blend_type='MULTIPLY').outputs[2]
    n.to(c,'Base Color'); r=n.add('ShaderNodeMath',{0:t('Rough',1).outputs[0],1:rmul,2:radd},operation='MULTIPLY_ADD'); n.to(r.outputs[0],'Roughness')
    if nor: n.to(n.add('ShaderNodeNormalMap',{'Strength':nor,'Color':t('nor_gl',1).outputs[0]}).outputs[0],'Normal')
    return m,n,c
def picture(name,path,**p):
    m=mat(name,**p); n=N(m); n.to(n.add('ShaderNodeTexImage',image=img(path)).outputs[0],'Base Color'); return m
def smudge(m,lo,hi,scale=3):
    n=N(m); tc=n.add('ShaderNodeTexCoord'); x=n.add('ShaderNodeTexNoise',{'Vector':tc.outputs['Object'],'Scale':scale,'Detail':6,'Roughness':.6}); r=n.add('ShaderNodeMapRange',{0:x.outputs[0],1:.35,2:.7,3:lo,4:hi}); n.to(r.outputs[0],'Roughness'); return m
def gltf(folder,at,scale=1,rot=0,pick=None):
    before=set(D.objects); bpy.ops.import_scene.gltf(filepath=T+f'{folder}/{folder}.gltf'); new=[o for o in D.objects if o not in before]
    g=empty(at,(0,0,rot)); g.scale=(scale*10,)*3   # their metres -> our units
    for o in new:
        if not o.parent: o.parent=g
    return g,new
def area(at,look,size,power,color,shape='RECTANGLE',size_y=None,spread=None):
    l=D.lights.new('a','AREA'); l.energy=power; l.color=color; l.shape=shape; l.size=size*U; l.size_y=(size_y or size)*U
    if spread: l.spread=spread
    o=D.objects.new('a',l); o.visible_camera=False; o.visible_transmission=False; o.location=[a*U for a in at]; o.rotation_euler=(Vector(look)-Vector(at)).to_track_quat('-Z','Y').to_euler(); return link(o)
def camera(at,look,lens=50,f=None,focus=None,shift=(0,0)):
    c=D.cameras.new('c'); c.lens=lens; c.shift_x,c.shift_y=shift; o=D.objects.new('c',c); o.location=[a*U for a in at]; o.rotation_euler=(Vector(look)-Vector(at)).to_track_quat('-Z','Y').to_euler(); link(o); C.scene.camera=o
    if f: c.dof.use_dof=True; c.dof.aperture_fstop=f/10; c.dof.focus_distance=(Vector(focus)-Vector(at)).length*U
    return o
def render(path,w=960,h=540,spp=64,exposure=0,look='AgX - Medium High Contrast'):
    s=C.scene; r=s.render; r.resolution_x=w; r.resolution_y=h; r.resolution_percentage=100; r.filepath=path; c=s.cycles
    c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=8; c.diffuse_bounces=4; c.glossy_bounces=4; c.transmission_bounces=6; c.sample_clamp_indirect=6; c.caustics_reflective=c.caustics_refractive=False
    s.view_settings.view_transform='AgX'; s.view_settings.look=look; s.view_settings.exposure=exposure
    r.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True)
# ---------- the app's own players, brought over as models ----------
def device(glb,at,rot=0,over={},scale=1):
    before=set(D.objects); bpy.ops.import_scene.gltf(filepath=T+glb+'.glb'); new=[o for o in D.objects if o not in before]
    g=empty(at,(0,0,rot)); g.scale=(U*scale,)*3
    for o in new:
        if not o.parent: o.parent=g
    for o in list(new):
        if o.type!='MESH': continue
        for s in o.material_slots:
            k=s.material.name.split('_')[0] if s.material else ''
            if k not in over and k.startswith('bow'): k='bow'
            v=over.get(k)
            if v is None: continue
            if v=='hide': o.hide_render=True
            elif callable(v): v(s.material)
            else: s.material=v
    return g,new
def glass(name,color=(1,1,1),rough=0,ior=1.45,thin=True,tint=.0):
    """thin-walled clear plastic or glass: light passes straight, so it stays clean and quick"""
    m=D.materials.new(name); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); a=t.nodes.new
    o=a('ShaderNodeOutputMaterial'); mix=a('ShaderNodeMixShader'); fr=a('ShaderNodeFresnel'); ge=a('ShaderNodeNewGeometry'); mi=a('ShaderNodeMapRange'); mi.inputs[3].default_value=ior; mi.inputs[4].default_value=1/ior; t.links.new(ge.outputs['Backfacing'],mi.inputs[0]); t.links.new(mi.outputs[0],fr.inputs[0]); tr=a('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(*color,1)
    gl=a('ShaderNodeBsdfAnisotropic'); gl.inputs['Roughness'].default_value=max(rough,.02); L=t.links.new
    L(fr.outputs[0],mix.inputs[0]); L(tr.outputs[0],mix.inputs[1]); L(gl.outputs[0],mix.inputs[2])
    if tint:   # a little body colour, like dyed plastic
        df=a('ShaderNodeBsdfTranslucent'); df.inputs[0].default_value=(*[c**.5 for c in color],1); m2=a('ShaderNodeMixShader'); m2.inputs[0].default_value=tint; L(tr.outputs[0],m2.inputs[1]); L(df.outputs[0],m2.inputs[2]); L(m2.outputs[0],mix.inputs[1])
    L(mix.outputs[0],o.inputs[0]); return m
def solid_glass(name,color=(1,1,1),rough=0,ior=1.45): return mat(name,color=color,rough=rough,trans=1,ior=ior)
def emitter(name,color,power,cam=None):
    m=mat(name,color=(0,0,0),rough=.4,emit=color,power=power)
    if cam is not None:
        n=N(m); lp=n.add('ShaderNodeLightPath'); n.to(n.add('ShaderNodeMapRange',{0:lp.outputs[0],1:0,2:1,3:power,4:cam}).outputs[0],'Emission Strength')
    return m
def screen(k=2.):
    def f(m):
        b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Strength'].default_value=k
    return f
def rainbow(name='rain',power=.55):
    """a disc: metal whose colour runs through the spectrum with the angle round the centre"""
    m=mat(name,metal=1,rough=.16,aniso=.7); n=N(m); tc=n.add('ShaderNodeTexCoord'); g=n.add('ShaderNodeTexGradient',{'Vector':tc.outputs['Object']},gradient_type='RADIAL')
    w=n.add('ShaderNodeMath',{0:g.outputs[0],1:12.566},operation='MULTIPLY'); s=n.add('ShaderNodeMath',{0:w.outputs[0]},operation='SINE'); p=n.add('ShaderNodeMapRange',{0:s.outputs[0],1:.55,2:1,3:0,4:power})
    h=n.add('ShaderNodeMath',{0:g.outputs[0],1:9.},operation='MULTIPLY'); f=n.add('ShaderNodeMath',{0:h.outputs[0]},operation='FRACT'); c=n.add('ShaderNodeCombineColor',{0:f.outputs[0],1:p.outputs[0],2:.9},mode='HSV'); n.to(c.outputs[0],'Base Color'); return m
def words_uv(n,vec,x,top,width,file):
    """the lyric sheet placed at x, top (cm, in the object's own plane); returns its texture node"""
    h=width*1000/2400; mp=n.add('ShaderNodeMapping',{'Vector':vec,'Location':(-x/width,-(top-h)/h,0),'Scale':(1/(width*U),1/(h*U),1)})
    return n.add('ShaderNodeTexImage',{'Vector':mp.outputs[0]},image=img(T+file,True),extension='CLIP')
def case(cover,w,h,d,parent,at=(0,0,0),rot=0,spine=(.8,.8,.8),clear=None):
    """a clear case lying down, its cover facing up"""
    q=empty(at,(0,0,rot),parent=parent); slab(w-.5,h-.5,d-.16,mat('spine',color=spine,rough=.4),.1,.04,at=(0,0,.08),parent=q); card(w-.7,h-.7,picture('case',T+cover+'.jpg',rough=.45),at=(0,0,d-.075),parent=q)
    if clear: slab(w,h,d,clear,.25,.09,at=(0,0,0),parent=q)
    return q
def base(world=(0,0,0),power=0):
    s=reset(); b=s.world.node_tree.nodes['Background']; b.inputs[0].default_value=(*world,1); b.inputs[1].default_value=power; return s
def gpu():
    """use the graphics card if there is one"""
    p=C.preferences.addons['cycles'].preferences
    for kind in ('HIP','OPTIX','CUDA','METAL'):
        try: p.compute_device_type=kind
        except Exception: continue
        p.get_devices(); on=[d for d in p.devices if d.type==kind]
        if on:
            for d in p.devices: d.use=d.type==kind
            if hasattr(p,'use_hiprt'): p.use_hiprt=True
            C.scene.cycles.device='GPU'; return [d.name for d in on]
    return None
