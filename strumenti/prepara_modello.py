"""Blender: importa un GLB grezzo di Seed3D, lo riduce, rimpicciolisce le texture, esporta un GLB leggero e rende 4 viste di controllo.
Uso: Blender -b --factory-startup --python strumenti/prepara_modello.py -- grezzo.glb uscita.glb cartella_controllo [triangoli] [lato_texture]"""
import bpy, sys, os, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
src, dst, ctl = a[0], a[1], a[2]
tri = int(a[3]) if len(a) > 3 else 60000
lato = int(a[4]) if len(a) > 4 else 2048
nome = os.path.splitext(os.path.basename(dst))[0]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in ms: o.select_set(True)
bpy.context.view_layer.objects.active = ms[0]
if len(ms) > 1: bpy.ops.object.join()
o = bpy.context.view_layer.objects.active
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
n0 = sum(len(p.vertices) - 2 for p in o.data.polygons)
if n0 > tri:
    m = o.modifiers.new('riduci', 'DECIMATE'); m.ratio = tri / n0
    bpy.ops.object.modifier_apply(modifier=m.name)
n1 = sum(len(p.vertices) - 2 for p in o.data.polygons)
bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
mn = Vector((min(v.x for v in bb), min(v.y for v in bb), min(v.z for v in bb)))
mx = Vector((max(v.x for v in bb), max(v.y for v in bb), max(v.z for v in bb)))
print('MODELLO', nome, 'triangoli', n0, '->', n1, 'min', [round(x, 4) for x in mn], 'max', [round(x, 4) for x in mx])
for im in bpy.data.images:
    if im.size[0] > lato: im.scale(lato, lato)
    print('TEXTURE', im.name, list(im.size))
o.name = nome
for ob in list(bpy.context.scene.objects):
    if ob != o: bpy.data.objects.remove(ob)
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_image_format='WEBP', export_image_quality=85, export_apply=True)
# viste di controllo
c = (mn + mx) / 2; r = (mx - mn).length / 2
sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'
sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'
sc.render.resolution_x = sc.render.resolution_y = 512; sc.render.film_transparent = False
w = bpy.data.worlds.new('w'); sc.world = w
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = r * 2.3
for k, (az, el) in {'fronte': (0, 5), 'trequarti': (35, 25), 'lato': (90, 5), 'retro': (180, 5), 'alto': (0, 89), 'sotto': (0, -89)}.items():
    az, el = math.radians(az), math.radians(el)
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    cam.location = c + d * r * 4
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(ctl, f'{nome}-{k}.png'); bpy.ops.render.render(write_still=True)
