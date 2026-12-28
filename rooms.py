import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from kit import *; import random
H2=hexc; rad=math.radians
def turntable_app(at):
    wood,_,_=photo('tt-wood','black_walnut_veneer_02',550,tint=H2('#f0ac74'),hsv=(.5,1.15,2.0),rmul=.6,radd=.05,nor=.4,coat=.3,coatr=.12)
    top=mat('tt-top',color=H2('#c8b391'),metal=1,rough=.34,aniso=.6); n=N(top); tc=n.add('ShaderNodeTexCoord'); mp=n.add('ShaderNodeMapping',{'Vector':tc.outputs['Object'],'Scale':(.06,9,.1)}); no=n.add('ShaderNodeTexNoise',{'Vector':mp.outputs[0],'Scale':3,'Detail':5}); n.to(n.add('ShaderNodeMapRange',{0:no.outputs[0],1:.3,2:.7,3:.26,4:.44}).outputs[0],'Roughness'); n.to(n.add('ShaderNodeBump',{'Strength':.06,'Height':no.outputs[0]}).outputs[0],'Normal')
    rec=mat('vinyl',color=(.006,.006,.007),rough=.22,aniso=.9,spec=.8); n=N(rec); tc=n.add('ShaderNodeTexCoord'); k=n.add('ShaderNodeVectorMath',{0:tc.outputs['Object']},operation='LENGTH').outputs['Value']
    sn=n.add('ShaderNodeMath',{0:n.add('ShaderNodeMath',{0:k,1:62.},operation='MULTIPLY').outputs[0]},operation='SINE').outputs[0]
    ns=n.add('ShaderNodeTexNoise',{'W':n.add('ShaderNodeMath',{0:k,1:6.},operation='MULTIPLY').outputs[0],'Scale':1.5,'Detail':8},noise_dimensions='1D').outputs[0]
    n.to(n.add('ShaderNodeBump',{'Strength':.12,'Distance':.02,'Height':n.add('ShaderNodeMath',{0:sn,1:ns},operation='ADD').outputs[0]}).outputs[0],'Normal'); n.to(n.add('ShaderNodeMapRange',{0:ns,1:.3,2:.7,3:.14,4:.3}).outputs[0],'Roughness'); n.to(n.add('ShaderNodeTangent',direction_type='RADIAL',axis='Z').outputs[0],'Tangent')
    alu=smudge(mat('alu',color=(.8,.79,.77),metal=1,rough=.25),.2,.32,.3); chrome=smudge(mat('chrome',color=(.9,.9,.9),metal=1,rough=.06),.04,.12,.3); brass=smudge(mat('brass',color=H2('#d3a357'),metal=1,rough=.2),.16,.3,.3)
    return device('turntable',at,0,{'m0':mat('rub',color=(.018,.018,.018),rough=.8),'m1':brass,'m2':wood,'m3':mat('black',color=(.012,.012,.013),rough=.42),'m4':top,'m5':alu,'m6':alu,'m7':chrome,'m8':mat('cart',color=H2('#a62a18'),rough=.25,coat=.5),'m14':rec})
