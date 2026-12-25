// Package the sculpt into ordinary glTF 2.0 with interleaved quantized attributes.
// Run on the maintainer's machine only. The web app never needs Python.
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])
const palette = [
  'd84655',
  'fd806c',
  '4284ed',
  'ffad79',
  'c2edff',
  'b3a2fa',
  '79d9d5',
  'e7d4ff',
  'fbc9a3',
]
const toLinear = (n) => Math.pow((n / 255 + 0.055) / 1.055, 2.4)
const pigments = palette.map((c) => c.match(/../g).map((n) => toLinear(parseInt(n, 16))))
const pad4 = (n) => Math.ceil(n / 4) * 4

for (const name of process.argv.slice(2)) {
  if (!/^(heart|kidney|brain)$/.test(name)) throw new Error('Missing organ code')
  const data = readFileSync('artifacts/' + name + '.mesh')
  const vc = data.readUInt32LE(0),
    ic = data.readUInt32LE(4)
  const view = (offset, count) =>
    new Float32Array(data.buffer, data.byteOffset + 8 + offset * 4, count)
  const pos = view(0, vc * 3),
    normal = view(vc * 3, vc * 3),
    ao = view(vc * 6, vc)
  const ids = data.subarray(8 + vc * 28, 8 + vc * 29)
  const tris = Uint32Array.from({ length: ic }, (_, i) => data.readUInt32LE(8 + vc * 29 + i * 4))
  const [indices] = MeshoptSimplifier.simplifyWithAttributes(
    tris,
    pos,
    3,
    normal,
    3,
    [0.003, 0.003, 0.003],
    null,
    Math.min(ic, name === 'heart' ? 420000 : 330000),
    0.002,
    ['RegularizeLight'],
  )
  const [remap, count] = MeshoptEncoder.reorderMesh(indices, true, true)
  const bytes = Buffer.alloc(count * 20)
  const min = [Infinity, Infinity, Infinity],
    max = min.map((x) => -x)
  for (let i = 0; i < remap.length; i++) {
    if (remap[i] === 0xffffffff) continue
    const at = remap[i] * 20
    for (let k = 0; k < 3; k++) {
      const q = Math.round(pos[i * 3 + k] * 16384)
      min[k] = Math.min(min[k], q)
      max[k] = Math.max(max[k], q)
      bytes.writeInt16LE(q, at + k * 2)
      bytes.writeInt8(Math.round(normal[i * 3 + k] * 127), at + 8 + k)
      bytes.writeUInt8(Math.round(255 * pigments[ids[i]][k] * ao[i]), at + 12 + k)
    }
    bytes.writeUInt8(ids[i], at + 16)
    bytes.writeUInt8(Math.round(255 * ao[i]), at + 15)
  }
  const v = MeshoptEncoder.encodeGltfBuffer(bytes, count, 20, 'ATTRIBUTES')
  const f = MeshoptEncoder.encodeGltfBuffer(
    new Uint8Array(indices.buffer, indices.byteOffset, indices.byteLength),
    indices.length,
    4,
    'TRIANGLES',
  )
  const bin = Buffer.alloc(pad4(v.length) + pad4(f.length))
  bin.set(v, 0)
  bin.set(f, pad4(v.length))
  const gltf = {
    asset: {
      version: '2.0',
      generator: 'MilleLens procedural studio',
      copyright: 'MilleLens contributors, MIT',
    },
    extensionsUsed: ['KHR_mesh_quantization', 'EXT_meshopt_compression'],
    extensionsRequired: ['KHR_mesh_quantization', 'EXT_meshopt_compression'],
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name, mesh: 0, scale: [32767 / 16384, 32767 / 16384, 32767 / 16384] }],
    meshes: [
      {
        primitives: [
          { attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2, _INK: 3 }, indices: 4, material: 0 },
        ],
      },
    ],
    materials: [
      { name: 'glazed', pbrMetallicRoughness: { roughnessFactor: 0.33, metallicFactor: 0.04 } },
    ],
    accessors: [
      { bufferView: 0, componentType: 5122, normalized: true, count, type: 'VEC3', min, max },
      { bufferView: 0, byteOffset: 8, componentType: 5120, normalized: true, count, type: 'VEC3' },
      { bufferView: 0, byteOffset: 12, componentType: 5121, normalized: true, count, type: 'VEC4' },
      { bufferView: 0, byteOffset: 16, componentType: 5121, count, type: 'SCALAR' },
      { bufferView: 1, componentType: 5125, count: indices.length, type: 'SCALAR' },
    ],
    bufferViews: [
      {
        buffer: 1,
        byteLength: bytes.length,
        byteStride: 20,
        target: 34962,
        extensions: {
          EXT_meshopt_compression: {
            buffer: 0,
            byteOffset: 0,
            byteLength: v.length,
            byteStride: 20,
            count,
            mode: 'ATTRIBUTES',
          },
        },
      },
      {
        buffer: 1,
        byteOffset: bytes.length,
        byteLength: indices.length * 4,
        target: 34963,
        extensions: {
          EXT_meshopt_compression: {
            buffer: 0,
            byteOffset: pad4(v.length),
            byteLength: f.length,
            byteStride: 4,
            count: indices.length,
            mode: 'TRIANGLES',
          },
        },
      },
    ],
    buffers: [
      { byteLength: bin.length },
      {
        byteLength: bytes.length + indices.length * 4,
        extensions: { EXT_meshopt_compression: { fallback: true } },
      },
    ],
  }
  const desc = Buffer.from(JSON.stringify(gltf))
  const out = Buffer.alloc(28 + pad4(desc.length) + bin.length, 32)
  out.write('glTF')
  out.writeUInt32LE(2, 4)
  out.writeUInt32LE(out.length, 8)
  out.writeUInt32LE(pad4(desc.length), 12)
  out.write('JSON', 16)
  out.set(desc, 20)
  const p = 20 + pad4(desc.length)
  out.writeUInt32LE(bin.length, p)
  out.write('BIN', p + 4)
  out[p + 7] = 0
  out.set(bin, p + 8)
  mkdirSync('src/models', { recursive: true })
  writeFileSync('src/models/' + name + '.glb', out)
  console.log(name, count, 'vertices', indices.length / 3, 'triangles', out.length, 'bytes')
}
