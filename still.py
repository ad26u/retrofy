import sys; a=sys.argv[sys.argv.index("--")+1:]; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import room2,themes; from kit import *
R=themes.ALL[a.pop(0)](); g=gpu(); C.scene.cycles.denoising_use_gpu=bool(g); C.scene.render.use_persistent_data=True; ex,look=R.look
for t in a[2:]:
    room2.pose(R,None if t=='rest' else float(t)); render(f'{a[1]}_{t}.png',int(a[0]),int(a[0])*9//16,40 if g else 8,exposure=ex,look=look); print('SHOT',t,flush=True)
