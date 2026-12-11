// La tejedora construida con código, en metros (y hacia arriba; x a lo largo de la fontura; +z hacia quien teje).
// Mesa, fontura de 200 agujas de lengüeta (instanciadas: vástago, gancho, lengüeta, talón), postes del borde, carro
// con su placa de levas (la ranura que siguen los talones), guiahilo, dial de puntada, mástil tensor con el cono,
// el hilo, el tejido que cuelga con el peine y las pesas, y el cuentafilas. update(estado) coloca todo desde kin.js.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {BED, CAM, CARR_TRAVEL, camProfile, needleAt, needleX, WORK_W, N_WORK} from './kin.js';

const V3 = THREE.Vector3;
const MM = 0.001;
export const TABLE_Y = 0.72;
export const BED_TOP = TABLE_Y + BED.h * MM; // 0.825
export const Z_FRONT = (BED.d / 2) * MM; // borde delantero de la fontura
export const Y_NEEDLE = BED_TOP + 0.0012;
export const Z_HOOK = Z_FRONT - 0.003; // gancho en la posición B
export const Z_BUTT = Z_HOOK - 0.062; // talón en la posición B
export const Y_BUTT = Y_NEEDLE + 0.004;

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.5, metalness: 0.2, ...o});
export const MAT = {
  wood: mat('#c9a27a', {roughness: 0.75, metalness: 0}),
  woodDark: mat('#a17c58', {roughness: 0.8, metalness: 0}),
  bed: mat('#e7e3da', {roughness: 0.5, metalness: 0.25}),
  bedTop: mat('#9aa0a3', {roughness: 0.45, metalness: 0.75, envMapIntensity: 0.55}),
  groove: mat('#5c6265', {roughness: 0.6, metalness: 0.5}),
  steel: mat('#c4c8cb', {roughness: 0.38, metalness: 0.9, envMapIntensity: 0.7}),
  dark: mat('#33312e', {roughness: 0.55, metalness: 0.3}),
  carriage: mat('#ece7dd', {roughness: 0.45, metalness: 0.1, transparent: true}),
  camPlate: mat('#4b5054', {roughness: 0.5, metalness: 0.6, transparent: true}),
  accent: mat('#e3562a', {roughness: 0.45, metalness: 0.1}),
  yarn: mat('#2f7f86', {roughness: 0.9, metalness: 0}),
  comb: mat('#8b9094', {roughness: 0.45, metalness: 0.8}),
  weight: mat('#4a4744', {roughness: 0.5, metalness: 0.6}),
  counter: mat('#f6f2ea', {roughness: 0.6, metalness: 0}),
};
const box = (w, h, d, m, r = 0.002) => new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), m);
const cylY = (r, h, m, seg = 24) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);

// la textura del punto jersey: columnas de "V", 8 puntos x 8 filas por baldosa
function knitTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#25666c';
  g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++)
    for (let k = 0; k < 8; k++) {
      const sx = k * 32 + 16;
      const y = r * 32;
      for (const side of [-1, 1]) {
        const grad = g.createLinearGradient(sx, y, sx + side * 14, y + 30);
        grad.addColorStop(0, '#3f9aa1');
        grad.addColorStop(1, '#2b7379');
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(sx, y + 30);
        g.quadraticCurveTo(sx + side * 16, y + 18, sx + side * 13, y + 2);
        g.quadraticCurveTo(sx + side * 6, y + 6, sx, y + 20);
        g.closePath();
        g.fill();
      }
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function mergeTwo(a, b) {
  const g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'uv']) {
    const A = a.getAttribute(k);
    const B = b.getAttribute(k);
    const arr = new Float32Array(A.array.length + B.array.length);
    arr.set(A.array, 0);
    arr.set(B.array, A.array.length);
    g.setAttribute(k, new THREE.BufferAttribute(arr, A.itemSize));
  }
  const na = a.getAttribute('position').count;
  const ia = a.getIndex().array;
  const ib = b.getIndex().array;
  const idx = new Uint32Array(ia.length + ib.length);
  idx.set(ia, 0);
  for (let i = 0; i < ib.length; i++) idx[ia.length + i] = ib[i] + na;
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  a.dispose();
  b.dispose();
  return g;
}

