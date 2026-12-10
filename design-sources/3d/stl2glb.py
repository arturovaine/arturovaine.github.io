# Binary STL -> GLB (welded, indexed, positions only). Usage: stl2glb.py in.stl out.glb
import struct, sys, json
src, dst = sys.argv[1:3]
data = open(src, 'rb').read()
n = struct.unpack_from('<I', data, 80)[0]
assert 84 + n * 50 == len(data), 'not a binary STL'
index, verts, idx = {}, [], []
for t in range(n):
    off = 84 + t * 50 + 12
    for k in range(3):
        v = struct.unpack_from('<3f', data, off + 12 * k)
        i = index.get(v)
        if i is None:
            i = index[v] = len(verts); verts.append(v)
        idx.append(i)
use16 = len(verts) < 65536
ibuf = struct.pack(('<%dH' if use16 else '<%dI') % len(idx), *idx)
while len(ibuf) % 4: ibuf += b'\0'
pbuf = b''.join(struct.pack('<3f', *v) for v in verts)
mins = [min(v[a] for v in verts) for a in range(3)]
maxs = [max(v[a] for v in verts) for a in range(3)]
binbuf = ibuf + pbuf
gltf = {
  'asset': {'version': '2.0', 'generator': 'stl2glb.py'},
  'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
  'meshes': [{'primitives': [{'attributes': {'POSITION': 1}, 'indices': 0}]}],
  'buffers': [{'byteLength': len(binbuf)}],
  'bufferViews': [{'buffer': 0, 'byteOffset': 0, 'byteLength': len(ibuf), 'target': 34963},
                  {'buffer': 0, 'byteOffset': len(ibuf), 'byteLength': len(pbuf), 'target': 34962}],
  'accessors': [{'bufferView': 0, 'componentType': 5123 if use16 else 5125, 'count': len(idx), 'type': 'SCALAR'},
                {'bufferView': 1, 'componentType': 5126, 'count': len(verts), 'type': 'VEC3', 'min': mins, 'max': maxs}],
}
j = json.dumps(gltf, separators=(',', ':')).encode()
while len(j) % 4: j += b' '
out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(binbuf))
out += struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(binbuf), 0x004E4942) + binbuf
open(dst, 'wb').write(out)
print(f'{n} triangles, {len(verts)} vertices, {"uint16" if use16 else "uint32"} indices, {len(out)/1024:.0f} KB')
