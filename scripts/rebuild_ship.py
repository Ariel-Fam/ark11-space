"""Bake the original ship onto a continuous, bounded web mesh; retain the source."""
import bpy, math
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(ROOT/'public/models/spaceship.glb'))
high = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
bpy.context.view_layer.objects.active = high
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
extent = max(high.dimensions)
low = high.copy(); low.data = high.data.copy(); bpy.context.collection.objects.link(low)
low.name = 'FlightShip'
bpy.ops.object.select_all(action='DESELECT'); low.select_set(True); bpy.context.view_layer.objects.active = low
remesh = low.modifiers.new('Continuous hull', 'REMESH'); remesh.mode = 'VOXEL'; remesh.voxel_size = extent/360; remesh.use_smooth_shade = True
bpy.ops.object.modifier_apply(modifier=remesh.name)
count = sum(len(p.vertices)-2 for p in low.data.polygons)
assert count > 0
modifier = low.modifiers.new('Flight detail budget', 'DECIMATE'); modifier.ratio = min(1, 55000/count)
bpy.ops.object.modifier_apply(modifier=modifier.name)
while low.data.uv_layers: low.data.uv_layers.remove(low.data.uv_layers[0])
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.008); bpy.ops.object.mode_set(mode='OBJECT')
material = bpy.data.materials.new('Opaque ship hull'); material.use_nodes = True
bsdf = material.node_tree.nodes.get('Principled BSDF'); bsdf.inputs['Roughness'].default_value = .48; bsdf.inputs['Metallic'].default_value = .35
low.data.materials.clear(); low.data.materials.append(material)
scene = bpy.context.scene; scene.render.engine = 'CYCLES'; scene.cycles.samples = 4
scene.render.bake.use_selected_to_active = True; scene.render.bake.cage_extrusion = extent*.008; scene.render.bake.max_ray_distance = extent*.025
scene.render.bake.margin = 12
high.select_set(True); low.select_set(True); bpy.context.view_layer.objects.active = low
for label, bake_type, socket in [('HullColor', 'DIFFUSE', 'Base Color'), ('HullNormal', 'NORMAL', 'Normal')]:
 image = bpy.data.images.new(label, width=2048, height=2048, alpha=False)
 if bake_type == 'NORMAL': image.colorspace_settings.name = 'Non-Color'
 tex = material.node_tree.nodes.new('ShaderNodeTexImage'); tex.image = image; material.node_tree.nodes.active = tex
 scene.render.bake.use_pass_direct = False; scene.render.bake.use_pass_indirect = False; scene.render.bake.use_pass_color = True
 bpy.ops.object.bake(type=bake_type)
 if bake_type == 'NORMAL':
  normal = material.node_tree.nodes.new('ShaderNodeNormalMap'); material.node_tree.links.new(tex.outputs['Color'], normal.inputs['Color']); material.node_tree.links.new(normal.outputs['Normal'], bsdf.inputs[socket])
 else: material.node_tree.links.new(tex.outputs['Color'], bsdf.inputs[socket])
 image.pack()
high.select_set(False)
path = ROOT/'public/models/web/spaceship-flight.glb'
bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True, export_animations=False, export_tangents=True)
print('SHIP', path.stat().st_size, 'bytes;', sum(len(p.vertices)-2 for p in low.data.polygons), 'triangles', flush=True)
