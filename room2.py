# The Vinyls room, second build. Songs travel left to right: the next one leans on the wall, the one playing stands on its
# ledge, and the ones that are over lie on the pile. swap() moves everything one song on.
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from kit import *; import rooms, random
rad=math.radians; H2=hexc
def P(x,y,z,rx=0,ry=0,rz=0): return Matrix.Translation((x*U,y*U,z*U))@Euler((rad(rx),rad(ry),rad(rz)),'XYZ').to_matrix().to_4x4()
def smooth(t): t=max(0,min(1,t)); return t*t*t*(t*(6*t-15)+10)
def mixm(a,b,t):
    la,qa,sa=a.decompose(); lb,qb,sb=b.decompose(); return Matrix.LocRotScale(la.lerp(lb,t),qa.slerp(qb,t),sa.lerp(sb,t))
def path(keys,t):
    """keys: (time, matrix); eased between, and carried through the points in the middle"""
    if t<=keys[0][0]: return keys[0][1]
    if t>=keys[-1][0]: return keys[-1][1]
    # one ease over the whole way, Catmull-Rom through the places, so it never stops in the air
    T0,T1=keys[0][0],keys[-1][0]; u=smooth((t-T0)/(T1-T0)); w=T0+u*(T1-T0)
    for i in range(len(keys)-1):
        if keys[i][0]<=w<=keys[i+1][0]: break
    k=(w-keys[i][0])/(keys[i+1][0]-keys[i][0]); g=lambda j: keys[max(0,min(len(keys)-1,j))][1].to_translation()
    a,b,c,d=g(i-1),g(i),g(i+1),g(i+2); loc=.5*((2*b)+(c-a)*k+(2*a-5*b+4*c-d)*k*k+(3*b-a-3*c+d)*k**3)
    q=keys[i][1].to_quaternion().slerp(keys[i+1][1].to_quaternion(),k*k*(3-2*k)); return Matrix.LocRotScale(loc,q,None)
def sleeve0(name,cover):
    """a sleeve lying at its own origin (middle of its back), its cover on +z"""
    g=empty(); g.name='sleeve_'+name; pp=D.materials.get('paper') or mat('paper',color=(.75,.72,.66),rough=.7)
    slab(31.4,31.4,.38,pp,.12,.08,parent=g); c=card(31.3,31.3,picture('cv_'+name,T+cover,rough=.34,coat=.25,coatr=.2),at=(0,0,.385),parent=g); c.name='cover_'+name; return g,c

kids=lambda o:[o]+[k for c in o.children for k in kids(c)]
def dup(o,par=None):
    q=o.copy(); C.scene.collection.objects.link(q); q.parent=par
    if par: q.matrix_parent_inverse=o.matrix_parent_inverse.copy()
    for c in o.children: dup(c,q)
    return q
def show(o,on):
    for k in kids(o): k.hide_render=not on or bool(k.get('gone'))
def sleeve(name,cover,th=.38,m=None,rough=.34,w=31.4,r=.12):
    g=empty(); g.name='sleeve_'+name; slab(w,w,th,m or D.materials.get('paper') or mat('paper',color=(.75,.72,.66),rough=.7),r,.08,parent=g)
    c=card(w-.1,w-.1,picture('cv_'+name,T+cover,rough=max(.55,rough),coat=0,spec=.22),at=(0,0,th+.005),parent=g); c.name='cover_'+name; return g,c
def box_(name,cover,m,w,h,th,cw,ch,cx=0,cy=0,clear=None,hinge=False,tray=None,rough=.4):
    """a case lying on its back: body, and a front that carries the picture and may open on its left edge"""
    g=empty(); g.name='case_'+name; f=empty((-w/2,0,th),parent=g) if hinge else empty((-w/2,0,th),parent=g); g['lid']=f.name; k=lambda x:x+w/2
    pic=picture('cv_'+name,T+cover,rough=max(.5,rough),coat=0,spec=.22)
    if hinge:
        e=.22; slab(w,h,e,tray or m,.25,.06,parent=g)                                  # the back, then its low walls
        for x,y,a,b in ((-w/2+e/2,0,e,h),(w/2-e/2,0,e,h),(0,h/2-e/2,w,e),(0,-h/2+e/2,w,e)): slab(a,b,th-.35,clear or m,.08,.03,at=(x,y,.05),parent=g)
        slab(w,h,.24,clear or m,.25,.06,at=(k(0),0,-.26),parent=f); card(cw+.3,ch+.3,D.materials.get('leaf') or mat('leaf',color=(.8,.79,.76),rough=.7),at=(k(cx),cy,-.29),parent=f)
        c=card(cw,ch,pic,at=(k(cx),cy,.012),parent=f)
        if cx>.3: slab(cx*2-.5,h-.3,.05,mat('spine',color=(.03,.03,.035),rough=.35),.05,.02,at=(k(-w/2+cx),0,-.01),parent=f)
    else: slab(w,h,th,m,.35,.12,parent=g); c=card(cw,ch,pic,at=(k(cx),cy,.008),parent=f)
    c.name='cover_'+name; return g,c
