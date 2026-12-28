import sys,os,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import rooms; from kit import *
ex,look=rooms.vinyls(); print('GPU',gpu(),flush=True); C.scene.render.use_persistent_data=True; C.scene.cycles.denoising_use_gpu=True
for w,s in ((640,16),(2560,64),(2560,64)):
    t=time.time(); render(HERE+f'/out/bench_{w}.png',w,w*9//16,s,exposure=ex,look=look); print('TIME',w,s,round(time.time()-t,1),flush=True)
