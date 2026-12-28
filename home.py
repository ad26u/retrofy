# The everyday view: the same rooms as in themes.py, seen from in front of the shelf. blender -b -P home.py -- <era-day|night,..> <out> <width> <spp> [what]
# wall: wall, board and lamp, seen exactly as the app's shelf camera sees them; desk: the table top below; env: the light where the songs stand
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from room2 import *; import rooms
VX,VZ0,VZ1=112,-56,72      # what the picture covers, in the plane through the middle of the shelf (cm; board top = 0)
def blind(at,to,w,power,color,spread=54,n=16,gap=5.4,sl=3.0): return sun(at,to,w,power,color,[(0,i*gap,230,sl) for i in range(-n,n+1)]+[(x,0,3,220) for x in (-78,-26,26,78)],spread)
def board(m,h=4.2,r=.7): return slab(420,40,h,m,r,.5 if r>.5 else .2,at=(0,9,-h))
def lampshade(x,z,power,brass,cord=True):   # the room's own lamp, hung here from the ceiling
    gl=mat('opal',color=(1,.9,.75),rough=.3,coat=.6,coatr=.08); n=N(gl); lpz=n.add('ShaderNodeLightPath'); em=n.add('ShaderNodeMapRange',{0:lpz.outputs[0],1:0,2:1,3:30.,4:6.}); n.b.inputs['Emission Color'].default_value=(1,.50,.19,1); n.to(em.outputs[0],'Emission Strength')
    g=empty((x,14,z)); r_=11; dome=[(r_*math.cos(t)**.8 if t<math.pi/2-.001 else 0,10*math.sin(t)) for t in (i/40*math.pi/2 for i in range(41))]; lathe([(r_-.6,.1),(r_-.1,-.25)]+dome,gl,parent=g,n=128); lathe([(0,0),(1.3,0),(1.0,1.6),(.25,2.4),(.18,90),(0,90)],brass,at=(0,0,9.8),parent=g,n=32)
    b=D.lights.new('bulb','POINT'); b.energy=power; b.color=(1,.56,.25); b.shadow_soft_size=.3; bo=D.objects.new('bulb',b); bo.location=(x*U,14*U,(z+2)*U); link(bo)
def desk_for(era):
    if era=='vinyls': return photo('desk','black_walnut_veneer_02',110,tint=H2('#d89a70'),hsv=(.5,1.15,1.5),rot=rad(0),rmul=.62,radd=.02,nor=.6,coat=.35,coatr=.22)[0]
    if era=='y2k': return photo('desk','black_walnut_veneer_02',110,tint=H2('#c9a0c8'),hsv=(.5,.7,1.3),rmul=.45,radd=.02,nor=.5,coat=.7,coatr=.1)[0]
    if era=='aero': return photo('desk','white_oak_veneer',120,hsv=(.5,.8,1.15),tint=H2('#f4d6b0'),rmul=.45,nor=.4,coat=.8,coatr=.06)[0]
    if era=='tokyo': return photo('desk','oak_veneer_01',110,hsv=(.5,1,1.0),tint=H2('#e8b27c'),rmul=.6,nor=.5,coat=.4,coatr=.15)[0]
    return photo('desk','white_oak_veneer',120,hsv=(.5,1.05,1.05),tint=H2('#f3c99c'),rmul=.6,nor=.5,coat=.3,coatr=.2)[0]
def under(p,c):   # a strip of light under the board, turned to the wall
    o=area((0,20,-7),(0,30,-24),360,p,c,size_y=2,spread=rad(170)); o.visible_camera=False; return o
