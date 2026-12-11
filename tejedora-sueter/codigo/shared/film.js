// La película de la tejedora: un recorrido de 32 s, función pura de t. El tiempo del programa (tau) va despacio en las
// vistas de cerca (carro, levas, agujas), para que se vea cada aguja subir, tomar el hilo y bajar, y rápido después, para
// que la espalda crezca fila a fila hasta las 160. El operador recorre las vistas y los modos.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY} from './console.js';
import {N_WORK, PASS_T, PHASES, ROWS, T_TOTAL, TRACK, needleAt, stateAt} from './kin.js';
import {BED_TOP, TABLE_Y, Y_NEEDLE, Z_BUTT, Z_FRONT, Z_HOOK} from './maquina.js';
import {createStage} from './stage.js';

export const SCRIPT = [
  {t: 0, view: 'general'},
  {t: 1.6, display: 'labels'},
  {t: 4.0, view: 'carro'},
  {t: 6.4, display: 'xray'},
  {t: 7.2, view: 'levas'},
  {t: 10.6, view: 'agujas'},
  {t: 13.6, display: 'xray'},
  {t: 14.2, view: 'tejido'},
  {t: 17.6, view: 'carro'},
  {t: 18.4, display: 'explode'},
  {t: 21.6, display: 'explode'},
  {t: 22.4, view: 'frente'},
  {t: 25.0, view: 'general'},
  {t: 25.8, display: 'orbit'},
];
export const DURATION = 32;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
export const ss = (a, b, t) => smoother((t - a) / (b - a));

// ------------------------------------------------------------ el tiempo del programa en el tiempo de la película
export const WARP = [
  [0, 0],
  [4, 2 * PASS_T],
  [14, 4 * PASS_T],
  [18, 60 * PASS_T],
  [22, 61 * PASS_T],
  [29.5, T_TOTAL],
];
export const tauAt = (t) => {
  if (t <= 0) return 0;
  for (let i = 0; i < WARP.length - 1; i++) {
    const [t0, a] = WARP[i];
    const [t1, b] = WARP[i + 1];
    if (t <= t1) return a + ((b - a) * (t - t0)) / (t1 - t0);
  }
  return T_TOTAL;
};
// cuántas veces el tiempo real, para el control de velocidad
export const rateAt = (t) => Math.max(0, (tauAt(t + 0.05) - tauAt(t - 0.05)) / 0.1);

export const displayAt = (t) => {
  const out = Object.fromEntries(DISPLAY.map((k) => [k, 0]));
  for (const e of SCRIPT) if (e.display && e.t <= t) out[e.display] = out[e.display] ? 0 : 1;
  return out;
};
const lastFlip = (key, t) => SCRIPT.filter((e) => e.display === key && e.t <= t).pop()?.t ?? -9;
export const easedDisplay = (key, t, dur = 0.7) => {
  const on = displayAt(t)[key];
  const k = ss(lastFlip(key, t), lastFlip(key, t) + dur, t);
  return on ? k : 1 - k;
};

// ------------------------------------------------------------ la fase del programa en palabras
const n = (x, d = 1) => x.toFixed(d).replace('.', ',');
export function phaseText(m, manual, paused) {
  if (m.done) return `ESPALDA TERMINADA · ${ROWS} FILAS · ${n(m.length / 10)} CM`;
  const pre = manual ? `DIAL A MANO · ${n(m.dial)} · ` : '';
  if (paused) return `${pre}PAUSA · PASADA ${m.pass + 1}`;
  const nd = needleAt(TRACK, m);
  const r1 = nd.phase >= 0 ? ` · R1: ${PHASES[nd.phase].short}` : '';
  return `${pre}PASADA ${m.pass + 1} · CARRO ${m.dir > 0 ? '→' : '←'} · ${m.knitted}/${N_WORK} AGUJAS${r1}`;
}

