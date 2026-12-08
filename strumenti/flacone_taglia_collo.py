"""Blender: toglie il collo dal flacone ridotto (taglio piano a quota z) e salva le texture per costruire la maschera del vetro.
Uso: Blender -b --factory-startup --python strumenti/flacone_taglia_collo.py -- ingresso.glb uscita.glb cartella_texture quota_z"""
import bpy, sys, os, bmesh
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; src, dst, tex, z = a[0], a[1], a[2], float(a[3])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
o = [x for x in bpy.context.scene.objects if x.type == 'MESH'][0]
bpy.context.view_layer.objects.active = o; o.select_set(True)
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
# profilo: larghezza in x a varie quote, per capire dove finisce la roccia e comincia il collo
import collections
P = collections.defaultdict(lambda: [9, -9])
for v in o.data.vertices:
    k = round(v.co.z * 50) / 50; P[k][0] = min(P[k][0], v.co.x); P[k][1] = max(P[k][1], v.co.x)
for k in sorted(P):
    if k > 0.6: print('PROFILO z', k, 'x', round(P[k][0], 3), round(P[k][1], 3))
bm = bmesh.new(); bm.from_mesh(o.data)
g = bm.verts[:] + bm.edges[:] + bm.faces[:]
r = bmesh.ops.bisect_plane(bm, geom=g, plane_co=Vector((0, 0, z)), plane_no=Vector((0, 0, 1)), clear_outer=True)
bord = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
bmesh.ops.holes_fill(bm, edges=bord)
bm.to_mesh(o.data); bm.free()
for im in bpy.data.images:
    if im.size[0]:
        im.filepath_raw = os.path.join(tex, 'flacone-' + im.name + '.png'); im.file_format = 'PNG'; im.save()
        print('TEX', im.name, list(im.size))
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_image_format='WEBP', export_image_quality=85)
