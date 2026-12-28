# blender -b --factory-startup -P globe.py -- <room> <out.png> <folder>    where the lit globe of the lamp can be seen, at rest and in every picture of the change: white on black
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import room2,themes; from kit import *
era,out,each=sys.argv[sys.argv.index('--')+1:][:3]; R=themes.ALL[era](); sc=C.scene; r=sc.render; gpu(); room2.pose(R,None)
for m in D.materials:
    if not m.node_tree: continue
    t=m.node_tree; o=next((q for q in t.nodes if q.type=='OUTPUT_MATERIAL'),None)
    if not o: continue
    e=t.nodes.new('ShaderNodeEmission'); v=float(m.name.split('.')[0]=='ball'); e.inputs[0].default_value=(v,v,v,1)
    for q in t.nodes:
        if q.type=='OUTPUT_MATERIAL': t.links.new(e.outputs[0],q.inputs['Surface'])
for o in D.objects:
    if o.type=='LIGHT': o.hide_render=True
w=sc.world
if w and w.node_tree:
    for q in w.node_tree.nodes:
        if q.type=='BACKGROUND': q.inputs[1].default_value=0
sc.use_nodes=False; sc.view_settings.view_transform='Raw'; sc.view_settings.look='None'; sc.view_settings.exposure=0; sc.cycles.samples=64; sc.cycles.use_denoising=False; r.film_transparent=False
r.resolution_x,r.resolution_y,r.resolution_percentage=2560,1440,100; r.use_border=False; r.filepath=os.path.abspath(out); 
if not os.path.exists(r.filepath): bpy.ops.render.render(write_still=True)
r.use_persistent_data=True; r.resolution_x,r.resolution_y=1920,1080; sc.cycles.samples=24; os.makedirs(each,exist_ok=True); r.image_settings.color_mode='BW'
for i in range(round(R.len*60)+1): room2.pose(R,i/60); r.filepath=os.path.abspath(f'{each}/g{i:03d}.png'); bpy.ops.render.render(write_still=True)
print('MASKS',flush=True)