def cases(R,files,now,nxt,off,pile,turn,n,kind):
    """the songs of a room whose music comes in cases; `kind` is what box_ needs"""
    th=kind['th']; R.now,R.next,R.off=now,nxt,off; R.kind=kind; R.sleeves={a:box_(a,f,**kind) for a,f in zip(('now','next','new'),files)}
    random.seed(8); R.place=[P(pile[0]+random.uniform(-.9,.9),pile[1]+random.uniform(-.9,.9),(i-1)*(th+.05),0,0,turn+random.uniform(-6,6)) for i in range(n+1)]
    R.pile=[box_('p%d'%i,files[(i+2)%len(files)],**kind) for i in range(n)]; R.top=R.pile[-1][1]
def songs(R,files,now,nxt,off,pile=(58,-3),turn=-13,th=.38,n=9,w=31.4,**k):
    """the songs in the room: the next one, the one on, the one after, and the pile of those that are over"""
    R.now,R.next,R.off=now,nxt,off; R.sleeves={a:sleeve(a,f,th,w=w,**k) for a,f in zip(('now','next','new'),files)}
    random.seed(8); R.place=[P(pile[0]+random.uniform(-1,1),pile[1]+random.uniform(-1,1),(i-1)*(th+.04),0,0,turn+random.uniform(-5,5)) for i in range(n+1)]
    R.pile=[sleeve('p%d'%i,files[(i+2)%len(files)],th,w=w,**k) for i in range(n)]; R.top=R.pile[-1][1]
def media(R,obj):
    for k in kids(obj): k['gone']=k.hide_render
    C.view_layer.update(); R.home=obj.matrix_world.copy(); obj.parent=None; obj.matrix_world=R.home; R.a=obj; R.b=dup(obj); show(R.b,False); C.view_layer.update()
def part(R,n): return next((o for o in R.dev[1] if o.name.split('.')[0]==n),None)
OUT=33
def pose(R,t):
    """the room t seconds into a change of song; None: at rest"""
    e=lambda a,b: smooth((t-a)/(b-a)); S=R.sleeves; s=R.home.to_scale()
    def at(o,m): o.matrix_world=Matrix.LocRotScale(m.to_translation(),m.to_quaternion(),s)
    if t is None: t=0
    R.open(e(0,.42)-e(2.62,3.0))
    if t<=0 or t>=R.len: pass
    for i,(g,c) in enumerate(R.pile): g.matrix_world=mixm(R.place[i+1],R.place[i],e(1.35,1.85))
    old=path([(.12,R.now),(.42,Matrix.Translation(Vector((0,-3,7))*U)@R.now),(.95,R.meet)],t) if t<.95 else path([(1.2,R.meet),(1.56,R.over),(1.94,R.place[-1])],t)
    S['now'][0].matrix_world=old; S['next'][0].matrix_world=path([(.8,R.next),(1.12,R.step),(1.6,R.now)],t); S['new'][0].matrix_world=path([(1.75,R.off),(2.75,R.next)],t)
    if R.hinge or not R.one:
        ax=R.axis; inside=lambda m,out: m@P(ax[0]*out,ax[1]*out,R.deep+ax[2]*out)@R.slot; O=R.far
        if R.hinge:   # the case opens like a book for it, and closes again
            lid=lambda g,k: setattr(D.objects[g['lid']],'rotation_euler',(0,rad(-R.hinge)*k,0))
            lid(S['now'][0],e(.62,.95)-e(1.12,1.36)); lid(S['next'][0],e(1.5,1.78)-e(2.05,2.4))
        a=path([(.26,R.home)]+[(.26+.4*(i+1)/len(R.out),m) for i,m in enumerate(R.out)]+[(.95,inside(R.meet,O))],t) if t<.95 else inside(old,O*(1-e(.95,1.2)))
        at(R.a,a); show(R.a,t<(1.4 if R.hinge else 1.2)); show(R.b,1.5<t)
        if t>1.5: at(R.b,inside(S['next'][0].matrix_world,0) if t<1.62 else path([(1.62,inside(R.now,0)),(1.92,inside(R.now,O))]+[(1.92+.5*(i+1)/len(R.out),m) for i,m in enumerate(reversed(R.out))]+[(2.66,R.home)],t))
    else: at(R.a,R.lift(e(.75,1.5)-e(2.0,2.8),t))
    if t>=R.len-.001: S['now'][0].matrix_world=R.place[-1]
    C.view_layer.update()
