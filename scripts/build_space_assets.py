"""Run via blender_bridge.py from this repo, or Blender --background --python.
Creates an isolated asset scene; never deletes the user's scene.
"""
import bpy, math, random
from pathlib import Path
from mathutils import Vector
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/models/space-kit.glb'
previous = bpy.context.window.scene
old = bpy.data.scenes.get('ARK11 Space Kit')
if old and old != previous:
    for obj in list(old.objects):
        if len(obj.users_scene) == 1: bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.scenes.remove(old)
scene = bpy.data.scenes.new('ARK11 Space Kit')
bpy.context.window.scene = scene
parts = []
assets = []

def paint(obj, color):
    attr = obj.data.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
    rng = random.Random(42)
    for poly in obj.data.polygons:
        shade = rng.uniform(.86, 1.08)
        for i in poly.loop_indices:
            attr.data[i].color = tuple(min(1, c*shade) for c in color) + (1,)
    parts.append(obj)
    return obj

def sphere(pos, scale, color, subdivisions=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdivisions, radius=1, location=pos)
    obj = bpy.context.object
    obj.scale = scale
    return paint(obj, color)

def box(pos, scale, color):
    bpy.ops.mesh.primitive_cube_add(size=2, location=pos)
    obj = bpy.context.object
    obj.scale = scale
    bevel = obj.modifiers.new('Machined edges', 'BEVEL'); bevel.width = .08; bevel.segments = 1
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    return paint(obj, color)

def cylinder(pos, radius, depth, color, rotation=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=radius, depth=depth, location=pos, rotation=rotation)
    return paint(bpy.context.object, color)

def torus(pos, radius, tube, color, rotation=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_segments=24, minor_segments=6, location=pos, major_radius=radius, minor_radius=tube, rotation=rotation)
    return paint(bpy.context.object, color)

def finish(name):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in parts: obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    obj = bpy.context.object; obj.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    assets.append(obj); parts.clear()
    obj.select_set(False)

rock_colors = [(.24,.20,.18),(.30,.25,.32),(.17,.22,.28),(.36,.28,.20)]
for variant in range(4):
    rng = random.Random(110+variant)
    obj = sphere((0,0,0),(1,1,1),rock_colors[variant],3)
    craters = [Vector((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-1,1))).normalized() for _ in range(7)]
    for vert in obj.data.vertices:
        direction = vert.co.normalized()
        noise = math.sin(direction.x*11+variant)*math.cos(direction.y*9)*math.sin(direction.z*13)*.09
        dent = sum(.16 * math.exp(-((direction-c).length/.21)**2) for c in craters)
        vert.co *= 1 + noise - dent
        vert.co.x *= [1,.82,1,.75][variant]
        vert.co.z *= [.77,1,.68,.92][variant]
    finish('Asteroid'+str(variant))
metal=(.24,.32,.40); dark=(.045,.065,.09); orange=(.95,.32,.055); blue=(.06,.24,.46)
# Derelict relay: armored hub, broken segmented solar wings and antenna.
cylinder((0,0,0),.48,1.3,metal)
for side in [-1,1]:
    box((side*.85,0,0),(.62,.42,.045),dark)
    for x in range(3):
        box((side*(.42+x*.37),0,.06),(.15,.37,.025),blue)
cylinder((0,0,.92),.05,.65,metal)
sphere((0,0,1.24),(.14,.14,.12),orange)
finish('Relay')
# Abandoned propellant tank with reinforcing hoops, nozzle and warning bands.
cylinder((0,0,0),.65,1.6,metal)
sphere((0,0,.8),(.65,.65,.3),metal)
sphere((0,0,-.8),(.65,.65,.3),metal)
for z in [-.6,.6]: torus((0,0,z),.66,.08,orange)
cylinder((0,0,1.16),.22,.25,dark)
finish('Tank')
# Broken engine bell / reactor debris.
cylinder((0,0,.3),.52,1.0,metal)
bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=.95, radius2=.48, depth=.8, location=(0,0,-.55))
paint(bpy.context.object,dark)
for z in [-.9,-.35,.65]: torus((0,0,z),.9 if z==-.9 else .53,.06,orange)
for angle in range(0,360,90):
    a=math.radians(angle)
    box((math.cos(a)*.56,math.sin(a)*.56,.15),(.10,.10,.65),metal)
finish('Engine')
# Collectible fuel cell: pressure vessel, luminous contents, cage and coupling.
cylinder((0,0,0),.45,1.4,(.12,.65,.72))
for z in [-.75,.75]:
    cylinder((0,0,z),.59,.18,metal)
    torus((0,0,z),.51,.06,orange)
for a in [0,math.pi/2,math.pi,3*math.pi/2]:
    box((math.cos(a)*.47,math.sin(a)*.47,0),(.065,.065,.65),metal)
cylinder((0,0,.96),.22,.25,orange)
torus((0,0,1.12),.22,.055,metal)
finish('FuelCell')
# One material and baked vertex colors keep each asset to a single draw call.
mat=bpy.data.materials.new('ARK11 Vertex Alloy'); mat.use_nodes=True
nodes=mat.node_tree.nodes; bsdf=nodes.get('Principled BSDF')
color=nodes.new('ShaderNodeVertexColor'); color.layer_name='Color'
mat.node_tree.links.new(color.outputs['Color'],bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value=.78
for obj in assets: obj.data.materials.clear(); obj.data.materials.append(mat)
bpy.ops.object.select_all(action='DESELECT')
for obj in assets: obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT), export_format='GLB', use_selection=True, use_active_scene=True, export_animations=False)
# Background: keep supplied source and export a web-sized HDR.
source=ROOT/'public/scace.hdr'
if source.exists():
    hdr=bpy.data.images.load(str(source),check_existing=False)
    hdr.scale(2048,1024); hdr.filepath_raw=str(ROOT/'public/space.hdr'); hdr.file_format='HDR'; hdr.save()
    bpy.data.images.remove(hdr)
result={'assets': [o.name for o in assets], 'triangles': sum(len(o.data.polygons) for o in assets), 'bytes': OUT.stat().st_size}
bpy.context.window.scene=previous
