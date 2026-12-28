# Exporta ../MODELO_3D/MODELO_COMBUSTIBLE.blend a web/src/modelo.glb. No modifica ni guarda el .blend.
# Uso, desde la carpeta web:  pnpm modelo
import bpy, bmesh, math, os, re

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(os.path.dirname(AQUI), 'src', 'modelo.glb')
CAPAS = {'01': 'tanque', '02': 's1', '03': 's2', '04': 'comun', '05': 'bomba', '06': 'valvula', '07': 'generador', '08': 'tablero',
         '09': 'sensor', '10A': 'c-sen1', '10B': 'c-sen2', '10C': 'c-senr', '10D': 'c-bom1', '10E': 'c-bom2', '10F': 'c-val',
         '12': 'obra', '13': 'pozo', '14': 'muro'}
TOPE = (('VALVULA CHECK', 1500), ('90deg', 420), ('BOMBA', 4200), ('LLAVE DE BOLA', 520))   # triángulos por pieza en la web


def destino(o):
    """Devuelve (nombre, capa) de la pieza web a la que pertenece el objeto, o None si no va a la web."""
    n = re.sub(r'\.\d{3}$', '', o.name)
    k = o.users_collection[0].name.split(' ')[0]
    if k == '11':   # solo los rótulos pintados sobre los equipos; los demás son etiquetas HTML
        m = re.match(r'Rotulo tanque (\d)', n)
        if m: return f'Rotulo tanque {m[1]}', 'tanque'
        if n.startswith('Rotulo G-C-'): return n, 'generador'
        if n.startswith(('Rotulo TABLERO', 'Rotulo REPARTICION')): return n, 'tablero'
        return (n, 'obra') if n == 'Rotulo C3' else None
    c = CAPAS.get(k)
    if c is None: return None
    if c in ('s1', 's2', 'comun'): return {'s1': 'Tuberia sistema 1', 's2': 'Tuberia sistema 2', 'comun': 'Tuberia comun'}[c], c
    if c == 'generador':
        g = n[:6]
        if n.endswith('losa'): return f'Losa {g}', 'obra'
        return (f'Tanque diario {g}' if 'tanque diario' in n else g), c
    if c == 'tablero': return re.match(r'TABLERO BOMBEO \d|REPARTICION', n)[0], c
    if c == 'sensor': return n[:7].strip(), c
    if c == 'pozo': return ('Electrocanal' if n.startswith('Electrocanal') else re.sub(r' tramo \d', '', n)), c
    if c == 'valvula': return o.name, c
    return n, c


def aligera(me):
    tope = next((t for p, t in TOPE if me.name.startswith(p)), None)
    if not tope: return
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.triangulate(bm, faces=bm.faces)
    n = len(bm.faces); bm.to_mesh(me); bm.free()
    if 'custom_normal' in me.attributes: me.attributes.remove(me.attributes['custom_normal'])
    if n > tope:
        t = bpy.data.objects.new('tmp', me); bpy.context.scene.collection.objects.link(t)
        m = t.modifiers.new('d', 'DECIMATE'); m.ratio = tope / n
        nuevo = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bm = bmesh.new(); bm.from_mesh(nuevo); bm.to_mesh(me); bm.free()
        bpy.data.objects.remove(t); bpy.data.meshes.remove(nuevo)
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38))


def elige(L):
    bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]


grupos = {}
for o in list(bpy.data.objects):
    d = destino(o) if o.type in ('MESH', 'CURVE', 'FONT') else None
    if d is None: bpy.data.objects.remove(o); continue
    o.hide_set(False); o.hide_select = False
    if o.type == 'FONT': o.data.extrude = 0; o.data.bevel_depth = 0; o.data.resolution_u = 2; o.data.fill_mode = 'FRONT'
    if o.type == 'CURVE': o.data.bevel_resolution = min(o.data.bevel_resolution, 2)
    grupos.setdefault(d, []).append(o)
for me in list(bpy.data.meshes):
    if me.users: aligera(me)
L = [o for o in bpy.data.objects if o.type != 'MESH']
if L: elige(L); bpy.ops.object.convert(target='MESH')

total = 0
for (nombre, capa), L in grupos.items():
    L = [bpy.data.objects[o.name] for o in L]
    if len(L) > 1:
        for o in L: o.data = o.data.copy()
        elige(L); bpy.ops.object.join()
    o = L[0] if len(L) == 1 else bpy.context.view_layer.objects.active
    o.name = nombre
    for k in list(o.keys()): del o[k]
    o['nombre'], o['capa'] = nombre, capa
    total += sum(len(p.vertices) - 2 for p in o.data.polygons)

bpy.ops.export_scene.gltf(filepath=SALIDA, export_format='GLB', export_extras=True, export_apply=False, export_yup=True, export_cameras=False,
                          export_lights=False, export_animations=False, export_texcoords=False, export_materials='EXPORT')
print('MODELO WEB', len(grupos), 'piezas,', total, 'triangulos,', round(os.path.getsize(SALIDA) / 1e6, 2), 'MB')