def vinyls():
    global DEV
    base((.02,.028,.045),.35)
    # wall, with the words painted on it by light alone
    wall,n,c=photo('wall','beige_wall_001',150,tint=hexc('#efd6b4'),hsv=(.5,1,1.35),nor=1.5,radd=.1)
    geo=n.add('ShaderNodeTexCoord').outputs['Object']; WX,WZ,WW=-59,58.5,50; WHT=WW*1000/2400
    mp=n.add('ShaderNodeMapping',{'Vector':geo,'Location':(-WX/WW,-(WZ-WHT)/WHT,0),'Scale':(1/(WW*U),1/(WHT*U),1)})
    wd=n.add('ShaderNodeTexImage',{'Vector':mp.outputs[0]},image=img(T+'words.png',True),extension='CLIP')
    mx=n.add('ShaderNodeMix',{'Factor':wd.outputs[0],6:c,7:(*hexc('#4a2c1c'),1)},data_type='RGBA'); n.to(mx.outputs[2],'Base Color')
    W=card(700,400,wall,at=(0,42,0),rot=(math.pi/2,0,0))
    # sideboard
    desk,_,_=photo('desk','black_walnut_veneer_02',110,tint=hexc('#d89a70'),hsv=(.5,1.15,1.5),rmul=.62,radd=.02,nor=.6,coat=.35,coatr=.22)
    slab(260,68,4,desk,.6,.5,at=(0,2,-4))
    DEV=turntable_app((8,9,0))
    # the sleeve now playing, on a small brass-lipped oak ledge
    ew,_,_=photo('ledge','european_walnut_veneer_05',50,tint=hexc('#c98f62'),nor=.4,rmul=.7,coat=.2)
    st=empty((-43,19,0),(0,0,.12)); slab(34,7.5,2.1,ew,.5,.25,at=(0,0,0),parent=st); slab(33,.35,.9,mat('lip',color=hexc('#d3a357'),metal=1,rough=.22),.1,.05,at=(0,-2.4,2.0),parent=st)
    lean=empty((0,-1.6,2.1),(math.radians(80),0,0),parent=st); paper=mat('paper',color=(.75,.72,.66),rough=.7)
    slab(31.4,31.4,.38,paper,.12,.08,at=(0,15.7,-.4),parent=lean); card(31.3,31.3,picture('cv',T+'c0.jpg',rough=.34,coat=.25,coatr=.2),at=(0,15.7,-.015),parent=lean)
    # the songs that come next, in a pile
    random.seed(8); z=0
    for i,cv in enumerate(['c2','c3','c1','c2','c1','c3']):
        q=empty((47+random.uniform(-1,1),-2+random.uniform(-1,1),z),(0,0,-.24+random.uniform(-.09,.09))); slab(31.3,31.3,.42,paper,.12,.1,parent=q); card(31.2,31.2,picture('s%d'%i,T+cv+'.jpg',rough=.5,coat=.05,coatr=.3),at=(0,0,.425),parent=q); z+=.45
    # lamp: opal glass cap on a brass stem
    brass=smudge(mat('lampbrass',color=hexc('#c99548'),metal=1,rough=.25),.2,.34)
    lx,ly=53,27; lp=empty((lx,ly,0)); lathe([(0,0),(8.2,0),(8.4,.25),(8.4,1.3),(8,1.7),(1.6,2.1),(1.1,2.8),(1.0,22),(0,22)],brass,parent=lp)
    gl=mat('opal',color=(1,.9,.75),rough=.3,coat=.6,coatr=.08); n=N(gl); lw=n.add('ShaderNodeLayerWeight',{'Blend':.35}); tc=n.add('ShaderNodeTexCoord'); sz=n.add('ShaderNodeSeparateXYZ',{0:tc.outputs['Object']})
    hot=n.add('ShaderNodeMapRange',{0:sz.outputs[2],1:0,2:1.1,3:1.0,4:.34}); fz=n.add('ShaderNodeMapRange',{0:lw.outputs[1],1:0,2:1,3:1.,4:.45}); pw=n.add('ShaderNodeMath',{0:hot.outputs[0],1:fz.outputs[0]},operation='MULTIPLY')
    n.b.inputs['Emission Color'].default_value=(1,.50,.19,1); lpz=n.add('ShaderNodeLightPath'); em=n.add('ShaderNodeMath',{0:pw.outputs[0],1:n.add('ShaderNodeMapRange',{0:lpz.outputs[0],1:0,2:1,3:36.,4:10.5}).outputs[0]},operation='MULTIPLY'); n.to(em.outputs[0],'Emission Strength')
    R=12; dome=[(R*math.cos(t)**.8 if t<math.pi/2-.001 else 0,11*math.sin(t)) for t in (i/40*math.pi/2 for i in range(41))]
    lathe([(R-.6,.1),(R-.1,-.25)]+dome,gl,at=(0,0,17.5),parent=lp,n=160); lathe([(0,0),(.9,0),(.7,.8),(0,1)],brass,at=(0,0,28.4),parent=lp,n=48)
    b=D.lights.new('bulb','POINT'); b.energy=70; b.color=(1,.56,.25); b.shadow_soft_size=.3; bo=D.objects.new('bulb',b); bo.location=(lx*U,ly*U,2.25); link(bo)
    # props
    gltf('potted_plant_04',(-72,24,0),1.05,.6)
    # moonlight through a blind, from the left behind you
    area((-190,-150,170),(-5,42,48),9,2600,(.42,.6,1.),spread=math.radians(50))
    bl=mat('blind',color=(.02,.02,.02),rough=.9); hold=empty((-190+ (185)*.42,-150+192*.42,170-122*.42)); hold.rotation_euler=(Vector((-5,42,48))-Vector((-190,-150,170))).to_track_quat('-Z','Y').to_euler()
    for i in range(-9,10): card(120,3.0,bl,at=(0,i*5.2,0),parent=hold)
    for x in (-46,0,46): card(3,110,bl,at=(x,0,.1),parent=hold)
    area((-20,-170,130),(0,20,20),170,170,(1,.70,.46))
    # a long soft light low at the front, so the wood and the metal have an edge
    area((-60,-120,34),(10,0,6),70,150,(1,.80,.60),size_y=18)
    # a warm strip hidden behind the sideboard washes the wall from below
    area((5,39,-3),(5,42.5,30),230,75,(1,.52,.22),size_y=3)
    camera((-2,-150,58),(-2,20,25.5),44,f=6.5,focus=(2,2,12))
    return 0,'AgX - Medium High Contrast'