def wall_of(m): return card(800,460,m,at=(0,30,20),rot=(rad(90),0,0))
def scene(era,night):
    """returns exposure"""
    d=.35 if night else 1
    front=lambda p,c: area((0,-210,90),(0,10,8),230,p,c)
    if era=='vinyls':
        base((.02,.028,.045),.4); desk=desk_for(era); brass=smudge(mat('lampbrass',color=H2('#c99548'),metal=1,rough=.25),.2,.34); wall_of(photo('wall','beige_wall_001',150,tint=H2('#efd6b4'),hsv=(.5,1,1.35),nor=1.5,radd=.1)[0]); board(desk,5,1.1); lampshade(55,38,120 if not night else 95,brass)
        blind((-230,-170,215),(-30,30,34),10,6400*d,(.62,.72,1.) if not night else (.42,.6,1.)); front(560*d,(1,.76,.54)); under(620,(1,.50,.20)); return .1
    if era=='y2k':
        base((.05,.02,.12),.45); desk=desk_for(era); brass=smudge(mat('lampbrass',color=H2('#c99548'),metal=1,rough=.25),.2,.34); wall_of(photo('wall','beige_wall_001',150,hsv=(.5,.0,1.1),tint=H2('#a78cf0'),nor=1.4,radd=.05)[0]); board(desk,3.4,.9)
        chrome=smudge(mat('chr',color=(.95,.94,.97),metal=1,rough=.05),.03,.09)
        bpy.ops.mesh.primitive_torus_add(major_radius=1.55,minor_radius=.042,major_segments=160,location=(4.6,2.8,3.6),rotation=(rad(90),0,0)); C.object.data.materials.append(emitter('neon',(1,.10,.52),34,7)); C.object.data.shade_smooth()
        under(760,(1,.12,.52))
        blind((-230,-170,215),(-30,30,34),10,5200*d,(.30,.50,1)); front(620*d,(1,.74,.92)); area((-190,-90,60),(-60,20,10),80,520*d,(.35,.5,1)); return .15
    if era=='aero':
        base((.20,.42,.80),.4); desk=desk_for(era); brass=smudge(mat('lampbrass',color=H2('#c99548'),metal=1,rough=.25),.2,.34); wall=mat('wall',color=(.5,.8,.9),rough=.55); n=N(wall); tc=n.add('ShaderNodeTexCoord'); sx=n.add('ShaderNodeSeparateXYZ',{0:tc.outputs['Object']}); r=n.add('ShaderNodeValToRGB',{0:n.add('ShaderNodeMapRange',{0:sx.outputs[1],1:-8,2:9}).outputs[0]}); r.color_ramp.elements[0].color=(.16,.50,.60,1); r.color_ramp.elements[1].color=(.03,.20,.46,1); n.to(r.outputs[0],'Base Color'); wall_of(wall)
        board(desk,3.4,1.2); a,b=(-240,-150,190),(6,30,30); h=sun(a,b,17,(13500 if not night else 2600),(1,.66,.33) if not night else (.35,.6,1),[],62,k=.55); random.seed(12); lf=mat('lf',color=(.02,.04,.01))
        for i in range(170): o=disc(0,random.uniform(4,10),lf,n=24,at=(random.uniform(-130,130),random.uniform(-90,110),random.uniform(-9,9)),rot=(random.uniform(-.5,.5),random.uniform(-.5,.5),random.uniform(0,3)),parent=h); o.scale=(1,.34,1); o.visible_camera=False
        under(520,(.25,.85,1)); front(520*d,(.70,.88,1)); 
        if night: area((60,20,80),(60,30,20),30,160,(.3,.85,1))
        return -.5 if not night else -.45
    if era=='ipod':
        base((.25,.3,.45),.35); desk=desk_for(era); brass=smudge(mat('lampbrass',color=H2('#c99548'),metal=1,rough=.25),.2,.34); wall_of(photo('wall','beige_wall_001',170,hsv=(.5,.45,1.25),tint=H2('#e6cfc0'),nor=1.3,radd=.1)[0]); board(desk,3,.9)
        ball=emitter('ball',(1,.62,.33),42 if not night else 30,3.6); g=empty((55,17,33)); lathe([(9.5*math.sin(t),9.5-9.5*math.cos(t)) for t in (i/60*math.pi for i in range(61))],ball,parent=g,n=128); lathe([(0,0),(1.4,0),(1.2,1.2),(.2,1.8),(.16,90),(0,90)],brass,at=(0,0,18.7),parent=g,n=32)
        sun((-240,-170,170),(-6,30,30),13,(7800 if not night else 1500),(1,.55,.24) if not night else (.42,.6,1),[(-26,0,4.4,260),(4,0,4.4,260),(34,0,4.4,260),(0,-20,300,4.4),(0,12,300,4.4),(-116,0,122,300),(126,0,122,300)],62); front(560*d,(.80,.84,1)); under(520,(1,.62,.36)); return -.35 if not night else .05
    if era=='tokyo':
        rooms.city(); base((.05,.07,.16),.4); desk=desk_for(era); brass=smudge(mat('lampbrass',color=H2('#c99548'),metal=1,rough=.25),.2,.34); ct=mat('city',color=(0,0,0)); n=N(ct); n.to(n.add('ShaderNodeTexImage',image=img(T+'city.png')).outputs[0],'Emission Color'); n.b.inputs['Emission Strength'].default_value=2.6; card(900,450,ct,at=(0,330,70),rot=(rad(90),0,0)).name='outside'
        fr=mat('fr',color=(.02,.02,.022),rough=.4,metal=.6)
        for x in (-92,34,160): slab(4.6,5,300,fr,.3,.2,at=(x,30,-130))
        board(desk,3.4,.5); paper=mat('washi',color=(1,.9,.75),rough=.9); n=N(paper); lp=n.add('ShaderNodeLightPath'); n.b.inputs['Emission Color'].default_value=(1,.42,.14,1); n.to(n.add('ShaderNodeMapRange',{0:lp.outputs[0],1:0,2:1,3:16.,4:3.4}).outputs[0],'Emission Strength'); rings=[]
        for k in range(0,15*6+1): z=k/90*24; u=z/24; r_=8.8*math.sin(math.pi*(.17+.66*u))**.7; rings.append((r_+.22*abs(math.sin(k/6*math.pi)),z))
        g=empty((58,16,30)); lathe(rings,paper,parent=g,n=128); blk=mat('lb2',color=(.012,.01,.01),rough=.3,coat=.5); lathe([(0,-1),(5,-1),(5.2,.6),(0,.6)],blk,parent=g); lathe([(0,23.6),(5.2,23.6),(5,25),(.16,25.4),(.14,90),(0,90)],blk,parent=g,n=48)
        under(420,(1,.55,.25)); area((30,-120,70),(20,0,0),70,420,(1,.62,.34)); front(900*d,(1,.80,.62)); area((-190,-110,110),(0,10,10),60,620*d,(.45,.62,1)); return .15 if not night else 0
