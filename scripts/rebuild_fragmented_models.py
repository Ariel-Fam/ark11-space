"""Rebuild pathological fragmented scans and bake their base color for web use."""
import bpy,json,math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
output=ROOT/'public/models/web/collision'
report=json.loads((output/'manifest.json').read_text())
for item in report:
    if item['triangles']<100000: continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    path=output/(item['name']+'.glb')
    bpy.ops.import_scene.gltf(filepath=str(path))
    high=next(o for o in bpy.context.scene.objects if o.type=='MESH')
    bpy.context.view_layer.objects.active=high
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    extent=max(high.dimensions)
    low=high.copy();low.data=high.data.copy();bpy.context.collection.objects.link(low)
    low.name=item['name']+'Web'
    bpy.ops.object.select_all(action='DESELECT');low.select_set(True);bpy.context.view_layer.objects.active=low
    remesh=low.modifiers.new('Continuous web surface','REMESH');remesh.mode='VOXEL';remesh.voxel_size=extent/180;remesh.use_smooth_shade=True
    bpy.ops.object.modifier_apply(modifier=remesh.name)
    count=sum(len(p.vertices)-2 for p in low.data.polygons)
    if count==0:raise RuntimeError('Empty remesh: '+item['name'])
    decimate=low.modifiers.new('Web detail','DECIMATE');decimate.ratio=min(1,9000/count)
    bpy.ops.object.modifier_apply(modifier=decimate.name)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.015);bpy.ops.object.mode_set(mode='OBJECT')
    image=bpy.data.images.new(item['name']+'BakedColor',width=1024,height=1024)
    material=bpy.data.materials.new('Baked web alloy');material.use_nodes=True
    bsdf=material.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Roughness'].default_value=.7;bsdf.inputs['Metallic'].default_value=.15
    tex=material.node_tree.nodes.new('ShaderNodeTexImage');tex.image=image;material.node_tree.nodes.active=tex
    low.data.materials.clear();low.data.materials.append(material)
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=1
    scene.render.bake.use_selected_to_active=True;scene.render.bake.cage_extrusion=extent*.02;scene.render.bake.max_ray_distance=extent*.06
    scene.render.bake.use_pass_direct=False;scene.render.bake.use_pass_indirect=False;scene.render.bake.use_pass_color=True;scene.render.bake.margin=8
    high.select_set(True);low.select_set(True);bpy.context.view_layer.objects.active=low
    bpy.ops.object.bake(type='DIFFUSE')
    material.node_tree.links.new(tex.outputs['Color'],bsdf.inputs['Base Color']);image.pack()
    high.select_set(False)
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_animations=False,export_cameras=False,export_lights=False)
    item['bytes']=path.stat().st_size;item['triangles']=sum(len(p.vertices)-2 for p in low.data.polygons);item['rebuiltSurface']=True
    print('REBUILT',item,flush=True)
(output/'manifest.json').write_text(json.dumps(report,indent=2)+'\n')