def ipod():
    base((.75,.85,1),.35)
    wall,n,c=photo('wall','beige_wall_001',170,hsv=(.5,.12,1.75),nor=.7,radd=.15); t=words_uv(n,n.add('ShaderNodeTexCoord').outputs['Object'],-66,59.5,54,'w_i.png')
    n.to(n.add('ShaderNodeMix',{'Factor':t.outputs[0],6:c,7:(.018,.02,.024,1)},data_type='RGBA').outputs[2],'Base Color'); card(700,400,wall,at=(0,44,0),rot=(rad(90),0,0))
    desk,_,_=photo('desk','white_oak_veneer',120,hsv=(.5,.75,1.5),rmul=.7,nor=.5,coat=.15,coatr=.3); slab(280,70,4,desk,.6,.4,at=(0,3,-4))
    white=mat('white',color=(.86,.86,.85),rough=.16,coat=1,coatr=.04); steel=smudge(mat('steel',color=(.93,.93,.94),metal=1,rough=.07),.05,.13)
    global DEV; DEV=device('dock',(9,12,0),rad(-7),{'m1':white,'m2':steel,'m4':emitter('led',(1,1,1),5),'m10':screen(1.5),'m9':mat('bez',color=(.006,.006,.007),rough=.05,coat=1),'m12':mat('wh',color=(.55,.57,.6),rough=.38)},1.12)
    ac=glass('acr',(.93,.97,.97),.02,1.5,tint=.12); st=empty((-40,19,0),(0,0,rad(8))); slab(32,8,1.8,ac,.6,.2,parent=st); l=empty((0,-1.2,1.8),(rad(79),0,0),parent=st)
    slab(31.4,31.4,.5,mat('pp',color=(.85,.85,.84),rough=.5),.6,.12,at=(0,15.7,-.5),parent=l); card(31,31,picture('cv',T+'i0.jpg',rough=.3,coat=.4,coatr=.1),at=(0,15.7,.004),parent=l)
    pile=empty((52,0,0)); random.seed(3)
    for i,(cv,s) in enumerate((('i2',(.9,.9,.9)),('i0',(.8,.1,.05)),('i1',(.9,.9,.88)),('i2',(.05,.2,.8)),('i1',(.85,.85,.83)))): case(cv,26,26,1.1,pile,at=(random.uniform(-.8,.8),random.uniform(-.8,.8),i*1.12),rot=rad(-14)+random.uniform(-.1,.1),spine=s)
    gltf('potted_plant_04',(-73,22,0),1.05,2.2)
    # one lamp: a white ball that glows softly
    b=empty((60,28,0)); lathe([(0,0),(5,0),(5.2,.3),(5.2,1.6),(4.9,2),(0,2)],mat('lb',color=(.8,.8,.79),rough=.35),parent=b); R=10; lathe([(R*math.sin(t),R-R*math.cos(t)) for t in (i/60*math.pi for i in range(61))],emitter('ball',(1,.70,.44),9,4.2),at=(0,0,1.6),parent=b,n=128)
    # daylight through a tall window on the left, with its bars
    area((-210,-90,150),(0,30,20),17,5600,(1,.93,.82),size_y=17,spread=rad(60)); area((-60,-170,90),(0,10,15),150,230,(.80,.90,1))
    bar=mat('bar',color=(.02,.02,.02))
    p=Vector((-210,-90,150)); q=Vector((0,30,20)); hold=empty(p.lerp(q,.42)); hold.rotation_euler=(q-p).to_track_quat('-Z','Y').to_euler()
    for x in (-34,0,34): card(4,200,bar,at=(x,0,0),parent=hold)
    for y in (-30,14,58): card(200,4,bar,at=(0,y,0),parent=hold)
    camera((-2,-150,52),(-2,20,25.5),44,f=7,focus=(4,2,16)); return -.55,'AgX - Medium High Contrast'
