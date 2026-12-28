from room2 import *
import rooms
def lampball(at,R_,power,color=(1,.62,.33)):
    b=empty(at); lathe([(0,0),(5,0),(5.2,.3),(5.2,1.6),(4.9,2),(0,2)],smudge(mat('lb',color=H2('#c99548'),metal=1,rough=.25),.2,.34),parent=b); lathe([(R_*math.sin(t),R_-R_*math.cos(t)) for t in (i/60*math.pi for i in range(61))],emitter("ball",color,power,3.6),at=(0,0,1.6),parent=b,n=128)
def twigs(R,a,b):   # a branch outside the window
    p,q=Vector(a),Vector(b); h=empty(p.lerp(q,.3)); h.rotation_euler=(q-p).to_track_quat('-Z','Y').to_euler(); random.seed(4); lf=mat('lf',color=(.02,.04,.01)); L=[]
    for i in range(26):
        o=disc(0,random.uniform(3,6),lf,n=20,at=(random.uniform(-10,75),random.uniform(12,60),random.uniform(-6,6)),rot=(random.uniform(-.6,.6),random.uniform(-.6,.6),random.uniform(0,3)),parent=h); o.scale=(1,.32,1); o.visible_camera=False; L.append((o,o.location[:],o.rotation_euler[:],random.uniform(0,6)))
    def sway(u):
        for o,l,q_,f in L: k=math.sin(u+f*.35)-math.sin(f*.35)+.4*(math.sin(2*u+f)-math.sin(f)); o.location=(l[0]+k*.35,l[1]+k*.1,l[2]); o.rotation_euler=(q_[0],q_[1],q_[2]+k*.1)
    R.sway=sway
def ipod():
    R=Room(); base((.25,.3,.45),.3)
    wall,_,_=photo('wall','beige_wall_001',170,hsv=(.5,.45,1.25),tint=H2('#e6cfc0'),nor=1.3,radd=.1); card(700,400,wall,at=(0,44,0),rot=(rad(90),0,0))
    desk,_,_=photo('desk','white_oak_veneer',120,hsv=(.5,1.05,1.05),tint=H2('#f3c99c'),rmul=.6,nor=.5,coat=.3,coatr=.2); slab(300,70,4,desk,.6,.4,at=(0,3,-4))
    white=mat('white',color=(.86,.86,.85),rough=.16,coat=1,coatr=.04); steel=smudge(mat('steel',color=(.93,.93,.94),metal=1,rough=.07),.05,.13)
    R.dev=device('dock',(3,8,0),rad(-7),{'m1':white,'m2':steel,'m4':emitter('led',(1,1,1),5),'m10':screen(1.5),'m9':mat('bez',color=(.006,.006,.007),rough=.05,coat=1),'m12':mat('wh',color=(.55,.57,.6),rough=.38)},1.36)
    media(R,part(R,'media0')); flying(R,[(0,-2,9),(1,-12,20)],2.6,P(0,0,0,-90)); R.axis=(0,1,0); R.far=27
    ew,_,_=photo('ledge','european_walnut_veneer_05',50,tint=H2('#c98f62'),nor=.4,rmul=.7,coat=.2); ledge(ew,-45,9,23,d=9); ledge(ew,-73,18,23,d=9)
    kd=dict(m=mat('paper',color=(.80,.80,.79),rough=.4,coat=.2,coatr=.2),w=17.5,h=25,th=5.2,cw=17.1,ch=24.6); cases(R,['i0b.jpg','i1b.jpg','i2b.jpg'],on(-45,9,25),on(-73,18,25),on(-116,18,25),(57,-10),-13,2,kd)
    R.meet=P(33,-17,26,66,0,-6); R.over=P(48,-12,27,26,0,-11); R.step=P(-57,2,17,78,0,7)
    gltf('potted_plant_04',(-59,32,0),.85,2.2); lampball((70,28,0),11,42)
    # the evening sun through a tall window
    sun((-230,-120,130),(4,34,34),13,6200,(1,.55,.24),[(-30,0,5,220),(12,0,5,220),(54,0,5,220),(0,-22,240,5),(0,26,240,5),(-105,0,100,260),(135,0,100,260)],62)
    twigs(R,(-230,-120,130),(4,34,34))
    area((-40,-190,120),(0,10,15),170,120,(.50,.64,1)); area((40,-120,30),(5,0,8),70,60,(1,.8,.6),size_y=18)
    area((-44,-60,92),(-36,18,18),12,70,(1,.9,.75),spread=rad(30)).visible_glossy=False
    camera((0,-192,62),(0,20,27),44,f=8,focus=(6,4,16)); R.look=(-.55,'AgX - Medium High Contrast'); R.words=(-57,69,62,44); rest(R); return R
