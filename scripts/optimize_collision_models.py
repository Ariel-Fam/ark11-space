"""Optimize the supplied '3d Models' collection without overwriting sources.
Run with Blender --background --python scripts/optimize_collision_models.py.
"""
import bpy, json, os
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
source_dir = os.environ.get('ARK11_COLLISION_SOURCE_DIR')
if not source_dir:
    raise SystemExit('Set ARK11_COLLISION_SOURCE_DIR to an external directory containing the original 13 GLBs.')
SOURCE = Path(source_dir).expanduser().resolve()
OUTPUT = ROOT / 'public/models/web/collision'
OUTPUT.mkdir(exist_ok=True)
NAMES = ['computePod','insustrialCrate','rocket','rover','shipBasin','shipBasin2',
         'helipad','hqBase','hqBase2','astronautGroup','roverStan','ufo','rocketStall']
missing = [name for name in NAMES if not (SOURCE / (name + '.glb')).is_file()]
if missing:
    raise SystemExit('Missing source models: ' + ', '.join(missing))
if SOURCE == OUTPUT.resolve():
    raise SystemExit('Use original source files, not the optimized output directory.')
report = []
for name in NAMES:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    source = SOURCE / (name + '.glb')
    bpy.ops.import_scene.gltf(filepath=str(source))
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    original = sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes)
    budget = 6000 if name not in ['rocketStall','astronautGroup'] else 9000
    for obj in meshes:
        bpy.context.view_layer.objects.active = obj
        # Imported UV/normal splits can prevent decimation. Weld coincident
        # vertices while keeping corner UV data before simplifying the surface.
        weld = obj.modifiers.new('Weld redundant vertices','WELD')
        weld.merge_threshold = max(obj.dimensions) * 0.000005
        bpy.ops.object.modifier_apply(modifier=weld.name)
        triangles = sum(len(p.vertices)-2 for p in obj.data.polygons)
        target = max(100, budget * triangles / max(original,1))
        if triangles > target:
            decimate = obj.modifiers.new('Web collision visual','DECIMATE')
            decimate.ratio = target / triangles
            bpy.ops.object.modifier_apply(modifier=decimate.name)
    for img in bpy.data.images:
        w,h = img.size
        if max(w,h)>512:
            ratio = 512 / max(w,h)
            img.scale(max(1,round(w*ratio)),max(1,round(h*ratio)))
    target = OUTPUT / (name+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_animations=False,
                             export_cameras=False,export_lights=False)
    count = sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes)
    item = {'name':name,'sourceBytes':source.stat().st_size,'bytes':target.stat().st_size,
            'sourceTriangles':original,'triangles':count}
    report.append(item)
    (OUTPUT/'manifest.json').write_text(json.dumps(report,indent=2)+'\n')
    print('OPTIMIZED',json.dumps(item),flush=True)

# Imported scan fragments may prevent the first decimation reaching its budget.
import runpy
runpy.run_path(str(ROOT / 'scripts/refine_collision_models.py'))
runpy.run_path(str(ROOT / 'scripts/rebuild_fragmented_models.py'))
