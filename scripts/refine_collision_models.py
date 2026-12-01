"""Second pass for imported models with fragmented surfaces that limit decimation."""
import bpy, json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
output=ROOT/'public/models/web/collision'
report=json.loads((output/'manifest.json').read_text())
for item in report:
    if item['triangles']<=18000: continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    path=output/(item['name']+'.glb')
    bpy.ops.import_scene.gltf(filepath=str(path))
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    for obj in meshes:
        bpy.context.view_layer.objects.active=obj
        bpy.ops.object.select_all(action='DESELECT');obj.select_set(True)
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        for tolerance in [.00005,.0002,.0005]:
            count=sum(len(p.vertices)-2 for p in obj.data.polygons)
            if count<=18000: break
            weld=obj.modifiers.new('Consolidate scan fragments','WELD')
            weld.merge_threshold=max(obj.dimensions)*tolerance
            bpy.ops.object.modifier_apply(modifier=weld.name)
            count=sum(len(p.vertices)-2 for p in obj.data.polygons)
            decimate=obj.modifiers.new('Bound web detail','DECIMATE');decimate.ratio=min(1,9000/max(count,1))
            bpy.ops.object.modifier_apply(modifier=decimate.name)
            obj.data.validate()
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_animations=False,export_cameras=False,export_lights=False)
    item['bytes']=path.stat().st_size
    item['triangles']=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes)
    print('REFINED',item,flush=True)
(output/'manifest.json').write_text(json.dumps(report,indent=2)+'\n')