def y2k():
    R=Room(); base((.05,.02,.12),.4)
    wall,_,_=photo('wall','beige_wall_001',150,hsv=(.5,.0,1.1),tint=H2('#a78cf0'),nor=1.4,radd=.05); card(700,400,wall,at=(0,44,0),rot=(rad(90),0,0))
    desk,_,_=photo('desk','black_walnut_veneer_02',110,tint=H2('#c9a0c8'),hsv=(.5,.7,1.3),rmul=.45,radd=.02,nor=.5,coat=.7,coatr=.1); slab(300,70,4,desk,.6,.5,at=(0,3,-4))
    jelly=glass('jelly',(.66,.36,1),.03,1.5,tint=.14); chrome=smudge(mat('chr',color=(.95,.94,.97),metal=1,rough=.05),.03,.09); clear=glass('clear',(.97,.95,1),.02)
    over={'m5':jelly,'m6':jelly,'m7':chrome,'m14':clear,'m15':glass('tape',(1,.30,.62),.04,1.5,tint=.3),'m17':glass('win',(.35,.2,.45),.03),'m9':emitter('hp',(1,.08,.5),9),'m12':emitter('hb',(.05,.6,1),9),'m35':mat('pk',color=(1,.05,.32),rough=.1,coat=1),'m37':mat('bl',color=(.02,.5,1),rough=.1,coat=1),'m44':mat('li',color=H2('#c9b2ff'),rough=.14,coat=1)}
    for i in range(20,35): over['m%d'%i]=(lambda i:(lambda m:(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].__setattr__('default_value',7 if i<30 else .05))))(i)
    R.dev=device('tapedeck',(4,12,0),rad(-7),over,1.42); L=D.lights.new('in','POINT'); L.energy=70; L.color=(.75,.35,1); L.shadow_soft_size=.6; o=D.objects.new('in',L); o.location=(.4,1.25,.7); link(o)
    media(R,part(R,'media0')); door=part(R,'part_door'); door.rotation_mode='XYZ'; R.open=lambda k: setattr(door.rotation_euler,'x',.56*k); flying(R,[(0,-6,4),(4,-12,14)],1.25,P(0,0,0,0,0,90)@P(0,0,0,-90)); R.axis=(0,0,1); R.far=11; R.hinge=112
    pinka=glass('pa',(1,.45,.8),.02,1.5,tint=.25); ledge(pinka,-41,-3,16,d=8.5); ledge(pinka,-64,5,16,d=8.5)
    kd=dict(m=mat('paper',color=(.10,.08,.16),rough=.2,coat=.6,coatr=.08),clear=glass('case',(.93,.90,1),.02,1.45,tint=.10),tray=mat('tray',color=(.07,.06,.10),rough=.25,coat=.5),hinge=True,w=13.2,h=19.8,th=2.7,cw=12.7,ch=19.3); cases(R,['y0b.jpg','y1b.jpg','y2b.jpg'],on(-41,-3,19.8),on(-64,5,19.8),on(-108,5,19.8),(56,-9),-62,5,kd)
    R.meet=P(37,-17,24,68,0,-8); R.over=P(48,-12,22,28,0,-34); R.step=P(-54,1,13,78,0,7)
    b=empty((71,28,0)); lathe([(0,0),(5.6,0),(5.6,.4),(3.2,6),(3.0,7.5),(4.3,10.2),(4.4,10.6),(0,10.6)],chrome,parent=b); lathe([(0,34),(2.2,34),(2.3,33.6),(2.9,29.5),(2.9,29.2),(0,29.2)],chrome,parent=b)
    lathe([(4.3,10.4),(4.9,13),(5,15.5),(4.5,20),(3.6,25.5),(2.85,29.4)],glass('lg',(.86,.62,1),.02),parent=b)
    R.wax=emitter('wax',(1,.10,.38),11,3.6); mb=D.metaballs.new('wax'); mb.resolution=.04; mb.render_resolution=.03; mo=D.objects.new('wax',mb); mb.materials.append(R.wax); link(mo,b); R.blobs=[]
    for x,z,r in ((0,12.2,5.2),(1.0,14,3.6),(-.9,18.3,3.3),(-.6,20.4,2.2),(.6,24.2,2.7),(0,28,2.6)): e=mb.elements.new(); e.co=(x*U,0,z*U); e.radius=r*U; R.blobs.append(e)
    L=D.lights.new('lv','POINT'); L.energy=150; L.color=(1,.16,.42); L.shadow_soft_size=.4; o=D.objects.new('lv',L); o.location=(7,2.2,1.9); link(o)
    bpy.ops.mesh.primitive_torus_add(major_radius=2.5,minor_radius=.05,major_segments=160,location=(4.2,4.2,4.6),rotation=(rad(90),0,0)); C.object.data.materials.append(emitter('neon',(1,.10,.52),34,7)); C.object.data.shade_smooth()
    sun((-200,-150,175),(-20,42,50),9,2600,(.22,.45,1),[(0,i*5.4,190,3) for i in range(-13,14)]+[(x,0,3,150) for x in (-52,0,52)],54)
    area((-52,-95,70),(-36,18,18),26,100,(1,.93,1),spread=rad(34)).visible_glossy=False; area((40,-160,120),(5,10,10),120,260,(1,.62,.86)); area((-60,-130,30),(10,0,6),80,120,(.5,.6,1),size_y=18); area((5,41,-3),(5,44.5,30),270,90,(1,.1,.5),size_y=3)
    gltf('potted_plant_04',(-55,30,0),.8,.6)
    camera((0,-192,62),(0,20,27),44,f=8,focus=(6,4,14)); R.look=(.1,'AgX - Medium High Contrast'); R.words=(-57,69,62,44); rest(R); return R
