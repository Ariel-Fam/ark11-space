"""Blender background job: preserve originals, export bounded web assets."""
import bpy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
output=ROOT/'public/models/web'; output.mkdir(exist_ok=True)
for name, budget in [('spaceship',18000),('ufo',9000),('AmethystCluster',3000),('whiteOrb',1200)]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ROOT/'public/models'/f'{name}.glb'))
    for obj in list(bpy.context.scene.objects):
        if obj.type != 'MESH': continue
        bpy.context.view_layer.objects.active=obj
        triangles=sum(len(p.vertices)-2 for p in obj.data.polygons)
        if triangles>budget:
            modifier=obj.modifiers.new('Web polygon budget','DECIMATE'); modifier.ratio=budget/triangles
            bpy.ops.object.modifier_apply(modifier=modifier.name)
    for img in bpy.data.images:
        w,h=img.size
        if max(w,h)>1024:
            ratio=1024/max(w,h); img.scale(int(w*ratio),int(h*ratio))
    bpy.ops.export_scene.gltf(filepath=str(output/f'{name}.glb'),export_format='GLB',export_animations=False)
    print('OPTIMIZED',name,(output/f'{name}.glb').stat().st_size,flush=True)
