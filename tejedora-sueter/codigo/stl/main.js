// Exporta las piezas de la tejedora a STL binario, en milímetros y con Z hacia arriba.
// Cada archivo conserva la posición de la pieza en el ensamble (el origen está en el piso, bajo el centro de la fontura).
// El carro queda en reposo en el extremo izquierdo y todas las agujas en la posición B.
import * as THREE from 'three';
import {buildMachine} from '../shared/maquina.js';
import {stateAt, TRACK} from '../shared/kin.js';

const SKIP = new Set(['cuentafilas_visor', 'tejido', 'hilo']); // planos y el hilo: no son piezas sólidas
const machine = buildMachine();
machine.update({...stateAt(0, 6), xray: 0, explode: 0});
machine.root.updateMatrixWorld(true);

const parts = new Map(); // nombre -> lista de triángulos (Float32Array de 9 por triángulo)
const push = (name, geo, mat) => {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.getAttribute('position');
  const v = new THREE.Vector3();
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mat);
    // three (Y arriba, metros) -> STL (Z arriba, milímetros)
    out[i * 3] = v.x * 1000;
    out[i * 3 + 1] = -v.z * 1000;
    out[i * 3 + 2] = v.y * 1000;
  }
  if (!parts.has(name)) parts.set(name, []);
  parts.get(name).push(out);
};
const named = (o) => {
  for (let p = o; p; p = p.parent) if (p.name) return p.name;
  return null;
};
const m4 = new THREE.Matrix4();
machine.root.traverse((o) => {
  if (!o.isMesh) return;
  const name = named(o);
  if (!name || SKIP.has(name)) return;
  if (o.isInstancedMesh) {
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m4);
      push(name, o.geometry, m4.premultiply(o.matrixWorld).clone());
    }
  } else push(name, o.geometry, o.matrixWorld);
});

// una aguja completa, sola, centrada en x = 0
const P = machine.P;
const ix = TRACK - 1;
let x0 = null;
for (const [k, im] of Object.entries({vastago: P.shafts, gancho: P.hooks, lengueta: P.latches, talon: P.butts})) {
  im.getMatrixAt(ix, m4);
  const mw = m4.premultiply(im.matrixWorld).clone();
  if (x0 === null) x0 = new THREE.Vector3().setFromMatrixPosition(mw).x;
  push('aguja_completa', im.geometry, new THREE.Matrix4().makeTranslation(-x0, 0, 0).multiply(mw));
}

const stl = (chunks, title) => {
  const n = chunks.reduce((a, c) => a + c.length / 9, 0);
  const buf = new ArrayBuffer(84 + n * 50);
  const dv = new DataView(buf);
  const head = new TextEncoder().encode(title.slice(0, 79));
  new Uint8Array(buf, 0, 80).set(head);
  dv.setUint32(80, n, true);
  let off = 84;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const box = new THREE.Box3();
  for (const ch of chunks)
    for (let t = 0; t < ch.length; t += 9) {
      a.fromArray(ch, t);
      b.fromArray(ch, t + 3);
      c.fromArray(ch, t + 6);
      box.expandByPoint(a).expandByPoint(b).expandByPoint(c);
      const nrm = new THREE.Vector3().subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b)).normalize();
      for (const v of [nrm, a, b, c]) {
        dv.setFloat32(off, v.x || 0, true);
        dv.setFloat32(off + 4, v.y || 0, true);
        dv.setFloat32(off + 8, v.z || 0, true);
        off += 12;
      }
      off += 2;
    }
  const s = box.getSize(new THREE.Vector3());
  return {buf, tris: n, size: [s.x, s.y, s.z].map((x) => +x.toFixed(1))};
};
const b64 = (buf) => {
  const u = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
};
const out = {};
const all = [];
for (const [name, chunks] of parts) {
  const r = stl(chunks, `tejedora ${name} mm Z-arriba`);
  out[name] = {data: b64(r.buf), tris: r.tris, size: r.size, count: chunks.length};
  if (name !== 'aguja_completa') all.push(...chunks);
}
const r = stl(all, 'tejedora ensamble completo mm Z-arriba');
out.ensamble_completo = {data: b64(r.buf), tris: r.tris, size: r.size, count: all.length};
window.STL = out;
document.title = 'STL listo';