def aero():
    R=Room(); base((.20,.42,.80),.3)
    wall=mat('wall',color=(.5,.8,.9),rough=.55); n=N(wall); tc=n.add('ShaderNodeTexCoord'); sx=n.add('ShaderNodeSeparateXYZ',{0:tc.outputs['Object']}); r=n.add('ShaderNodeValToRGB',{0:n.add('ShaderNodeMapRange',{0:sx.outputs[1],1:0,2:8}).outputs[0]}); r.color_ramp.elements[0].color=(.16,.50,.60,1); r.color_ramp.elements[1].color=(.03,.20,.46,1); n.to(r.outputs[0],'Base Color'); card(700,400,wall,at=(0,46,0),rot=(rad(90),0,0))
    desk,_,_=photo('desk','white_oak_veneer',120,hsv=(.5,.8,1.15),tint=H2('#f4d6b0'),rmul=.45,nor=.4,coat=.8,coatr=.06); slab(300,72,4,desk,.8,.7,at=(0,4,-4))
    aqua=mat('aq',color=(.005,.22,.72),rough=.1,coat=1,coatr=.02); pearl=mat('pearl',color=(.86,.9,.93),rough=.16,coat=1,coatr=.03); chrome=mat('chr',color=(.95,.96,.97),metal=1,rough=.05); clear=glass('clear',(.97,.99,1),.01,1.5)
    R.dev=device('cdplayer',(8,4,0),rad(-10),{'m1':aqua,'m2':chrome,'m3':pearl,'m7':clear,'m8':glass('band',(.25,.68,1),.02,1.5,tint=.15),'m10':screen(2),'m16':clear,'m14':mat('cord',color=(.88,.88,.87),rough=.35),'bow':'hide','m15':rainbow('r1')},1.25)
    g=R.dev[0]; g.rotation_euler=(rad(24),0,rad(-10)); g.location=(.8,.6,.75); ac=glass('acr',(.86,.97,1),.02,1.5,tint=.12); slab(24,3,13,ac,1.4,.3,at=(8.6,19,0),rot=(0,0,rad(-10)))
    C.view_layer.update()
    for o in R.dev[1]:
        if o.type=='MESH' and any(q.material and '_song' in q.material.name for q in o.material_slots): o.matrix_world=Matrix.Translation(o.matrix_world.to_3x3().normalized()@Vector((0,0,.012)))@o.matrix_world
    media(R,part(R,'media0')); hi=part(R,'part_hinge'); hi.rotation_mode='XYZ'; R.open=lambda k: setattr(hi.rotation_euler,'x',-1.27*k); flying(R,[(0,-5,9),(2,-11,20)],.75,P(1.7,0,0)); R.axis=(0,0,1); R.far=14; R.hinge=118
    ledge(ac,-41,16,30,d=8); ledge(ac,-79,27,30,d=8)
    kd=dict(m=pearl,clear=glass('case',(.96,.99,1),.01,1.45,tint=.04),tray=mat('tray',color=(.78,.82,.85),rough=.3),hinge=True,w=33.6,h=30,th=2,cw=29.4,ch=29.2,cx=1.7); cases(R,['a0.jpg','a1.jpg','a2.jpg'],on(-41,16,30),on(-79,27,30),on(-132,27,30),(58,-4),-12,6,kd)
    R.meet=P(33,-15,31,66,0,-5); R.over=P(49,-10,25,28,0,-11); R.step=P(-58,4,22,78,0,7)
    v=empty((71,28,0)); q_=9; prof=[(0,0),(4.5,0)]+[(q_*math.sin(t),q_-q_*math.cos(t)) for t in (.55+i/40*1.95 for i in range(41))]; lathe(prof+[(p[0]-.35,p[1]) for p in reversed(prof[2:])]+[(0,.6)],solid_glass('bowl',(.95,1,1)),parent=v,n=128)
    lathe([(0,.8),(5,1),(7.7,4.5),(8.3,8),(7.9,10),(0,10.3)],mat('soil',color=(.05,.03,.015),rough=.95),parent=v); _,new=gltf('calathea_orbifolia_01',(71,28,9.8),1,.4)
    for i,o in enumerate([o for o in new if o.type=='MESH']):
        if i: o.hide_render=True
        else: o.location=(0,0,0); o.scale=[s*.7 for s in o.scale]
    # low sun through leaves
    a,b=(-220,-110,150),(4,34,28); h=sun(a,b,12,8200,(1,.62,.28),[],62,k=.55); random.seed(12); lf=mat('lf',color=(.02,.04,.01)); R.leaves=[]
    for i in range(80):
        o=disc(0,random.uniform(4,8),lf,n=24,at=(random.uniform(-110,110),random.uniform(-90,90),random.uniform(-9,9)),rot=(random.uniform(-.5,.5),random.uniform(-.5,.5),random.uniform(0,3)),parent=h); o.scale=(1,.34,1); o.visible_camera=False; R.leaves.append((o,o.location[:],o.rotation_euler[:],random.uniform(0,6)))
    def sway(u):
        for o,l,q,f in R.leaves: k=math.sin(u+f*.35)-math.sin(f*.35)+.4*(math.sin(2*u+f)-math.sin(f)); o.location=(l[0]+k*.42,l[1]+k*.12,l[2]); o.rotation_euler=(q[0],q[1],q[2]+k*.10)
    R.sway=sway
    area((60,-190,120),(0,10,10),170,110,(.40,.72,1)); area((-60,-130,30),(10,0,6),80,120,(.8,.95,1),size_y=18); area((5,43,-3),(5,46.5,30),270,70,(.2,.9,1),size_y=3); area((-44,-60,92),(-36,18,18),12,80,(1,.95,.88),spread=rad(30)).visible_glossy=False
    camera((0,-192,64),(0,20,26.5),44,f=8,focus=(6,2,12)); R.look=(-.6,'AgX - Medium High Contrast'); R.words=(-57,69,62,46); rest(R); return R