def y2k():
    base((.05,.02,.12),.5)
    wall,n,c=photo('wall','beige_wall_001',150,hsv=(.5,.0,1.3),tint=H2('#b9a4ff'),nor=.6,rmul=.5,radd=.1); t=words_uv(n,n.add('ShaderNodeTexCoord').outputs['Object'],-62,59.5,56,'w_y.png')
    # the words are light: pink, cut out of the dark
    n.b.inputs['Emission Color'].default_value=(1,.12,.55,1); n.to(n.add('ShaderNodeMath',{0:n.add('ShaderNodeMath',{0:t.outputs[0],1:1.9},operation='POWER').outputs[0],1:5.},operation='MULTIPLY').outputs[0],'Emission Strength'); card(700,400,wall,at=(0,44,0),rot=(rad(90),0,0))
    slab(280,70,4,mat('desk',color=H2('#cfc3ee'),rough=.16,coat=1,coatr=.05),1,.8,at=(0,3,-4))
    jelly=glass('jelly',(.66,.36,1),.03,1.5,tint=.14); chrome=smudge(mat('chr',color=(.95,.94,.97),metal=1,rough=.05),.03,.09); clear=glass('clear',(.97,.95,1),.02)
    over={'m5':jelly,'m6':jelly,'m7':chrome,'m14':clear,'m15':glass('tape',(1,.30,.62),.04,1.5,tint=.3),'m17':glass('win',(.35,.2,.45),.03),'m9':emitter('hp',(1,.08,.5),16),'m12':emitter('hb',(.05,.6,1),16),'m35':mat('pk',color=(1,.05,.32),rough=.1,coat=1),'m37':mat('bl',color=(.02,.5,1),rough=.1,coat=1),'m44':mat('li',color=H2('#c9b2ff'),rough=.14,coat=1)}
    for i in range(20,35): over['m%d'%i]=(lambda i:(lambda m:(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].__setattr__('default_value',9 if i<30 else .05))))(i)
    global DEV; DEV=device('tapedeck',(8,14,0),rad(-7),over,1.12); L=D.lights.new('in','POINT'); L.energy=75; L.color=(.75,.35,1); L.shadow_soft_size=.6; o=D.objects.new('in',L); o.location=(.8,1.45,.55); link(o)
    st=empty((-40,18,0),(0,0,rad(8))); pinka=glass('pa',(1,.45,.8),.02,1.5,tint=.25); slab(33,9,1.8,pinka,.8,.3,parent=st); l=empty((0,-1.2,1.8),(rad(79),0,0),parent=st)
    slab(31.4,31.4,.5,mat('pp',color=(.7,.7,.8),rough=.4),.8,.1,at=(0,15.7,-.5),parent=l); card(30.6,30.6,picture('cv',T+'y0.jpg',rough=.25),at=(0,15.7,.01),parent=l); slab(32.6,32.6,.9,clear,1.4,.2,at=(0,15.7,.05),parent=l)
    # tapes in their boxes
    pile=empty((52,-1,0)); random.seed(5); sp=[(1,.1,.4),(.05,.6,.8),(1,.5,.02),(.3,.1,.9),(.2,.8,.3),(1,.1,.5)]
    def box(x,y,z,r,cv,s):
        q=empty((x,y,z),(0,0,r),parent=pile); slab(17.6,11.2,1.7,mat('sp',color=s,rough=.3),.15,.05,at=(0,0,.1),parent=q); m=picture('jc',T+cv+'.jpg',rough=.4); N(m).b; card(17.4,11,m,at=(0,0,1.815),parent=q); slab(18.2,11.8,1.95,clear,.3,.12,parent=q)
    for i in range(4): box(random.uniform(-.7,.7),random.uniform(-.7,.7),i*1.97,rad(-12)+random.uniform(-.12,.12),['y1','y2','y0','y1'][i],sp[i])
    box(19,5,0,.35,'y2',sp[4]); box(18.5,5.3,1.97,.2,'y0',sp[5])
    # lava lamp
    b=empty((57,27,0)); lathe([(0,0),(5.6,0),(5.6,.4),(3.2,6),(3.0,7.5),(4.3,10.2),(4.4,10.6),(0,10.6)],chrome,parent=b); lathe([(0,34),(2.2,34),(2.3,33.6),(2.9,29.5),(2.9,29.2),(0,29.2)],chrome,parent=b)
    lathe([(4.3,10.4),(4.9,13),(5,15.5),(4.5,20),(3.6,25.5),(2.85,29.4)],glass('lg',(.86,.62,1),.02),parent=b)
    wax=emitter('wax',(1,.10,.38),9,3.4); mb=D.metaballs.new('wax'); mb.resolution=.04; mb.render_resolution=.03; mo=D.objects.new('wax',mb); mb.materials.append(wax); link(mo,b)
    for x,z,r in ((0,12.2,5.2),(1.0,14,3.6),(-.9,18.3,3.3),(-.6,20.4,2.2),(.6,24.2,2.7),(0,28,2.6)): e=mb.elements.new(); e.co=(x*U,0,z*U); e.radius=r*U
    L=D.lights.new('lv','POINT'); L.energy=60; L.color=(1,.16,.5); L.shadow_soft_size=.4; o=D.objects.new('lv',L); o.location=(5.7,2.2,1.9); link(o)
    # neon ring half out of the picture, and a cyan wash from the other side
    bpy.ops.mesh.primitive_torus_add(major_radius=2.6,minor_radius=.055,major_segments=160,location=(4.6,4.15,5.2),rotation=(rad(90),0,0)); C.object.data.materials.append(emitter('neon',(.12,.55,1),42,9)); C.object.data.shade_smooth()
    area((-52,-95,70),(-40,18,18),26,120,(1,.93,1),spread=rad(34)).visible_glossy=False   # a small light on the sleeve
    area((-150,-60,80),(-30,30,20),60,900,(.55,.25,1)); area((40,-160,120),(5,10,10),120,900,(1,.76,.94)); area((0,40,-3),(0,44,40),220,120,(1,.1,.6),size_y=3)
    camera((-2,-150,52),(-2,20,25.5),44,f=7,focus=(4,4,14)); return .15,'AgX - Medium High Contrast'