def rest(R): pose(R,None)
def flying(R,ups,deep,slot=Matrix.Identity(4)):
    """how what is played gets out of the player: places above it (cm), standing as it stood"""
    h=R.home; q=h.to_quaternion().to_matrix().to_4x4(); l=h.to_translation()/U; R.out=[Matrix.Translation(Vector((l.x+x,l.y+y,l.z+z))*U)@q for x,y,z in ups]; R.deep=deep; R.slot=slot; R.one=False
class Room:
    len=3.1; open=staticmethod(lambda k:0); one=False; hinge=0; axis=(1,0,0); far=OUT
def usual(R,lean=80,ledge=2.1,back=77):
    R.meet=P(24,-16,34,64,0,-5); R.over=P(48,-9,24,28,0,-11); R.step=P(-54,2,9,78,0,8)@P(0,15.7,0)
def ledge(m,x,y,w,z=2.1,d=7.5,turn=6.9): slab(w,d,z,m,.5,.25,at=(x,y,0),rot=(0,0,rad(turn)))
def on(x,y,h,z=2.1,lean=78,turn=6.9): return P(x,y,0,0,0,turn)@P(0,-1.2,z,lean)@P(0,h/2+.05,0)
def stand(z,lean=80,off=-.4): return P(-36,19,0,0,0,6.9)@P(0,-1.55,z,lean)@P(0,15.7,off)
def leaning(x,y=37,lean=77): return P(x,y,0,0,0,9)@P(0,-7.6,.1,lean)@P(0,15.7,0)
def sun(at,to,w,power,color,bars,spread=60,k=.42,**kw):
    area(at,to,w,power,color,spread=rad(spread),**kw); p,q=Vector(at),Vector(to); h=empty(p.lerp(q,k)); h.rotation_euler=(q-p).to_track_quat('-Z','Y').to_euler(); m=mat('bar',color=(.02,.02,.02),rough=.9)
    for x,y,a,b in bars: o=card(a,b,m,at=(x,y,0),parent=h); o.visible_camera=False
    return h