def tokyo():
    R=Room(); rooms.city(); base((.05,.07,.16),.35)
    ct=mat('city',color=(0,0,0)); n=N(ct); i=n.add('ShaderNodeTexImage',image=img(T+'city.png')); n.to(i.outputs[0],'Emission Color'); n.b.inputs['Emission Strength'].default_value=2.6; R.city=card(640,320,ct,at=(0,330,86),rot=(rad(90),0,0))
    # the window is clear here: rain, mist and what is seen through them are drawn live
    pane=glass('pane',(1,1,1),.0,1.2); R.pane=card(260,125,pane,at=(0,42,62),rot=(rad(90),0,0))
    fr=mat('fr',color=(.02,.02,.022),rough=.4,metal=.6)
    for x in (-128,30,128): slab(4.4,5,130,fr,.3,.2,at=(x,42,-2))
    slab(300,16,3.4,fr,.3,.2,at=(0,42,-3.6))
    desk,_,_=photo('desk','oak_veneer_01',110,hsv=(.5,1,1.0),tint=H2('#e8b27c'),rmul=.6,nor=.5,coat=.4,coatr=.15); slab(300,64,4,desk,.6,.4,at=(0,0,-4))
    chrome=smudge(mat('chr',color=(.93,.93,.92),metal=1,rough=.08),.05,.13)
    def dial(m): setp(m.node_tree.nodes['Principled BSDF'],aniso=.8)
    s=1.5; dv=P(4,8,0,0,0,-8); R.dev=device('minidisc',(4,8,0),rad(-8),{'m1':chrome,'m8':screen(4),'m5':mat('smk',color=(.004,.005,.006),rough=.04,coat=1),'m17':emitter('ring',(.2,1,.8),7),'m15':emitter('rl',(1,.08,.03),7),'m16':dial},s)
    # a MiniDisc, as the app draws it: x across, its shutter toward the player
    md=empty(); md.name='media0'; tint=glass('md',(.25,.55,1),.05,1.45,tint=.35); slab(7.2,6.8,.56,tint,.4,.14,parent=md); disc(.9,3.15,rainbow('mdr',.4),at=(0,0,.28),parent=md); disc(0,.9,chrome,at=(0,0,.29),parent=md); slab(4.6,2.1,.66,chrome,.1,.05,at=(.6,2.4,-.05),parent=md)
    lb=card(5.9,3.2,picture('md_song',T+'t0.jpg',rough=.5),at=(0,-1.45,.575),parent=md); lb.name='mdlabel'
    CY=1.4+5.2; FZ=11.9; md.matrix_world=dv@Matrix.Scale(s,4)@P(-11.4,-(FZ-5.2),CY+1.75+.22); 
    R.md=md; media(R,md); q=dv.to_3x3(); d=q@Vector((0,-1,0)); flying(R,[(d.x*10.5,d.y*10.5,0),(d.x*15+8,d.y*15,9)],.35); R.far=17
    ledge(desk,-41,-3,18.5,d=8.5); ledge(desk,-65,5,18.5,d=8.5)
    kd=dict(m=mat('smoke',color=(.05,.055,.07),rough=.16,coat=.8,coatr=.05),w=17,h=16,th=1.8,cw=15.5,ch=15.5,cx=.55); cases(R,['t0.jpg','t1.jpg','t2.jpg'],on(-41,-3,16),on(-65,5,16),on(-110,5,16),(55,-9),-12,7,kd)
    R.meet=P(34,-17,22,66,0,-6); R.over=P(47,-12,20,28,0,-11); R.step=P(-55,1,11,78,0,7)
    b=empty((72,26,0)); rings=[]
    for k in range(0,15*6+1): z=k/90*27; u=z/27; r_=8.6*math.sin(math.pi*(.17+.66*u))**.7; rings.append((r_+.22*abs(math.sin(k/6*math.pi)),z+2.6))
    paper=mat('washi',color=(1,.9,.75),rough=.9); n=N(paper); tc2=n.add('ShaderNodeTexCoord'); sz=n.add('ShaderNodeSeparateXYZ',{0:tc2.outputs['Object']}); rp=n.add('ShaderNodeValToRGB',{0:n.add('ShaderNodeMapRange',{0:sz.outputs[2],1:.26,2:2.96}).outputs[0]}); e=rp.color_ramp.elements; e[0].color=(.45,.45,.45,1); e[1].color=(.4,.4,.4,1); q3=e.new(.45); q3.color=(1,1,1,1)
    lp=n.add('ShaderNodeLightPath'); mr=n.add('ShaderNodeMapRange',{0:lp.outputs[0],1:0,2:1,3:17.,4:3.6}); n.b.inputs['Emission Color'].default_value=(1,.42,.14,1); n.to(n.add('ShaderNodeMath',{0:rp.outputs[0],1:mr.outputs[0]},operation='MULTIPLY').outputs[0],'Emission Strength')
    lathe(rings,paper,parent=b,n=128); lathe([(0,0),(6.4,0),(6.4,2),(5.4,2.7),(0,2.7)],mat('lb',color=(.012,.01,.01),rough=.3,coat=.5),parent=b); lathe([(0,29.4),(5,29.4),(5.2,30.6),(3.4,30.8),(3.3,30),(0,30)],mat('lb2',color=(.012,.01,.01),rough=.3,coat=.5),parent=b)
    gltf('potted_plant_04',(-56,28,0),.75,1.1)
    area((-52,-95,70),(-36,16,18),26,210,(1,.90,.78),spread=rad(34)).visible_glossy=False; area((-140,-110,110),(0,10,10),60,520,(.45,.62,1)); area((60,-170,90),(5,5,10),90,330,(1,.66,.42)); area((-30,150,120),(-10,42,50),200,1500,(.50,.58,1)); area((-70,-170,60),(-30,10,16),70,520,(1,.80,.64)).visible_glossy=False
    camera((0,-192,60),(0,20,27),44,f=5.6,focus=(4,4,14)); R.look=(.1,'AgX - Medium High Contrast'); R.words=(-57,69,62,41.5); rest(R); return R
ALL=dict(vinyls=vinyls,y2k=y2k,aero=aero,tokyo=tokyo,ipod=ipod)
