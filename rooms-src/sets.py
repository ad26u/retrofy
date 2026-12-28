# The walls and tables behind the shelf (the everyday view): one wall and one table top per era, by day and by night.
import sys,os; sys.path.insert(0,'/home/claude/room'); from kit import *; import rooms, random
rad=math.radians; H2=hexc
def gobo(src,look,kind,f=.45):
    p=Vector(src); q=Vector(look); h=empty(p.lerp(q,f)); h.rotation_euler=(q-p).to_track_quat('-Z','Y').to_euler(); d=mat('gobo',color=(.01,.01,.01),rough=.9)
    if kind=='blind':
        for i in range(-14,15): card(260,3.4,d,at=(0,i*7.4,0),parent=h)
        for x in (-62,0,62): card(4,240,d,at=(x,0,.1),parent=h)
    if kind=='window':
        for x in (-60,0,60): card(5,260,d,at=(x,0,0),parent=h)
        for y in (-48,14,76): card(260,5,d,at=(0,y,0),parent=h)
        for x in(-190,190): card(260,400,d,at=(x,0,0),parent=h)
    if kind=='leaf':
        random.seed(4)
        for i in range(70):
            o=disc(0,random.uniform(7,14),d,n=24,at=(random.uniform(-40,170),random.uniform(-40,110),random.uniform(-12,12)),rot=(random.uniform(-.6,.6),random.uniform(-.6,.6),random.uniform(0,3)),parent=h); o.scale=(1,.34,1)
def unseen():
    for o in D.objects:
        if o.type=='MESH' and o.data.materials and o.data.materials[0] and o.data.materials[0].name.startswith('gobo'): o.visible_camera=False; o.visible_glossy=False
def neon(x,z,r,c,k,cam):
    bpy.ops.mesh.primitive_torus_add(major_radius=r*U,minor_radius=.11,major_segments=160,location=(x*U,-.4,z*U),rotation=(rad(90),0,0)); C.object.data.materials.append(emitter('n',c,k,cam)); C.object.data.shade_smooth()
