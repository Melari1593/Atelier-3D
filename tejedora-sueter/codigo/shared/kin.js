// La matemática de una tejedora plana doméstica de una fontura (galga estándar). Sin three.js. Unidades: mm, s.
// Una sola entrada mueve todo: tau, el tiempo real del programa (s). De tau salen la posición y el sentido del carro,
// el desplazamiento de cada una de las 200 agujas, la fase del ciclo de la aguja de lengüeta, las filas y las puntadas.
// Principio: mecanismo 106 de 507 Movements (levas ranuradas que dan movimiento rectilíneo alterno), aquí con la leva
// plana: el carro arrastra una ranura en su cara inferior y el talón de cada aguja la sigue.
// Cotas reales: 200 agujas a 4,5 mm (galga estándar); cuerpo de 1058 x 262 x 105 mm. Lo demás es (sup).

export const BED = {
  n: 200,
  pitch: 4.5,
  w: 1058,
  d: 262,
  h: 105,
  work: [51, 150], // agujas de trabajo: L50 a R50, 100 agujas, para la espalda del suéter (sup)
  needleLen: 110, // largo de la aguja (sup)
};
// número de la aguja (1..200) -> x (mm) del centro; L100..L1 a la izquierda, R1..R100 a la derecha
export const needleX = (i) => (i - 100.5) * BED.pitch;
export const needleName = (i) => (i <= 100 ? `L${101 - i}` : `R${i - 100}`);
export const isWorking = (i) => i >= BED.work[0] && i <= BED.work[1];
export const N_WORK = BED.work[1] - BED.work[0] + 1;
export const WORK_W = N_WORK * BED.pitch; // 450 mm

// ------------------------------------------------------------ la leva del carro (vista desde abajo)
// s: distancia de la aguja al centro del carro, medida en el sentido de avance (s > 0: delante del carro).
// Al pasar el carro, s va de +LOCK a -LOCK. La leva central empuja la aguja hacia adelante (despeje: la lengüeta
// se abre y el bucle viejo baja al vástago); el guiahilo pone el hilo en el gancho; la leva de puntada la recoge más
// atrás de la posición B (el bucle viejo cierra la lengüeta y cae sobre el hilo nuevo: se forma el punto); al final la
// aguja vuelve a B.
export const CAM = {
  lock: 70, // media longitud de la cerradura de levas (sup)
  clear: 12, // avance de despeje sobre la posición B (sup)
  feed: 4, // el guiahilo está 4 mm delante del centro (sup)
};
export const stitchDepth = (dial) => 3 + 0.6 * dial; // mm detrás de B; dial 0-10 (sup)
export const rowHeight = (dial) => 1.2 + 0.22 * dial; // alto de una fila de punto jersey, mm (sup)
const sm = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
// tramos del perfil (s en mm, de adelante hacia atrás)
export const SEG = {raise0: 50, raise1: 16, top1: -2, low1: -30, back1: -48};
/** desplazamiento de la aguja (mm, + hacia el frente) en la posición s de la leva */
export function camProfile(s, dial) {
  const D = stitchDepth(dial);
  if (s >= SEG.raise0) return 0;
  if (s >= SEG.raise1) return CAM.clear * (1 - sm(SEG.raise1, SEG.raise0, s));
  if (s >= SEG.top1) return CAM.clear;
  if (s >= SEG.low1) return CAM.clear - (CAM.clear + D) * (1 - sm(SEG.low1, SEG.top1, s));
  if (s >= SEG.back1) return -D * sm(SEG.back1, SEG.low1, s);
  return 0;
}
export const PHASES = [
  {id: 'B', name: 'Espera en la posición B', short: 'ESPERA'},
  {id: 'up', name: 'Avanza: la lengüeta se abre', short: 'DESPEJE'},
  {id: 'feed', name: 'El gancho toma el hilo', short: 'HILO'},
  {id: 'down', name: 'Retrocede: cierra y tumba el bucle', short: 'PUNTO'},
  {id: 'back', name: 'Vuelve a B con el punto nuevo', short: 'VUELTA'},
];
export function phaseAt(s) {
  if (s >= SEG.raise0 || s < SEG.back1) return 0;
  if (s >= SEG.raise1) return 1;
  if (s >= SEG.top1) return 2;
  if (s >= SEG.low1) return 3;
  return 4;
}
/** apertura de la lengüeta: 0 cerrada, 1 abierta (recostada sobre el vástago) */
export function latchAt(s) {
  if (s >= SEG.raise0 || s < SEG.back1) return 0;
  const up = 1 - sm(SEG.raise1 + 6, SEG.raise0 - 8, s); // el bucle viejo la abre al avanzar
  const close = sm(SEG.low1 + 6, SEG.top1 - 10, s); // el bucle viejo la cierra al retroceder
  return Math.min(up, close);
}

// ------------------------------------------------------------ el programa: el carro va y viene
export const PASS_T = 1.5; // s por pasada (sup)
export const ROWS = 160; // filas de la espalda (sup)
export const T_TOTAL = ROWS * PASS_T;
export const CARR_TRAVEL = WORK_W / 2 + CAM.lock + 40; // el centro del carro sale de las agujas de trabajo
/** estado de todo en el tiempo real tau (s) */
export function stateAt(tau, dial = 6) {
  const t = Math.min(Math.max(tau, 0), T_TOTAL);
  const done = tau >= T_TOTAL;
  let k = Math.floor(t / PASS_T);
  if (k >= ROWS) k = ROWS - 1;
  const f = done ? 1 : (t - k * PASS_T) / PASS_T;
  const dir = k % 2 === 0 ? 1 : -1; // pasadas pares: de izquierda a derecha
  const g = (ff) => sm(0.06, 0.94, ff); // arranque y frenado suaves en los extremos
  const x = dir * (-CARR_TRAVEL + 2 * CARR_TRAVEL * g(f));
  const df = 0.004;
  const vel = (dir * 2 * CARR_TRAVEL * (g(Math.min(1, f + df)) - g(Math.max(0, f - df)))) / (2 * df * PASS_T);
  // agujas de trabajo que ya pasó la leva de puntada en esta pasada
  let knitted = 0;
  for (let i = BED.work[0]; i <= BED.work[1]; i++) if (dir * (needleX(i) - x) < SEG.low1) knitted++;
  const rowsDone = done ? ROWS : k + knitted / N_WORK;
  return {
    tau: t,
    done,
    pass: k,
    dir,
    x,
    vel,
    dial,
    depth: stitchDepth(dial),
    knitted: done ? N_WORK : knitted,
    rowsDone,
    stitches: Math.round(rowsDone * N_WORK),
    length: rowsDone * rowHeight(dial),
    prog: t / T_TOTAL,
  };
}
/** desplazamiento y fase de la aguja i con el carro en el estado st */
export function needleAt(i, st) {
  if (!isWorking(i)) return {z: -28, phase: -1, latch: 0, s: null, fed: false}; // posición A, fuera de la leva
  const s = st.dir * (needleX(i) - st.x);
  return {z: camProfile(s, st.dial), phase: phaseAt(s), latch: latchAt(s), s, fed: s < CAM.feed && s > SEG.back1};
}
export const TRACK = 101; // la aguja que sigue el panel 01: R1
export const fmtTime = (s) => {
  s = Math.max(0, Math.round(s));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