def aero():
    base((.42,.72,1),.7)
    wall=mat('wall',color=(.7,.86,.95),rough=.5); n=N(wall); tc=n.add('ShaderNodeTexCoord'); sx=n.add('ShaderNodeSeparateXYZ',{0:tc.outputs['Object']}); r=n.add('ShaderNodeValToRGB',{0:n.add('ShaderNodeMapRange',{0:sx.outputs[1],1:0,2:7}).outputs[0]}); r.color_ramp.elements[0].color=(.62,.86,.93,1); r.color_ramp.elements[1].color=(.10,.42,.80,1); n.to(r.outputs[0],'Base Color'); card(700,400,wall,at=(0,60,0),rot=(rad(90),0,0))
    slab(280,86,4,mat('desk',color=(.86,.9,.93),rough=.08,coat=1,coatr=.03),1.2,1.2,at=(0,11,-4))
    aqua=mat('aq',color=(.005,.22,.72),rough=.1,coat=1,coatr=.02); pearl=mat('pearl',color=(.86,.9,.93),rough=.16,coat=1,coatr=.03); chrome=mat('chr',color=(.95,.96,.97),metal=1,rough=.05)
    clear=glass('clear',(.97,.99,1),.01,1.5)
    global DEV; DEV=device('cdplayer',(8,4,0),rad(-10),{'m1':aqua,'m2':chrome,'m3':pearl,'m7':clear,'m8':glass('band',(.25,.68,1),.02,1.5,tint=.15),'m10':screen(2),'m16':clear,'m14':mat('cord',color=(.88,.88,.87),rough=.35),'bow':'hide','m15':rainbow('r1')},1.25)
    g=DEV[0]
    # the player leans on a clear wedge so its disc faces you
    g.rotation_euler=(rad(24),0,rad(-10)); g.location=(.8,.6,.75); ac=glass('acr',(.86,.97,1),.02,1.5,tint=.12); slab(24,3,13,ac,1.4,.3,at=(8.6,19,0),rot=(0,0,rad(-10)))
    # frosted pane with the words in blue
    pane=mat('pane',color=(.93,.985,1),rough=.5,trans=1,ior=1.3,coat=.6,coatr=.05); n=N(pane); t=words_uv(n,n.add('ShaderNodeTexCoord').outputs['Object'],-29,27,52,'w_a.png'); n.to(n.add('ShaderNodeMix',{'Factor':t.outputs[0],6:(.93,.985,1,1),7:(.0,.05,.33,1)},data_type='RGBA').outputs[2],'Base Color'); n.to(n.add('ShaderNodeMath',{0:1.,1:t.outputs[0]},operation='SUBTRACT').outputs[0],'Transmission Weight'); n.b.inputs['Emission Color'].default_value=(.8,.95,1,1); n.b.inputs['Emission Strength'].default_value=.03; n.b.inputs['Coat Weight'].default_value=.15
    pp=empty((-32,38,0),(rad(90),0,rad(5))); slab(66,64,.8,pane,4,.25,at=(0,31.5,0),parent=pp)
    for x in (-24,24): slab(3.4,5,3,chrome,.5,.2,at=(-32+x,37.6+x*.087,0),rot=(0,0,rad(5)))
    st=empty((-42,15,0),(0,0,rad(9))); slab(33,8,2,ac,.8,.3,parent=st); l=empty((0,-1.2,2),(rad(79),0,0),parent=st)
    slab(29.4,29.4,.6,pearl,.8,.1,at=(0,14.7,-.6),parent=l); card(28.4,28.4,picture('cv',T+'a0.jpg',rough=.25),at=(0,14.7,.01),parent=l); slab(30.4,30,.9,clear,.8,.2,at=(0,14.7,.05),parent=l)
    pile=empty((55,-3,0)); random.seed(6)
    for i,(cv,s) in enumerate((('a1',(.8,.85,.9)),('a2',(.3,.7,.1)),('a0',(.1,.4,.8)),('a2',(.8,.85,.9)),('a1',(.1,.5,.8)))): case(cv,17.5,15.4,1.25,pile,at=(random.uniform(-.7,.7),random.uniform(-.7,.7),i*1.28),rot=rad(-12)+random.uniform(-.1,.1),spine=s,clear=clear)
    # green in a glass bowl, and drops of water
    v=empty((56,27,0)); R=9; prof=[(0,0),(4.5,0)]+[(R*math.sin(t),R-R*math.cos(t)) for t in (.55+i/40*1.95 for i in range(41))]; lathe(prof+[(p[0]-.35,p[1]) for p in reversed(prof[2:])]+[(0,.6)],solid_glass('bowl',(.95,1,1)),parent=v,n=128)
    lathe([(0,.8),(5,1),(7.7,4.5),(8.3,8),(7.9,10),(0,10.3)],mat('soil',color=(.05,.03,.015),rough=.95),parent=v); g,new=gltf('calathea_orbifolia_01',(56,27,9.8),1,.4)
    pl=sorted({o.name for o in new if o.type=='MESH'}); print('PLANTS',pl)
    for i,o in enumerate([o for o in new if o.type=='MESH']):
        if i: o.hide_render=True
        else: o.location=(0,0,0); o.scale=[s*.62 for s in o.scale]
    # a bare disc lying on the desk, and the sun coming through leaves
    cd=empty((-19,-9,0),(0,0,1.9)); disc(.75,2.2,clear,at=(0,0,.12),parent=cd); disc(2.2,6,rainbow('r2',.8),at=(0,0,.13),parent=cd); lathe([(6,0),(6.02,.06),(6,.12)],clear,parent=cd)
    p=Vector((-200,-60,190)); q=Vector((0,20,10)); hold=empty(p.lerp(q,.55)); hold.rotation_euler=(q-p).to_track_quat('-Z','Y').to_euler(); random.seed(12); lf=mat('lf',color=(.02,.04,.01))
    for i in range(34):
        x,y=random.uniform(-95,95),random.uniform(-5,95); o=disc(0,random.uniform(5,9),lf,n=24,at=(x,y,random.uniform(-9,9)),rot=(random.uniform(-.5,.5),random.uniform(-.5,.5),random.uniform(0,3)),parent=hold); o.scale=(1,.36,1)
    area((-200,-60,190),(0,20,10),12,8600,(1,.95,.86),spread=rad(60)); area((60,-170,120),(0,10,10),170,330,(.72,.90,1)); area((0,-40,190),(0,10,0),130,200,(.8,.94,1)); area((40,56,0),(40,60,40),200,160,(.4,1,.75),size_y=5)
    camera((-2,-150,60),(-2,20,25),44,f=8,focus=(4,2,10)); return -.75,'AgX - Medium High Contrast'