def shot(p,w,h,spp,ex):
    if os.path.exists(p): return
    s=C.scene; s.render.resolution_percentage=100; render(p+'.part.png',w,h,spp,exposure=ex,look='AgX - Medium High Contrast'); os.replace(p+'.part.png',p); print('SHOT',p,flush=True)
def go(name,out,W,spp,what):
    era,m=name.split('-'); ex=scene(era,m=='night'); s=C.scene; G=gpu(); s.cycles.denoising_use_gpu=bool(G); s.render.use_persistent_data=True; os.makedirs(out,exist_ok=True); desk=D.materials['desk']
    if 'wall' in what:
        if era=='tokyo': D.objects['outside'].visible_camera=False; s.render.film_transparent=True
        camera((0,-150,25),(0,0,25),50); c=s.camera.data; c.sensor_fit='HORIZONTAL'; c.sensor_width=36; c.lens=36*150/(2*VX); c.shift_y=((VZ0+VZ1)/2-25)/(2*VX); c.dof.use_dof=False; shot(f'{out}/{name}-wall.png',W,round(W*(VZ1-VZ0)/(2*VX)),spp,ex)
    if era=='tokyo': D.objects['outside'].visible_camera=True; s.render.film_transparent=False
    if 'env' in what:   # all the light there is at the songs, as a panorama
        cd=D.cameras.new('pano'); o=D.objects.new('pano',cd); link(o); o.location=(0,-1.6,1.4); o.rotation_euler=(rad(90),0,0); cd.type='PANO'; cd.panorama_type='EQUIRECTANGULAR'; s.camera=o; ims=s.render.image_settings; f=ims.file_format; p=f'{out}/{name}-env.hdr'
        s.render.resolution_x,s.render.resolution_y=512,256; s.cycles.samples=max(64,spp); ims.file_format='HDR'; s.render.filepath=p; bpy.ops.render.render(write_still=True); ims.file_format=f; print('SHOT',p,flush=True)
    if 'desk' in what:   # the table under the shelf: only its top, everything else clear
        for o in D.objects:
            if o.type=='MESH': o.visible_camera=False
        t=slab(520,120,5,desk,.6,.5,at=(0,-52,-62)); t.name='table'; s.render.film_transparent=True
        camera((0,-262,-14),(0,-50,-57),62); s.camera.data.dof.use_dof=False; s.camera.data.lens=62; shot(f'{out}/{name}-desk.png',W,round(W*.24),spp,ex); s.render.film_transparent=False
a=sys.argv[sys.argv.index('--')+1:]
for n in a[0].split(','): go(n,os.path.abspath(a[1]),int(a[2]),int(a[3]),a[4] if len(a)>4 else 'wall,env,desk')