// ------------------------------------------------------------ vistas (grados, metros); f = 1 sigue al carro
export const VIEW_FN = {
  general: (u) => ({tx: 0, ty: 0.76, tz: 0, az: 25 + 1.2 * u, el: 22, d: 2.2, sx: 0, sy: -24, f: 0}),
  frente: (u) => ({tx: 0, ty: 0.7, tz: 0.1, az: 1 + 0.6 * u, el: 5, d: 1.95, sx: 0, sy: -24, f: 0}),
  carro: (u) => ({tx: 0, ty: 0.85, tz: -0.01, az: 20 + 1.5 * u, el: 30, d: 0.74, sx: 0, sy: -26, f: 1}),
  agujas: (u) => ({tx: 0, ty: 0.826, tz: 0.115, az: 18 + 0.8 * u, el: 15, d: 0.24, sx: 0, sy: -20, f: 1}),
  levas: (u) => ({tx: 0, ty: 0.826, tz: 0.06, az: 0.5 * u, el: 80, d: 0.44, sx: 0, sy: -20, f: 1}),
  tejido: (u) => ({tx: 0, ty: 0.68, tz: 0.13, az: 14 + 1.2 * u, el: 6, d: 0.95, sx: 0, sy: -20, f: 0}),
};
const VIEWS = SCRIPT.filter((e) => e.view).map((e) => [e.t, e.view]);
const blend = (a, b, k) => {
  const o = {};
  for (const key in b) o[key] = key === 'az' ? a.az + (((b.az - a.az + 540) % 360) - 180) * k : a[key] + (b[key] - a[key]) * k;
  return o;
};
export const camAt = (t, orbit = 0) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const cur = VIEW_FN[VIEWS[i][1]](t - VIEWS[i][0]);
  let o = cur;
  if (i > 0) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = blend(VIEW_FN[VIEWS[i - 1][1]](t - VIEWS[i - 1][0]), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ el puntero del operador
const REST = [[820, 470], [740, 420], [900, 520], [800, 380]];
export function makeCursor(ui) {
  const EV = SCRIPT.filter((e) => e.t > 0).map((e) => ({t: e.t, spot: ui.spots[e.view || e.display]}));
  const WP = [[0, 880, 600]];
  EV.forEach((e, i) => {
    WP.push([e.t - 0.16, ...e.spot], [e.t + 0.22, ...e.spot]);
    WP.push([e.t + 1.3, ...REST[i % REST.length]]);
  });
  WP.sort((a, b) => a[0] - b[0]);
  return (t) => {
    let i = 0;
    while (i < WP.length - 2 && t > WP[i + 1][0]) i++;
    const [t0, x0, y0] = WP[i];
    const [t1, x1, y1] = WP[i + 1];
    const k = ss(t0, t1, t);
    const len = Math.hypot(x1 - x0, y1 - y0);
    const bow = Math.sin(Math.PI * k) * Math.min(24, len * 0.07);
    let press = false;
    let ring = 0;
    let rx = 0;
    let ry = 0;
    for (const e of EV) {
      if (t >= e.t - 0.07 && t < e.t + 0.09) press = true;
      if (t >= e.t && t < e.t + 0.55) {
        ring = 1 - (t - e.t) / 0.55;
        [rx, ry] = e.spot;
      }
    }
    return {x: x0 + (x1 - x0) * k + (len ? (-(y1 - y0) / len) * bow : 0), y: y0 + (y1 - y0) * k + (len ? ((x1 - x0) / len) * bow : 0), press, ring, ringX: rx, ringY: ry};
  };
}

// ------------------------------------------------------------ las etiquetas de las piezas
const V3 = THREE.Vector3;
const MM = 0.001;
const CLOSE = ['carro', 'levas', 'agujas'];
const cx = (m) => m.x * MM;
const PARTS = [
  {close: 1, name: 'CARRO', sub: 'VA Y VIENE · UNA PASADA = UNA FILA', at: (m) => new V3(cx(m) - 0.06, BED_TOP + 0.07 + m.ex * 0.09, -0.08)},
  {close: 1, name: 'DIAL DE PUNTADA', sub: 'BAJA LA LEVA · PUNTO MÁS LARGO', at: (m) => new V3(cx(m) + 0.09, BED_TOP + 0.068 + m.ex * 0.09, -0.02)},
  {close: 1, name: 'PLACA DE LEVAS', sub: 'RANURA QUE GUÍA LOS TALONES', at: (m) => new V3(cx(m) - 0.1, BED_TOP + 0.012 + m.ex * 0.04, Z_BUTT - 0.012)},
  {close: 1, name: 'LEVA CENTRAL', sub: 'SUBE LA AGUJA 12 MM · DESPEJE', at: (m) => new V3(cx(m) + m.dir * 0.032, BED_TOP + 0.012 + m.ex * 0.04, Z_BUTT + 0.012)},
  {close: 1, name: 'LEVA DE PUNTADA', sub: 'BAJA LA AGUJA · FORMA EL PUNTO', at: (m) => new V3(cx(m) - m.dir * 0.036, BED_TOP + 0.012 + m.ex * 0.04, Z_BUTT - 0.006)},
  {close: 1, name: 'GUIAHILO', sub: 'PONE EL HILO EN LOS GANCHOS', at: (m) => new V3(cx(m) + m.dir * 0.004, BED_TOP + 0.016, Z_FRONT + 0.008)},
  {close: 1, name: 'AGUJAS DE LENGÜETA', sub: '200 · GALGA 4,5 MM', at: (m) => new V3(cx(m) + m.dir * 0.1, Y_NEEDLE, Z_HOOK - 0.004)},
  {close: 1, name: 'POSTES', sub: 'SOSTIENEN EL BUCLE VIEJO', at: (m) => new V3(cx(m) - m.dir * 0.12, BED_TOP + 0.003, Z_FRONT + 0.001)},
  {name: 'CARRO', sub: 'VA Y VIENE · UNA PASADA = UNA FILA', at: (m) => new V3(cx(m), BED_TOP + 0.11 + m.ex * 0.09, -0.07)},
  {name: 'FONTURA', sub: '200 AGUJAS · 4,5 MM', at: () => new V3(0.38, BED_TOP, 0.02)},
  {name: 'TEJIDO', sub: 'PUNTO JERSEY · CRECE HACIA ABAJO', at: (m) => new V3(-0.1, BED_TOP - 0.006 - Math.max(0.01, (m.length * MM) / 2), Z_FRONT + 0.007)},
  {name: 'PEINE Y PESAS', sub: 'TIRAN DEL TEJIDO', at: (m) => new V3(0.12, BED_TOP - 0.01 - m.length * MM - 0.07, Z_FRONT + 0.03)},
  {name: 'MÁSTIL TENSOR', sub: 'TENSIÓN PAREJA DEL HILO', at: () => new V3(-0.46, TABLE_Y + 0.48, -0.181)},
  {name: 'CONO DE HILO', sub: 'LANA O ACRÍLICO', at: () => new V3(-0.58, TABLE_Y + 0.12, -0.2)},
  {name: 'CUENTAFILAS', sub: 'SUMA UNA FILA POR PASADA', at: () => new V3(-0.469, BED_TOP + 0.032, -0.1)},
];
export function makeLabels(st) {
  return (m, o, view) => {
    if (o < 0.02) return [];
    const close = CLOSE.includes(view);
    const pts = PARTS.filter((p) => !!p.close === close)
      .map((p) => {
        const q = p.at(m);
        return {p, at: st.project(q.x, q.y, q.z)};
      })
      .filter((x) => x.at && x.at[0] > 360 && x.at[0] < 1250 && x.at[1] > 120 && x.at[1] < 730);
    const L = pts.filter((x) => x.at[0] < 800).sort((a, b) => a.at[1] - b.at[1]);
    const R = pts.filter((x) => x.at[0] >= 800).sort((a, b) => a.at[1] - b.at[1]);
    const out = [];
    const stack = (col, x, w) => {
      let y = 130;
      for (const c of col) {
        y = Math.max(y, Math.min(700, c.at[1] - 10));
        out.push({name: c.p.name, sub: c.p.sub, at: c.at, label: [x, y], w, o});
        y += 33;
      }
    };
    stack(L, 346, 190);
    stack(R, 1080, 190);
    return out;
  };
}

// el control de velocidad, en escala logarítmica: de ×0,1 a ×100
export const SPEED = [0.1, 100];
export const speedK = (v) => Math.log(Math.min(SPEED[1], Math.max(SPEED[0], v)) / SPEED[0]) / Math.log(SPEED[1] / SPEED[0]);
export const speedFromK = (k) => SPEED[0] * Math.pow(SPEED[1] / SPEED[0], k);
export function makeConsoleFrame(ui, st) {
  const labels = makeLabels(st);
  return (s) => {
    const m = s.mech;
    ui.update({
      ...m,
      view: s.view,
      display: s.display,
      paused: s.paused ?? false,
      phaseText: phaseText(m, s.manual, s.paused),
      speed: s.speed,
      speedK: s.speedK,
      manual: s.manual ?? false,
      callouts: labels({...m, ex: s.explode}, s.labels, s.view),
      cursor: s.cursor,
    });
  };
}

export function makeFilm() {
  return async ({canvas, capture}) => {
    const st = createStage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'));
    const cursorAt = makeCursor(ui);
    const frame = makeConsoleFrame(ui, st);
    window.CS = st;
    return {
      resize,
      render(t) {
        const m = stateAt(tauAt(t), 6);
        const disp = displayAt(t);
        const explode = easedDisplay('explode', t, 0.9);
        const cam = camAt(t, disp.orbit);
        st.frame({...m, xray: easedDisplay('xray', t), explode}, {...cam, az: cam.az * D2R, el: cam.el * D2R});
        const [vt0, view] = viewAt(t);
        const rate = rateAt(t);
        frame({mech: m, view, display: disp, explode, speed: rate, speedK: speedK(rate), labels: easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t), cursor: cursorAt(t)});
        return {};
      },
    };
  };
}
export const run = () => runSim(DEFAULTS, makeFilm());