export function buildMachine() {
  const root = new THREE.Group();
  const P = {};
  const W = BED.w * MM;
  const D = BED.d * MM;
  // mesa
  const top = box(1.5, 0.04, 0.7, MAT.wood, 0.006);
  top.position.set(0, TABLE_Y - 0.02, -0.02);
  root.add(top);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const leg = box(0.05, TABLE_Y - 0.04, 0.05, MAT.woodDark, 0.004);
      leg.name = 'mesa_pata';
      leg.position.set(sx * 0.68, (TABLE_Y - 0.04) / 2, -0.02 + sz * 0.3);
      root.add(leg);
    }
  // fontura: cuerpo, cara metálica con ranuras, carril trasero, prensas
  const body = box(W, BED.h * MM - 0.004, D, MAT.bed, 0.008);
  body.position.set(0, TABLE_Y + (BED.h * MM - 0.004) / 2, 0);
  root.add(body);
  const plate = box(W - 0.02, 0.004, D - 0.02, MAT.bedTop, 0.001);
  plate.position.set(0, BED_TOP - 0.002, 0.004);
  root.add(plate);
  const m4 = new THREE.Matrix4();
  const grooves = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0016, 0.0006, 0.17), MAT.groove, BED.n);
  for (let i = 1; i <= BED.n; i++) {
    m4.makeTranslation(needleX(i) * MM, BED_TOP + 0.0002, Z_FRONT - 0.09);
    grooves.setMatrixAt(i - 1, m4);
  }
  root.add(grooves);
  const rail = box(W - 0.01, 0.012, 0.018, MAT.steel, 0.002);
  rail.position.set(0, BED_TOP + 0.006, -D / 2 + 0.02);
  root.add(rail);
  // postes del borde entre agujas, donde descansa el tejido
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0022, 0.009, 0.006), MAT.steel, BED.n + 1);
  for (let i = 0; i <= BED.n; i++) {
    m4.makeTranslation((needleX(i) + BED.pitch / 2) * MM, BED_TOP + 0.003, Z_FRONT + 0.001);
    posts.setMatrixAt(i, m4);
  }
  root.add(posts);
  const ruler = box(W - 0.04, 0.003, 0.016, MAT.dark, 0.001);
  ruler.position.set(0, BED_TOP - 0.003, Z_FRONT - 0.014);
  root.add(ruler);
  for (const sx of [-1, 1]) {
    const clamp = box(0.04, 0.05, 0.06, MAT.dark, 0.004);
    clamp.name = 'prensa_mesa';
    clamp.position.set(sx * 0.44, TABLE_Y - 0.03, Z_FRONT - 0.01);
    root.add(clamp);
  }
  // cuentafilas en el extremo izquierdo del carril
  const ctr = box(0.07, 0.03, 0.035, MAT.counter, 0.004);
  ctr.position.set(-W / 2 + 0.06, BED_TOP + 0.022, -D / 2 + 0.03);
  root.add(ctr);
  const cc = document.createElement('canvas');
  cc.width = 256;
  cc.height = 96;
  const ctex = new THREE.CanvasTexture(cc);
  ctex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.058, 0.022), new THREE.MeshBasicMaterial({map: ctex}));
  face.position.set(-W / 2 + 0.06, BED_TOP + 0.022, -D / 2 + 0.0478);
  root.add(face);
  let lastCount = -1;
  const drawCount = (n) => {
    if (n === lastCount) return;
    lastCount = n;
    const g = cc.getContext('2d');
    g.fillStyle = '#1f1d1b';
    g.fillRect(0, 0, 256, 96);
    g.fillStyle = '#f6f2ea';
    g.font = '700 70px monospace';
    g.textAlign = 'center';
    g.fillText(String(n).padStart(3, '0'), 128, 74);
    ctex.needsUpdate = true;
  };

  // las 200 agujas de lengüeta
  const N = BED.n;
  const shaftG = new THREE.BoxGeometry(0.0011, 0.0009, 0.1);
  shaftG.translate(0, 0, -0.054);
  const shafts = new THREE.InstancedMesh(shaftG, MAT.steel, N);
  const hookG = new THREE.TorusGeometry(0.0013, 0.00035, 6, 10, Math.PI * 1.1);
  hookG.rotateY(Math.PI / 2);
  hookG.rotateX(-Math.PI / 2);
  const hooks = new THREE.InstancedMesh(hookG, MAT.steel, N);
  const latchG = new THREE.BoxGeometry(0.0007, 0.0005, 0.0075);
  latchG.translate(0, 0, 0.0037);
  const latches = new THREE.InstancedMesh(latchG, MAT.steel, N);
  const butts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0012, 0.0075, 0.004), MAT.steel, N);
  butts.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3);
  for (const m of [shafts, hooks, latches, butts]) {
    m.frustumCulled = false;
    root.add(m);
  }

  // el carro: cuerpo, asa, dial, placa de levas con la ranura, guiahilo
  const carr = new THREE.Group();
  const cbody = new THREE.Group();
  const cb = box(0.3, 0.05, 0.2, MAT.carriage, 0.012);
  cb.position.set(0, 0.035, -0.07);
  cbody.add(cb);
  const handleL = box(0.012, 0.07, 0.014, MAT.dark, 0.003);
  const handleR = box(0.012, 0.07, 0.014, MAT.dark, 0.003);
  handleL.position.set(-0.09, 0.09, -0.07);
  handleR.position.set(0.09, 0.09, -0.07);
  const bar = box(0.2, 0.016, 0.022, MAT.dark, 0.006);
  bar.position.set(0, 0.125, -0.07);
  cbody.add(handleL, handleR, bar);
  const dial = new THREE.Group();
  dial.add(cylY(0.028, 0.012, MAT.dark, 40));
  const mark = box(0.004, 0.004, 0.02, MAT.accent, 0);
  mark.position.set(0, 0.007, 0.012);
  dial.add(mark);
  dial.position.set(0.09, 0.066, -0.02);
  cbody.add(dial);
  const dialRing = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0015, 8, 48), MAT.steel);
  dialRing.rotation.x = Math.PI / 2;
  dialRing.position.set(0.09, 0.0605, -0.02);
  cbody.add(dialRing);
  carr.add(cbody);
  const cplate = new THREE.Group();
  const pl = box(0.3, 0.003, 0.12, MAT.camPlate, 0.001);
  pl.position.set(0, 0.0115, Z_BUTT - 0.01);
  cplate.add(pl);
  const track = new THREE.Group();
  cplate.add(track);
  carr.add(cplate);
  const arm = box(0.24, 0.005, 0.022, MAT.carriage, 0.002);
  arm.position.set(0, 0.032, Z_FRONT - 0.004);
  cbody.add(arm);
  const feederG = new THREE.Group();
  const fe = cylY(0.0025, 0.03, MAT.dark, 16);
  fe.position.y = 0.018;
  feederG.add(fe);
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.0022, 0.0007, 8, 16), MAT.accent);
  eye.position.y = 0.002;
  feederG.add(eye);
  feederG.position.set(0, 0, Z_FRONT + 0.008);
  carr.add(feederG);
  carr.position.y = BED_TOP;
  root.add(carr);

  // mástil tensor con el cono
  const mastX = -0.46;
  const mastZ = -D / 2 - 0.05;
  const mast = cylY(0.005, 0.5, MAT.steel, 12);
  mast.position.set(mastX, TABLE_Y + 0.25, mastZ);
  root.add(mast);
  const armT = cylY(0.0025, 0.18, MAT.steel, 8);
  armT.geometry.rotateX(Math.PI / 2);
  armT.position.set(mastX, TABLE_Y + 0.5, mastZ + 0.09);
  root.add(armT);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.065, 0.15, 32), MAT.yarn);
  cone.position.set(mastX - 0.12, TABLE_Y + 0.075, mastZ - 0.02);
  root.add(cone);
  const P_CONE = new V3(mastX - 0.12, TABLE_Y + 0.16, mastZ - 0.02);
  const P_MAST = new V3(mastX, TABLE_Y + 0.5, mastZ);
  const P_TIP = new V3(mastX, TABLE_Y + 0.5, mastZ + 0.18);

  // el tejido que cuelga del borde, con el peine y las pesas
  const tex = knitTexture();
  const fabric = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({map: tex, roughness: 0.92, metalness: 0, side: THREE.DoubleSide}));
  root.add(fabric);
  const combG = new THREE.Group();
  combG.add(box(WORK_W * MM + 0.02, 0.01, 0.006, MAT.comb, 0.002));
  for (const sx of [-0.12, 0.12]) {
    const hookW = cylY(0.0015, 0.04, MAT.steel, 8);
    hookW.name = 'gancho_pesa';
    hookW.position.set(sx, -0.022, 0);
    const wgt = cylY(0.018, 0.06, MAT.weight, 24);
    wgt.name = 'pesa';
    wgt.position.set(sx, -0.07, 0);
    combG.add(hookW, wgt);
  }
  root.add(combG);
  const yarn = new THREE.Mesh(new THREE.BufferGeometry(), MAT.yarn);
  root.add(yarn);

  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  face.castShadow = false;
  // nombres de las piezas, para exportarlas (STL) y reconocerlas
  const NAMES = {mesa_tablero: top, fontura_cuerpo: body, fontura_placa: plate, fontura_ranuras: grooves, riel_trasero: rail, postes: posts, regla: ruler, cuentafilas: ctr, cuentafilas_visor: face, aguja_vastago: shafts, aguja_gancho: hooks, aguja_lengueta: latches, aguja_talon: butts, carro_cuerpo: cb, carro_manija_izq: handleL, carro_manija_der: handleR, carro_barra: bar, dial_puntada: dial, dial_aro: dialRing, placa_levas: pl, leva_ranura: track, brazo_guiahilo: arm, guiahilo: fe, guiahilo_ojal: eye, mastil_tensor: mast, brazo_tensor: armT, cono_hilo: cone, tejido: fabric, peine: combG.children[0], hilo: yarn};
  for (const [k, o] of Object.entries(NAMES)) o.name = k;
  Object.assign(P, {carr, cbody, cplate, track, feederG, fabric, combG, yarn, dial, shafts, hooks, latches, butts});

  // ------------------------------------------------------------ update
  const o3 = new THREE.Object3D();
  const cAcc = new THREE.Color('#e3562a');
  const cSteel = new THREE.Color('#ffffff');
  let trackKey = '';
  const buildTrack = (dir, dialV) => {
    const key = `${dir}:${dialV.toFixed(2)}`;
    if (key === trackKey) return;
    trackKey = key;
    for (const c of track.children) c.geometry.dispose();
    track.clear();
    for (const off of [-0.0026, 0.0026]) {
      const pts = [];
      for (let s = CAM.lock + 10; s >= -CAM.lock - 10; s -= 2) pts.push(new V3(dir * s * MM, 0.0085, Z_BUTT + camProfile(s, dialV) * MM + off));
      track.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.0011, 6), MAT.accent));
    }
  };
  const update = (st) => {
    const ex = st.explode ?? 0;
    const xr = st.xray ?? 0;
    const xc = st.x * MM;
    carr.position.x = xc;
    cbody.position.y = ex * 0.09;
    cplate.position.y = ex * 0.04;
    feederG.position.x = st.dir * CAM.feed * MM;
    MAT.carriage.opacity = 1 - 0.85 * xr;
    MAT.carriage.depthWrite = xr < 0.5;
    cb.castShadow = xr < 0.5;
    MAT.camPlate.opacity = 1 - 0.75 * xr;
    MAT.camPlate.depthWrite = xr < 0.5;
    dial.rotation.y = -st.dial * 0.48;
    buildTrack(st.dir, st.dial);
    for (let i = 1; i <= N; i++) {
      const n = needleAt(i, st);
      const x = needleX(i) * MM;
      const zh = Z_HOOK + n.z * MM;
      o3.position.set(x, Y_NEEDLE, zh);
      o3.rotation.set(0, 0, 0);
      o3.updateMatrix();
      shafts.setMatrixAt(i - 1, o3.matrix);
      o3.position.set(x, Y_NEEDLE + 0.0011, zh);
      o3.updateMatrix();
      hooks.setMatrixAt(i - 1, o3.matrix);
      // lengüeta: pivote a 9,5 mm del gancho; cerrada apunta al gancho, abierta se recuesta hacia atrás
      o3.position.set(x, Y_NEEDLE + 0.0006, zh - 0.0095);
      o3.rotation.set(-(Math.PI - 0.25) * n.latch, 0, 0);
      o3.updateMatrix();
      latches.setMatrixAt(i - 1, o3.matrix);
      o3.position.set(x, Y_BUTT, Z_BUTT + n.z * MM);
      o3.rotation.set(0, 0, 0);
      o3.updateMatrix();
      butts.setMatrixAt(i - 1, o3.matrix);
      butts.setColorAt(i - 1, n.phase > 0 ? cAcc : cSteel);
    }
    for (const m of [shafts, hooks, latches, butts]) m.instanceMatrix.needsUpdate = true;
    butts.instanceColor.needsUpdate = true;
    // el tejido crece con las filas
    const L = Math.max(0.002, st.length * MM);
    fabric.scale.set(WORK_W * MM, L, 1);
    fabric.position.set(0, BED_TOP - 0.004 - L / 2, Z_FRONT + 0.006);
    const repY = Math.max(st.rowsDone, 0.08) / 8;
    tex.repeat.set(N_WORK / 8, repY);
    tex.offset.set(0, Math.ceil(repY) - repY);
    combG.position.set(0, BED_TOP - 0.004 - L - 0.004, Z_FRONT + 0.008);
    drawCount(Math.floor(st.rowsDone + 1e-6));
    // hilo: cono -> mástil -> brazo tensor -> guiahilo -> ganchos que lo toman
    const fx = xc + st.dir * CAM.feed * MM;
    const pFeed = new V3(fx, BED_TOP + 0.002, Z_FRONT + 0.008);
    const pAbove = new V3(fx, BED_TOP + 0.03, Z_FRONT + 0.008);
    const curve = new THREE.CatmullRomCurve3([P_CONE, P_MAST, P_TIP, new V3((P_TIP.x + fx) / 2, BED_TOP + 0.3, (P_TIP.z + Z_FRONT) / 2), pAbove, pFeed], false, 'catmullrom', 0.2);
    const inRow = Math.abs(xc) < CARR_TRAVEL * MM - 0.04 && !st.done;
    yarn.geometry.dispose();
    const g1 = new THREE.TubeGeometry(curve, 80, 0.0007, 5, false);
    yarn.geometry = inRow ? mergeTwo(g1, new THREE.TubeGeometry(new THREE.LineCurve3(pFeed, new V3(fx - st.dir * 0.034, Y_NEEDLE + 0.001, Z_HOOK + 0.0005)), 4, 0.0007, 5, false)) : g1;
  };
  return {root, P, update};
}
