// 접은 종이를 3D 파일(glTF 바이너리)로 만든다. 앞면과 뒷면을 따로 두어 어느 프로그램에서나 두 색이 보인다.
(root => {
  root.Ori.glb = async ({ mesh, paper, up, ink }) => {
    const n = mesh.pos.length / 3, pos = new Float32Array(n * 6), normal = new Float32Array(n * 6), uv = new Float32Array(n * 4), index = new Uint32Array(mesh.index.length * 2), lo = [9, 9, 9], hi = [-9, -9, -9];
    for (let v = 0; v < n; v++) {
      const p = [mesh.pos[v * 3], mesh.pos[v * 3 + 2], -mesh.pos[v * 3 + 1]], q = [mesh.normal[v * 3], mesh.normal[v * 3 + 2], -mesh.normal[v * 3 + 1]];
      for (let d = 0; d < 3; d++) { lo[d] = Math.min(lo[d], p[d]); hi[d] = Math.max(hi[d], p[d]); }
      [0, 1].forEach(k => { pos.set(p, (v + k * n) * 3); normal.set(q.map(c => k ? -c : c), (v + k * n) * 3); uv.set([(mesh.uv[v * 2] + .5 + (!!k === !up ? 1 : 0)) / 2, mesh.uv[v * 2 + 1] + .5], (v + k * n) * 2); });
    }
    for (let i = 0; i < mesh.index.length; i += 3) {
      const [a, b, c] = mesh.index.slice(i, i + 3); index.set([a, b, c], i); index.set([a + n, c + n, b + n], mesh.index.length + i);
    }
    const skin = root.Ori.paper.skin(paper), sheet = root.Ori.paper.sheet(skin.width, skin.height), x = sheet.getContext('2d');
    x.drawImage(skin, 0, 0); if (ink) x.drawImage(ink, 0, 0, skin.width, skin.height);
    const image = new Uint8Array(await (await new Promise(ok => sheet.toBlob(ok, 'image/jpeg', .9))).arrayBuffer());
    const parts = [index, pos, normal, uv, image].map(a => new Uint8Array(a.buffer, a.byteOffset, a.byteLength)), views = [];
    let at = 0;
    for (const p of parts) { views.push({ buffer: 0, byteOffset: at, byteLength: p.length }); at += Math.ceil(p.length / 4) * 4; }
    const json = new TextEncoder().encode(JSON.stringify({
      asset: { version: '2.0', generator: 'origami-desk' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'origami' }],
      meshes: [{ primitives: [{ attributes: { POSITION: 1, NORMAL: 2, TEXCOORD_0: 3 }, indices: 0, material: 0 }] }],
      materials: [{ name: 'paper', pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: .9 } }],
      textures: [{ source: 0, sampler: 0 }], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }], images: [{ bufferView: 4, mimeType: 'image/jpeg' }],
      accessors: [{ bufferView: 0, componentType: 5125, count: index.length, type: 'SCALAR' }, { bufferView: 1, componentType: 5126, count: n * 2, type: 'VEC3', min: lo, max: hi }, { bufferView: 2, componentType: 5126, count: n * 2, type: 'VEC3' }, { bufferView: 3, componentType: 5126, count: n * 2, type: 'VEC2' }],
      bufferViews: views, buffers: [{ byteLength: at }]
    }));
    const pad = Math.ceil(json.length / 4) * 4, out = new Uint8Array(28 + pad + at), v = new DataView(out.buffer);
    [[0, 0x46546c67], [4, 2], [8, out.length], [12, pad], [16, 0x4e4f534a], [20 + pad, at], [24 + pad, 0x004e4942]].forEach(([o, n]) => v.setUint32(o, n, true));
    out.fill(32, 20, 20 + pad); out.set(json, 20); parts.forEach((p, i) => out.set(p, 28 + pad + views[i].byteOffset));
    return new Blob([out], { type: 'model/gltf-binary' });
  };
})(globalThis);