def vinyls():
    R=Room(); base((.02,.028,.045),.35)
    wall,n,c=photo('wall','beige_wall_001',150,tint=H2('#efd6b4'),hsv=(.5,1,1.35),nor=1.5,radd=.1); card(700,400,wall,at=(0,42,0),rot=(rad(90),0,0))
    desk,_,_=photo('desk','black_walnut_veneer_02',110,tint=H2('#d89a70'),hsv=(.5,1.15,1.5),rmul=.62,radd=.02,nor=.6,coat=.35,coatr=.22); slab(300,68,4,desk,.6,.5,at=(0,2,-4))
    # fronts of the sideboard, so the picture has a floor to stand on
    slab(300,60,40,desk,.6,.4,at=(0,4,-44.6)); gapm=mat('gap',color=(.01,.008,.006),rough=.9); brass=smudge(mat('lampbrass',color=H2('#c99548'),metal=1,rough=.25),.2,.34)
    for x in (-90,-30,30,90): slab(.35,1,34,gapm,.05,.02,at=(x,-26.0,-42)); 
    for x in (-60,0,60): lathe([(0,0),(.5,0),(.5,1.2),(1.1,1.7),(1.1,2.1),(0,2.2)],brass,at=(x,-26.2,-12),rot=(rad(90),0,0),n=48)
    R.dev=rooms.turntable_app((10,9,0))
    media(R,part(R,'media0')); part(R,'part_swing').rotation_mode='XYZ'; part(R,'part_swing').rotation_euler.z=.03; part(R,'part_lift').rotation_mode='XYZ'; part(R,'part_lift').rotation_euler.x=-.06; flying(R,[(0,0,7),(-3,-2,19)],.06)
    # the ledge
    ew,_,_=photo('ledge','european_walnut_veneer_05',50,tint=H2('#c98f62'),nor=.4,rmul=.7,coat=.2); st=empty((-36,19,0),(0,0,.12)); slab(34,7.5,2.1,ew,.5,.25,parent=st); slab(33,.35,.9,mat('lip',color=H2('#d3a357'),metal=1,rough=.22),.1,.05,at=(0,-2.4,2.0),parent=st)
    songs(R,['c0.jpg','c1.jpg','c3.jpg'],stand(2.1),leaning(-77),leaning(-128)); usual(R)
    # lamp
    lx,ly=68,28; lp=empty((lx,ly,0)); lathe([(0,0),(8.2,0),(8.4,.25),(8.4,1.3),(8,1.7),(1.6,2.1),(1.1,2.8),(1.0,24),(0,24)],brass,parent=lp)
    gl=mat('opal',color=(1,.9,.75),rough=.3,coat=.6,coatr=.08); n=N(gl); lw=n.add('ShaderNodeLayerWeight',{'Blend':.35}); tc=n.add('ShaderNodeTexCoord'); sz=n.add('ShaderNodeSeparateXYZ',{0:tc.outputs['Object']})
    hot=n.add('ShaderNodeMapRange',{0:sz.outputs[2],1:0,2:1.1,3:1.0,4:.34}); fz=n.add('ShaderNodeMapRange',{0:lw.outputs[1],1:0,2:1,3:1.,4:.45}); pw=n.add('ShaderNodeMath',{0:hot.outputs[0],1:fz.outputs[0]},operation='MULTIPLY')
    n.b.inputs['Emission Color'].default_value=(1,.50,.19,1); lpz=n.add('ShaderNodeLightPath'); R.opal=n.add('ShaderNodeMapRange',{0:lpz.outputs[0],1:0,2:1,3:36.,4:7.5}); em=n.add('ShaderNodeMath',{0:pw.outputs[0],1:R.opal.outputs[0]},operation='MULTIPLY'); n.to(em.outputs[0],'Emission Strength')
    r_=12.5; dome=[(r_*math.cos(t)**.8 if t<math.pi/2-.001 else 0,11.5*math.sin(t)) for t in (i/40*math.pi/2 for i in range(41))]
    lathe([(r_-.6,.1),(r_-.1,-.25)]+dome,gl,at=(0,0,19.5),parent=lp,n=160); lathe([(0,0),(.9,0),(.7,.8),(0,1)],brass,at=(0,0,30.9),parent=lp,n=48)
    b=D.lights.new('bulb','POINT'); b.energy=80; b.color=(1,.56,.25); b.shadow_soft_size=.3; bo=D.objects.new('bulb',b); bo.location=(lx*U,ly*U,2.45); link(bo); R.bulb=b
    gltf('potted_plant_04',(-57,33,0),.8,.6)
    # moonlight through a blind
    s_,q_=(-200,-150,175),(-20,42,52); area(s_,q_,9,3600,(.42,.6,1.),spread=rad(54)); bl=mat('blind',color=(.02,.02,.02),rough=.9); p=Vector(s_); q=Vector(q_); hold=empty(p.lerp(q,.42)); hold.rotation_euler=(q-p).to_track_quat('-Z','Y').to_euler()
    S_=[]
    for i in range(-12,13): o=card(170,3.0,bl,at=(0,i*5.4,0),parent=hold); o.visible_camera=False; S_.append((o,i))
    def sway(u):
        for o,i in S_: o.location=((.9*math.sin(u+i*.12)-.9*math.sin(i*.12))*U,(i*5.4+.35*(math.sin(u*2+i*.3)-math.sin(i*.3)))*U,0); o.rotation_euler=(.10*(math.sin(u+i*.2)-math.sin(i*.2)),0,.006*math.sin(u))
    R.sway=sway
    for x in (-52,0,52): o=card(3,150,bl,at=(x,0,.1),parent=hold); o.visible_camera=False
    area((-20,-190,140),(0,20,20),180,230,(1,.70,.46)); area((-60,-130,34),(10,0,6),80,190,(1,.80,.60),size_y=18); area((5,39,-3),(5,42.5,30),270,85,(1,.52,.22),size_y=3)
    # a small picture light on the ledge, as a gallery would have
    area((-44,-60,92),(-36,18,18),12,95,(1,.86,.66),spread=rad(30)).visible_glossy=False
    camera((0,-192,62),(0,20,27),44,f=8,focus=(4,4,14)); R.look=(0,'AgX - Medium High Contrast'); R.words=(-57,69,62,42); rest(R); return R