def scene(era,night):
    base({'vinyls':(.9,.85,.8),'y2k':(.8,.7,1),'aero':(.6,.85,1),'tokyo':(1,.95,.88),'ipod':(.95,.97,1)}[era] if not night else (.05,.07,.14),.5 if not night else .3)
    W=420
    plaster=lambda c,v,n=1.2: photo('wall','beige_wall_001',190,tint=c,hsv=(.5,.25,v),nor=n,radd=.12)[0]
    wood=None
    if era=='vinyls':
        wall=plaster(H2('#f0dcc0') ,1.6) if not night else plaster(H2('#d6b48e'),1.0); desk=photo('desk','black_walnut_veneer_02',120,tint=H2('#dca27a'),hsv=(.5,.95,1.75 if night else 1.05),rot=rad(90),rmul=.7,radd=.05,nor=.5,coat=.25,coatr=.25)[0]
        if not night: area((-330,-330,260),(-30,0,120),16,26000,(1,.9,.76),spread=rad(46)); gobo((-330,-330,260),(-30,0,120),'blind'); area((60,-380,260),(0,0,90),260,1500,(.95,.95,1))
        else: area((-150,-26,236),(-150,0,120),26,900,(1,.52,.22)); area((-330,-330,260),(40,0,120),14,7000,(.42,.58,1),spread=rad(46)); gobo((-330,-330,260),(40,0,120),'blind'); area((60,-380,200),(0,0,60),240,330,(1,.7,.46))
    if era=='y2k':
        wall=plaster(H2('#cfc0ff'),1.7,.4) if not night else plaster(H2('#9a86ee'),1.15,.4); desk=mat('desk',color=H2('#dcd2f6'),rough=.16,coat=1,coatr=.05)
        if not night: area((-280,-300,280),(-40,0,130),90,4200,(1,.93,.98)); area((260,-120,160),(120,0,110),90,1500,(.45,.85,1)); area((-260,-90,40),(-120,0,70),80,1300,(1,.45,.8)); area((0,-380,200),(0,0,70),260,900,(1,.95,1))
        else: neon(150,176,46,(.12,.55,1),30,8); area((-280,-60,120),(-120,0,100),80,1500,(.62,.2,1)); area((0,-10,-3),(0,0,60),700,1100,(1,.1,.6),size_y=5); area((0,-380,200),(0,0,60),260,420,(.8,.6,1))
    if era=='aero':
        wall=mat('wall',rough=.5); n=N(wall); tc=n.add('ShaderNodeTexCoord'); sx=n.add('ShaderNodeSeparateXYZ',{0:tc.outputs['Object']}); r=n.add('ShaderNodeValToRGB',{0:n.add('ShaderNodeMapRange',{0:sx.outputs[1],1:4,2:24}).outputs[0]}); r.color_ramp.elements[0].color=(.50,.82,.93,1); r.color_ramp.elements[1].color=(.10,.42,.82,1); n.to(r.outputs[0],'Base Color'); desk=mat('desk',color=(.88,.92,.95),rough=.1,coat=1,coatr=.03)
        if not night: area((-330,-300,330),(-20,0,130),14,24000,(1,.96,.86),spread=rad(50)); gobo((-330,-300,330),(-20,0,130),'leaf'); area((40,-380,260),(0,0,90),260,1500,(.85,.96,1)); area((0,-20,-3),(0,0,40),700,300,(.35,1,.7),size_y=6)
        else: area((-40,-60,230),(-40,0,130),120,620,(.2,.62,1)); area((0,-14,-3),(0,0,50),700,900,(.12,1,.72),size_y=6); area((0,-380,200),(0,0,60),260,300,(.5,.78,1))
    if era=='tokyo':
        desk=photo('desk','oak_veneer_01',120,tint=H2('#f0c494'),rmul=.65,nor=.5,hsv=(.5,1,1.15),coat=.3,coatr=.2)[0]
        if not night:
            wall=plaster(H2('#fbf1e0'),1.75); area((-340,-300,280),(10,0,120),13,24000,(1,.90,.74),spread=rad(46)); gobo((-340,-300,280),(10,0,120),'window'); area((60,-380,260),(0,0,90),260,1500,(.95,.97,1))
        else: wall=None; area((-60,-300,160),(0,0,10),160,700,(1,.68,.42)); area((-150,-40,150),(-150,-20,0),40,300,(1,.45,.18))
    if era=='ipod':
        wall=plaster(H2('#f6f6f6'),1.75,.8) if not night else plaster(H2('#b8bcc6'),.8,.8); desk=photo('desk','white_oak_veneer',130,hsv=(.5,.6,1.55),rmul=.75,nor=.5,coat=.1,coatr=.3)[0]
        if not night: area((-340,-300,300),(0,0,120),15,24000,(1,.95,.88),spread=rad(46)); gobo((-340,-300,300),(0,0,120),'window'); area((60,-380,260),(0,0,90),260,1500,(.94,.97,1))
        else: area((-90,-60,260),(-90,0,90),30,1300,(1,.94,.86)); area((0,-380,220),(0,0,60),260,360,(.8,.88,1))
    if wall: Wl=card(560,340,wall,at=(0,0,150),rot=(rad(90),0,0))
    else:   # the window, and the city in the rain
        rooms.city(); ct=mat('city',color=(0,0,0)); n=N(ct); n.to(n.add('ShaderNodeTexImage',image=img(T+'city.png')).outputs[0],'Emission Color'); n.b.inputs['Emission Strength'].default_value=1.0; card(1000,500,ct,at=(0,420,190),rot=(rad(90),0,0))
        g=mat('fog',color=(.86,.92,1),rough=.46,trans=1,ior=1.12); n=N(g); uv=n.add('ShaderNodeTexCoord').outputs['UV']; t=lambda f:n.add('ShaderNodeTexImage',{'Vector':uv},image=img(T+f,True)).outputs[0]
        n.to(n.add('ShaderNodeMapRange',{0:t('clear.png'),1:0,2:1,3:.46,4:.05}).outputs[0],'Roughness'); n.to(n.add('ShaderNodeBump',{'Strength':.5,'Distance':.02,'Height':t('drops.png')}).outputs[0],'Normal'); card(480,260,g,at=(0,0,130),rot=(rad(90),0,0))
        fr=mat('fr',color=(.02,.02,.022),rough=.4,metal=.5)
        for x in (-70,85): slab(7,8,300,fr,.3,.3,at=(x,0,-20))
    unseen()
    slab(700,170,5,desk,.6,.6,at=(0,-88,-5))
def go(era,night,w,spp,out):
    scene(era,night); s=C.scene; ex=.35 if not night else .15; look='AgX - Base Contrast' if not night else 'AgX - Medium High Contrast'
    if era=='aero' and not night: ex=-.25
    tag=f'{out}/{era}-{"night" if night else "day"}'
    ds=[o for o in D.objects if o.name.startswith('slab') and o.location.z<0 and o.dimensions.x>60]
    camera((0,-560,128),(0,0,118),50); [setattr(o,'visible_camera',False) for o in ds]
    render(tag+'-wall.png',w,round(w*.56),spp,exposure=ex,look=look)
    # the table top alone, seen from a little above; what is behind it stays clear
    [setattr(o,'visible_camera',True) for o in ds]; s.render.film_transparent=True; s.render.image_settings.color_mode='RGBA'
    for o in D.objects:
        if o.type=='MESH' and o not in ds: o.visible_camera=False
    c=C.scene.camera; c.data.lens=62; c.location=(0,-39.0,17.5); c.rotation_euler=(Vector((0,-10,0))-Vector((0,-39.0,17.5))).to_track_quat('-Z','Y').to_euler(); c.data.shift_y=.0
    r=s.render; r.image_settings.color_mode='RGBA'; render(tag+'-table.png',w,round(w*.30),spp,exposure=ex,look=look); s.render.film_transparent=False; print('SET',tag,flush=True)
a=sys.argv[1:]
for n in a[4].split(','):
    e,m=n.split('-'); p=f'{a[2]}/{n}-table.png'
    if not os.path.exists(p): go(e,m=='night',int(a[0]),int(a[1]),a[2])