def city():
    if os.path.exists(T+'city.png'): return   # already drawn
    from PIL import Image,ImageDraw,ImageFilter; import numpy as np
    random.seed(21); W,H=3000,1500; im=Image.new('RGB',(W,H),(7,9,20)); d=ImageDraw.Draw(im)
    for y in range(H): d.line([0,y,W,y],fill=(int(8+34*y/H),int(10+14*y/H),int(26+30*y/H)))
    for lay in range(3):
        x=-40
        while x<W:
            bw=random.randint(90,260); bh=random.randint(260,1150-lay*220); b=8+lay*4; d.rectangle([x,H-bh,x+bw,H],fill=(b,b+1,b+12)); col=random.choice([(255,206,130),(255,176,96),(190,224,255),(255,232,190)])
            for yy in range(H-bh+16,H,26):
                for xx in range(x+10,x+bw-14,20):
                    if random.random()<.32: k=random.uniform(.35,1); d.rectangle([xx,yy,xx+9,yy+13],fill=tuple(int(c*k) for c in col))
            if random.random()<.5:
                c=random.choice([(255,48,60),(40,220,255),(255,60,170),(90,255,170),(255,150,30)]); sx=x+random.randint(5,max(6,bw-60)); sy=H-bh+random.randint(20,max(21,bh//2)); d.rectangle([sx,sy,sx+random.randint(24,46),sy+random.randint(120,300)],fill=c)
            x+=bw+random.randint(0,40)
    for _ in range(90): x,y=random.randint(0,W),random.randint(H-260,H); r=random.randint(6,13); d.ellipse([x-r,y-r,x+r,y+r],fill=random.choice([(255,60,40),(255,240,210),(255,190,90),(255,240,210)]))
    im.save(T+'city.png')
    # fog on the glass: droplets big and small as a height map, streaks where some ran down
    W,H=2800,1500; g=Image.new('L',(W,H),0); d=ImageDraw.Draw(g)
    for _ in range(9000): x,y,r=random.randint(0,W),random.randint(0,H),random.uniform(.8,2.6); d.ellipse([x-r,y-r,x+r,y+r],fill=random.randint(90,170))
    clear=Image.new('L',(W,H),0); dc=ImageDraw.Draw(clear)
    for _ in range(520): x,y,r=random.randint(0,W),random.randint(0,H),random.uniform(1.4,4); d.ellipse([x-r,y-r*1.15,x+r,y+r*1.15],fill=230); dc.ellipse([x-r,y-r*1.15,x+r,y+r*1.15],fill=255)
    for _ in range(20):
        x,y=random.choice([random.randint(0,500),random.randint(1330,W)]),random.randint(-100,H//2); L=random.randint(200,900); r=random.uniform(2,4.2)
        for k in range(0,L,4): x+=random.uniform(-.7,.7); dc.ellipse([x-r,y+k-r,x+r,y+k+r],fill=235)
        d.ellipse([x-r*1.6,y+L-r*2,x+r*1.6,y+L+r*1.8],fill=250); dc.ellipse([x-r*1.6,y+L-r*2,x+r*1.6,y+L+r*1.8],fill=255)
    g.filter(ImageFilter.GaussianBlur(1.2)).save(T+'drops.png'); clear.filter(ImageFilter.GaussianBlur(1)).save(T+'clear.png')
def tokyo():
    city(); base((.05,.07,.16),.35)
    ct=mat('city',color=(0,0,0)); n=N(ct); i=n.add('ShaderNodeTexImage',image=img(T+'city.png')); n.to(i.outputs[0],'Emission Color'); n.b.inputs['Emission Strength'].default_value=2.6; card(560,280,ct,at=(0,330,70),rot=(rad(90),0,0))
    # the window: fogged, with the words drawn in it by a finger
    GW,GH=196,105; pane=glass('pane',(1,1,1),.02,1.4); t=pane.node_tree; L=t.links.new; add=t.nodes.new; tc=add('ShaderNodeTexCoord')
    def tex(path,ex='REPEAT',v=None): x=add('ShaderNodeTexImage'); x.image=img(T+path,True); x.extension=ex; L(v or tc.outputs['UV'],x.inputs[0]); return x.outputs[0]
    class Q: pass
    q=N.__new__(N); q.m=pane; q.t=t; q.n=t.nodes; q.l=t.links
    wd=words_uv(q,tc.outputs['Object'],-60,7.5,56,'w_t.png').outputs[0]; cl=add('ShaderNodeMath'); cl.operation='MAXIMUM'; L(wd,cl.inputs[0]); L(tex('clear.png'),cl.inputs[1])
    old=[x for x in t.nodes if x.type=='MIX_SHADER'][0]; tr=[x for x in t.nodes if x.type=='BSDF_TRANSPARENT'][0]
    rf=add('ShaderNodeBsdfRefraction'); rf.inputs['IOR'].default_value=1.12; rf.inputs['Roughness'].default_value=.34; rf.inputs[0].default_value=(.86,.92,1,1); df=add('ShaderNodeBsdfTranslucent'); df.inputs[0].default_value=(.75,.82,.95,1); fog=add('ShaderNodeMixShader'); fog.inputs[0].default_value=.45; L(rf.outputs[0],fog.inputs[1]); L(df.outputs[0],fog.inputs[2])
    m2=add('ShaderNodeMixShader'); L(cl.outputs[0],m2.inputs[0]); L(fog.outputs[0],m2.inputs[1]); L(tr.outputs[0],m2.inputs[2]); L(m2.outputs[0],old.inputs[1])
    bp=add('ShaderNodeBump'); bp.inputs['Strength'].default_value=.5; bp.inputs['Distance'].default_value=.02; L(tex('drops.png'),bp.inputs['Height']); 
    for x in t.nodes:
        if x.type in('BSDF_REFRACTION','BSDF_GLOSSY','BSDF_ANISOTROPIC'): L(bp.outputs[0],x.inputs['Normal'])
    card(GW,GH,pane,at=(0,42,52),rot=(rad(90),0,0))
    fr=mat('fr',color=(.02,.02,.022),rough=.4,metal=.6)
    for x in (-99,28,99): slab(4.4,5,110,fr,.3,.2,at=(x,42,-2))
    slab(260,16,3.4,fr,.3,.2,at=(0,42,-3.6)); 
    desk,_,_=photo('desk','oak_veneer_01',110,hsv=(.5,1,1.0),tint=H2('#e8b27c'),rmul=.6,nor=.5,coat=.4,coatr=.15); slab(280,64,4,desk,.6,.4,at=(0,0,-4))
    chrome=smudge(mat('chr',color=(.93,.93,.92),metal=1,rough=.08),.05,.13)
    def dial(m): setp(m.node_tree.nodes['Principled BSDF'],aniso=.8)
    global DEV; DEV=device('minidisc',(8,10,0),rad(-8),{'m1':chrome,'m8':screen(4),'m5':mat('smk',color=(.004,.005,.006),rough=.04,coat=1),'m17':emitter('ring',(.2,1,.8),7),'m15':emitter('rl',(1,.08,.03),7),'m16':dial},1.22)
    st=empty((-40,16,0),(0,0,rad(9))); slab(33,7.5,2,desk,.5,.25,parent=st); l=empty((0,-1.4,2),(rad(80),0,0),parent=st); slab(31.4,31.4,.4,mat('pp',color=(.75,.73,.7),rough=.6),.12,.08,at=(0,15.7,-.4),parent=l); card(31.2,31.2,picture('cv',T+'t0.jpg',rough=.35,coat=.2),at=(0,15.7,.004),parent=l)
    clear=glass('clear',(.97,.98,1),.02,1.5); pile=empty((49,-4,0)); random.seed(2)
    for i,(cv,s) in enumerate((('t1',(.8,.76,.66)),('t2',(.03,.3,.27)),('t0',(.7,.08,.05)),('t1',(.05,.08,.25)),('t2',(.8,.8,.78)),('t1',(.75,.1,.06)))): case(cv,11.4,10.6,1.05,pile,at=(random.uniform(-.5,.5),random.uniform(-.5,.5),i*1.07),rot=rad(-12)+random.uniform(-.13,.13),spine=s,clear=clear)
    case('t1',11.4,10.6,1.05,pile,at=(14,3,0),rot=.3,spine=(.7,.1,.05),clear=clear)
    # paper lantern
    b=empty((58,24,0)); rings=[]; 
    for k in range(0,15*6+1):
        z=k/90*27; u=z/27; R=8.6*math.sin(math.pi*(.17+.66*u))**.7; rings.append((R+.22*abs(math.sin(k/6*math.pi)),z+2.6))
    paper=mat('washi',color=(1,.9,.75),rough=.9); n=N(paper); tc2=n.add('ShaderNodeTexCoord'); sz=n.add('ShaderNodeSeparateXYZ',{0:tc2.outputs['Object']}); rp=n.add('ShaderNodeValToRGB',{0:n.add('ShaderNodeMapRange',{0:sz.outputs[2],1:.26,2:2.96}).outputs[0]}); e=rp.color_ramp.elements; e[0].color=(.45,.45,.45,1); e[1].color=(.4,.4,.4,1); q3=e.new(.45); q3.color=(1,1,1,1)
    lp=n.add('ShaderNodeLightPath'); mr=n.add('ShaderNodeMapRange',{0:lp.outputs[0],1:0,2:1,3:15.,4:3.6}); n.b.inputs['Emission Color'].default_value=(1,.42,.14,1); n.to(n.add('ShaderNodeMath',{0:rp.outputs[0],1:mr.outputs[0]},operation='MULTIPLY').outputs[0],'Emission Strength')
    lathe(rings,paper,parent=b,n=128); lathe([(0,0),(6.4,0),(6.4,2),(5.4,2.7),(0,2.7)],mat('lb',color=(.012,.01,.01),rough=.3,coat=.5),parent=b); lathe([(0,29.4),(5,29.4),(5.2,30.6),(3.4,30.8),(3.3,30),(0,30)],mat('lb2',color=(.012,.01,.01),rough=.3,coat=.5),parent=b)
    gltf('potted_plant_04',(-73,18,0),1.0,1.1)
    area((-52,-95,70),(-40,16,18),26,260,(1,.90,.78),spread=rad(34)).visible_glossy=False
    area((-140,-110,110),(0,10,10),60,520,(.45,.62,1)); area((60,-150,90),(5,5,10),90,330,(1,.66,.42)); area((-30,150,120),(-10,42,50),200,1500,(.50,.58,1)); area((-70,-150,60),(-30,10,16),70,520,(1,.80,.64)).visible_glossy=False
    camera((-2,-150,52),(-2,20,25.5),44,f=4.5,focus=(2,6,16)); return .1,'AgX - Medium High Contrast'
if __name__=='__main__':
    a=sys.argv[1:]; which,w,spp,out=a[0],int(a[1]),int(a[2]),a[3]
    ex,look=globals()[which](); render(out,w,round(w*9/16),spp,exposure=ex,look=look)
