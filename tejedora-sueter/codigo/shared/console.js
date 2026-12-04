// La consola de la tejedora, a 1600 x 900: cabecera con el principio (mecanismo 106), 01 el ciclo de la aguja de
// lengüeta R1 visto de lado, 02 la leva del carro vista desde abajo con los talones que la siguen, 03 la pieza del
// suéter, 04 vistas, 05 visualización, 06 el dial de puntada, 07 el programa de tejido, 08 la máquina, y las
// etiquetas con guías hacia las piezas. update(s) redibuja todo desde el estado del cuadro.
import {BED, CAM, N_WORK, PASS_T, PHASES, ROWS, T_TOTAL, TRACK, WORK_W, camProfile, fmtTime, needleAt, needleX, rowHeight} from './kin.js';

export const C = {ink: '#2a2521', mute: '#9b8f80', faint: '#d9cdbb', line: '#eadfcd', panel: 'rgba(252,249,244,.95)', or: '#e3562a', yarn: '#2f7f86', steel: '#8d9397'};
export const VIEWS = ['general', 'frente', 'carro', 'agujas', 'levas', 'tejido'];
export const VIEW_LABEL = {general: 'GENERAL', frente: 'FRENTE', carro: 'CARRO', agujas: 'AGUJAS', levas: 'LEVAS', tejido: 'TEJIDO'};
export const DISPLAY = ['labels', 'xray', 'explode', 'orbit'];
export const DISPLAY_LABEL = {labels: 'ETIQUETAS', xray: 'RAYOS X', explode: 'DESPIECE', orbit: 'ÓRBITA'};
const n = (x, d = 1) => x.toFixed(d).replace('.', ',');
const CSS = `
#app{font-family:Inter,system-ui,sans-serif;color:${C.ink};-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.ui{position:absolute;inset:0;pointer-events:none}
.mo{font-family:'JetBrains Mono',ui-monospace,monospace}
.cp{position:absolute;background:${C.panel};border:1px solid ${C.line};border-radius:6px;box-shadow:0 2px 10px rgba(120,90,50,.08)}
.ph{position:absolute;display:flex;align-items:center;gap:9px;font:700 10.5px 'JetBrains Mono',monospace;letter-spacing:1.8px}
.ph i{display:block;width:3px;height:13px;background:${C.or}}
.pn{position:absolute;font:500 9.5px 'JetBrains Mono',monospace;color:${C.mute};letter-spacing:1px}
.sm{font:500 9px 'JetBrains Mono',monospace;letter-spacing:1.6px;color:${C.mute};text-transform:uppercase;white-space:nowrap}
.rv{position:absolute;font:600 11px 'JetBrains Mono',monospace;white-space:nowrap;text-align:right}
.bt{position:absolute;height:21px;padding:0 10px;display:flex;align-items:center;justify-content:center;border:1px solid ${C.faint};border-radius:4px;background:#fffdf9;font:700 9.4px 'JetBrains Mono',monospace;letter-spacing:1.3px;color:${C.ink};white-space:nowrap}
.call{position:absolute;white-space:nowrap}
.call b{display:flex;align-items:center;gap:6px;font:700 9.4px 'JetBrains Mono',monospace;letter-spacing:1.3px;color:${C.ink}}
.call b i{display:block;width:6px;height:6px;background:${C.or}}
.call span{display:block;font:500 7.8px 'JetBrains Mono',monospace;letter-spacing:1.2px;color:${C.mute};margin-top:2px}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.or};opacity:0;z-index:49}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const txt = (x, y, s, anchor = 'start', col = C.mute, extra = '') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="JetBrains Mono" font-size="7.4" letter-spacing="1" fill="${col}" ${extra}>${s}</text>`;

export function createConsole(app) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const ui = el(`<div class="ui"></div>`);
  app.appendChild(ui);
  const add = (h) => {
    const x = el(h);
    ui.appendChild(x);
    return x;
  };
  const panel = (x, y, w, h, title, num) => {
    add(`<div class="cp" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>`);
    add(`<div class="ph" style="left:${x + 14}px;top:${y + 13}px"><i></i>${title}</div>`);
    add(`<div class="pn" style="right:${1600 - x - w + 14}px;top:${y + 15}px">${num}</div>`);
  };
  const row = (x, y, w, label) => {
    add(`<div class="sm" style="position:absolute;left:${x}px;top:${y + 2}px">${label}</div>`);
    return add(`<div class="rv" style="right:${1600 - x - w}px;top:${y}px"></div>`);
  };

  // ------------------------------------------------------------ cabecera
  add(`<div style="position:absolute;left:0;top:0;width:1600px;height:104px;background:linear-gradient(#efe9df 0%,rgba(239,233,223,.92) 78%,rgba(239,233,223,0) 100%)"></div>`);
  add(`<div style="position:absolute;left:0;top:0;width:150px;height:89px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:30px;top:26px" width="96" height="40"><g fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M4 24 H66"/><path d="M66 24 q12 0 12 -9 q0 -8 -9 -8 h-5"/><path d="M50 24 L62 12"/><path d="M28 24 v9 h7 v-9"/></g></svg>`);
  add(`<div class="sm" style="position:absolute;left:172px;top:22px;letter-spacing:2.4px">TEJEDORA PLANA DE UNA FONTURA · GALGA ESTÁNDAR 4,5 MM</div>`);
  add(`<div style="position:absolute;left:171px;top:37px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Tejedora para suéter <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:172px;top:77px;font-size:11.2px;letter-spacing:2.2px;color:#6d6357">LEVAS DEL CARRO · AGUJAS DE LENGÜETA · UNA PASADA = UNA FILA</div>`);
  add(`<div class="sm" style="position:absolute;left:930px;top:30px;letter-spacing:2.4px">FILA</div>`);
  const bigRow = add(`<div style="position:absolute;left:929px;top:44px;color:${C.or};font-size:38px;font-weight:700;letter-spacing:-.8px;line-height:1;white-space:nowrap"></div>`);
  add(`<div style="position:absolute;left:1112px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1128px;top:30px;letter-spacing:2.4px">PUNTADAS</div>`);
  const bigSt = add(`<div style="position:absolute;left:1127px;top:44px;font-size:38px;font-weight:700;letter-spacing:-.8px;line-height:1"></div>`);
  add(`<div style="position:absolute;left:1316px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1332px;top:34px;line-height:14px;letter-spacing:1.8px">PRINCIPIO · MECANISMO 106<br>LEVA RANURADA → VAIVÉN<br>CARRO ALTERNO → AGUJA ALTERNA</div>`);

  // ------------------------------------------------------------ 01 ciclo de la aguja
  panel(28, 112, 290, 340, 'CICLO DE LA AGUJA R1', '01');
  add(`<div class="sm" style="position:absolute;left:42px;top:140px">VISTA LATERAL · LA AGUJA DEL CENTRO</div>`);
  const side = add(`<svg style="position:absolute;left:42px;top:154px" width="262" height="150"></svg>`);
  const phaseRows = PHASES.map((p, i) => add(`<div class="mo" style="position:absolute;left:42px;top:${312 + i * 18}px;width:262px;font-size:9.2px;letter-spacing:.4px;white-space:nowrap;overflow:hidden"></div>`));
  const r01 = ['AVANCE SOBRE B', 'LENGÜETA'].map((l, i) => row(42, 408 + i * 20, 262, l));

  // ------------------------------------------------------------ 02 levas
  panel(28, 466, 290, 262, 'LEVAS DEL CARRO', '02');
  add(`<div class="sm" style="position:absolute;left:42px;top:494px">VISTA DESDE ABAJO · TALONES EN LA RANURA</div>`);
  const cam = add(`<svg style="position:absolute;left:42px;top:508px" width="262" height="122"></svg>`);
  const r02 = ['SENTIDO', 'VELOCIDAD DEL CARRO', 'DESPEJE · PROFUNDIDAD'].map((l, i) => row(42, 638 + i * 22, 262, l));

  // ------------------------------------------------------------ 03 pieza
  panel(1290, 112, 282, 290, 'PIEZA · SUÉTER', '03');
  const piece = add(`<svg style="position:absolute;left:1304px;top:142px" width="254" height="192"></svg>`);
  const r03 = ['ESPALDA, LARGO TEJIDO', 'ANCHO'].map((l, i) => row(1304, 350 + i * 21, 254, l));

  // ------------------------------------------------------------ 04, 05, 06
  const btn = {};
  const btnRow = (keys, labels, x0, y, wmax = 254) => {
    let x = x0;
    let yy = y;
    for (const k of keys) {
      const w = Math.round(labels[k].length * 7.1 + 22);
      if (x + w > x0 + wmax) {
        x = x0;
        yy += 30;
      }
      btn[k] = add(`<div class="bt" style="left:${x}px;top:${yy}px;width:${w}px;height:23px">${labels[k]}</div>`);
      x += w + 6;
    }
  };
  panel(1290, 416, 282, 106, 'VISTAS', '04');
  btnRow(VIEWS, VIEW_LABEL, 1304, 451);
  panel(1290, 536, 282, 76, 'VISUALIZACIÓN', '05');
  btnRow(DISPLAY, DISPLAY_LABEL, 1304, 571);
  panel(1290, 626, 282, 102, 'DIAL DE PUNTADA', '06');
  add(`<div style="position:absolute;left:1304px;top:659px;width:254px;height:28px;border-radius:5px;background:#efe6d8"></div>`);
  btn.auto = add(`<div class="bt" style="left:1307px;top:662px;width:123px;height:22px;border:none;background:transparent">PROGRAMA · 6</div>`);
  btn.manual = add(`<div class="bt" style="left:1432px;top:662px;width:123px;height:22px;border:none;background:transparent">A MANO</div>`);
  const MD = {x: 1328, w: 180};
  add(`<div class="sm" style="position:absolute;left:1304px;top:704px">0</div><div class="sm" style="position:absolute;left:1514px;top:704px">10</div>`);
  add(`<div style="position:absolute;left:${MD.x}px;top:709px;width:${MD.w}px;height:3px;background:#efe6d8;border-radius:2px"></div>`);
  const mdFill = add(`<div style="position:absolute;left:${MD.x}px;top:709px;height:3px;background:${C.or};border-radius:2px"></div>`);
  const mdKnob = add(`<div style="position:absolute;top:703px;width:15px;height:15px;margin-left:-7.5px;border-radius:50%;background:#fff;border:2px solid ${C.or};box-sizing:border-box"></div>`);
  const mdVal = add(`<div class="mo" style="position:absolute;left:1534px;top:703px;font-size:10.5px;font-weight:700"></div>`);

  // ------------------------------------------------------------ 07 programa
  panel(340, 752, 700, 108, 'PROGRAMA DE TEJIDO · ESPALDA', '07');
  btn.play = add(`<div class="bt" style="left:355px;top:795px;width:44px;height:44px;border-radius:50%;border:none;background:${C.or};color:#fff;font-size:15px"></div>`);
  const opPhase = add(`<div class="mo" style="position:absolute;left:416px;width:464px;top:790px;font-size:9.6px;font-weight:700;letter-spacing:1.4px;color:${C.or};white-space:nowrap"></div>`);
  const TL = {x: 418, w: 460};
  add(`<div style="position:absolute;left:${TL.x}px;top:820px;width:${TL.w}px;height:3px;background:#efe6d8;border-radius:2px"></div>`);
  const tlFill = add(`<div style="position:absolute;left:${TL.x}px;top:820px;height:3px;background:${C.or};border-radius:2px"></div>`);
  const tlKnob = add(`<div style="position:absolute;top:814px;width:15px;height:15px;margin-left:-7.5px;border-radius:50%;background:#fff;border:2px solid ${C.or};box-sizing:border-box"></div>`);
  const tlTime = add(`<div class="mo" style="position:absolute;left:416px;top:834px;font-size:9.6px;color:${C.mute};letter-spacing:1px"></div>`);
  add(`<div class="sm" style="position:absolute;left:898px;top:805px">VELOCIDAD</div>`);
  const SP = {x: 900, w: 90};
  add(`<div style="position:absolute;left:${SP.x}px;top:823px;width:${SP.w}px;height:3px;background:#efe6d8;border-radius:2px"></div>`);
  const spFill = add(`<div style="position:absolute;left:${SP.x}px;top:823px;height:3px;background:${C.or};border-radius:2px"></div>`);
  const spKnob = add(`<div style="position:absolute;top:817px;width:15px;height:15px;margin-left:-7.5px;border-radius:50%;background:#fff;border:2px solid ${C.or};box-sizing:border-box"></div>`);
  const spVal = add(`<div class="mo" style="position:absolute;left:996px;top:818px;font-size:10px;font-weight:700"></div>`);

  // ------------------------------------------------------------ 08 la máquina
  panel(1054, 752, 518, 108, 'LA MÁQUINA', '08');
  const r08a = ['AGUJAS · GALGA', 'TRABAJANDO', 'ESTA PASADA'].map((l, i) => row(1068, 786 + i * 21, 230, l));
  const r08b = ['TIEMPO POR PASADA', 'FILAS POR PASADA', 'ALTO DE FILA'].map((l, i) => row(1318, 786 + i * 21, 240, l));

  add(`<div style="position:absolute;left:0;top:866px;width:1600px;height:34px;background:linear-gradient(rgba(239,233,223,0),#efe9df 40%)"></div>`);
  add(`<div class="sm" style="position:absolute;left:340px;top:882px;letter-spacing:2px">MODELO DE ESTUDIO · 200 AGUJAS A 4,5 MM SON REALES; LO DEMÁS ES SUPUESTO · UNA SOLA ENTRADA: EL TIEMPO DEL PROGRAMA</div>`);

  // ------------------------------------------------------------ etiquetas y puntero
  const callSvg = add(`<svg style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = add(`<div style="position:absolute;inset:0"></div>`);
  const ring = add(`<div class="ring"></div>`);
  const cur = add(`<div class="cur"><svg width="22" height="22" viewBox="0 0 34 34"><path d="M4 3 L30 13.5 L17.5 17.5 L13.5 30 Z" fill="#111" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg></div>`);
  const centre = (x) => {
    const r = x.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  const spots = Object.fromEntries(Object.entries(btn).map(([k, x]) => [k, centre(x)]));
  const pointer = (c) => {
    cur.style.display = c.x < 0 ? 'none' : 'block';
    cur.style.transform = `translate(${(c.x - 3).toFixed(2)}px, ${(c.y - 2).toFixed(2)}px) scale(${c.press ? 0.88 : 1})`;
    ring.style.left = `${c.ringX}px`;
    ring.style.top = `${c.ringY}px`;
    ring.style.opacity = String(c.ring * 0.85);
    ring.style.transform = `scale(${(0.35 + 0.9 * (1 - c.ring)).toFixed(3)})`;
  };

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    MD,
    update(s) {
      bigRow.innerHTML = `${Math.min(ROWS, Math.floor(s.rowsDone + 1e-6))}<span style="font-size:16px;font-weight:600;margin-left:4px">/ ${ROWS}</span>`;
      bigSt.textContent = s.stitches.toLocaleString('es-CO');
      // 01: la aguja R1 de lado. El borde (postes) es fijo; la aguja avanza y retrocede
      {
        const nd = needleAt(TRACK, s);
        const k = 7.2; // px por mm
        const gx = 150; // línea de los postes
        const yN = 74;
        const hookX = gx - 3 * k + nd.z * k; // en B, el gancho queda 3 mm detrás del borde
        let h = `<rect x="0" y="${yN + 7}" width="${gx + 4}" height="10" fill="#e7e0d4"/><line x1="${gx}" x2="${gx}" y1="20" y2="${yN + 24}" stroke="${C.ink}" stroke-dasharray="3 3"/>`;
        h += txt(gx + 4, 16, 'BORDE (POSTES)') + txt(0, 16, '← ATRÁS');
        h += `<path d="M${gx + 3} ${yN + 2} q8 30 3 62" stroke="${C.yarn}" stroke-width="5" fill="none" stroke-linecap="round"/>` + txt(gx + 14, 136, 'TEJIDO');
        h += `<rect x="${(hookX - 230).toFixed(1)}" y="${yN - 1.5}" width="230" height="3" fill="${C.steel}"/>`;
        h += `<rect x="${(hookX - 104).toFixed(1)}" y="${yN - 14}" width="8" height="13" fill="${nd.phase > 0 ? C.or : C.steel}"/>` + txt(hookX - 100, yN + 30, 'TALÓN', 'middle');
        h += `<path d="M${hookX.toFixed(1)} ${yN} q6 0 6 -6 q0 -6 -6 -6 h-4" fill="none" stroke="${C.steel}" stroke-width="2.6" stroke-linecap="round"/>`;
        const px = hookX - 22;
        const ang = (Math.PI - 0.35) * nd.latch;
        const lx = px + Math.cos(ang) * 24;
        const ly = yN - 3 - Math.sin(ang) * 6;
        const working = nd.phase === 1 || nd.phase === 3;
        h += `<line x1="${px.toFixed(1)}" y1="${yN - 2}" x2="${lx.toFixed(1)}" y2="${ly.toFixed(1)}" stroke="${working ? C.or : C.ink}" stroke-width="2.6" stroke-linecap="round"/><circle cx="${px.toFixed(1)}" cy="${yN - 2}" r="2.2" fill="${C.ink}"/>` + txt(px, yN - 24, 'LENGÜETA', 'middle');
        h += `<ellipse cx="${gx - 2}" cy="${yN - 1}" rx="4" ry="12" fill="none" stroke="${C.yarn}" stroke-width="2.6"/>`;
        if (nd.fed) h += `<circle cx="${(hookX + 2).toFixed(1)}" cy="${yN - 6}" r="3.4" fill="${C.yarn}"/>`;
        if (nd.s !== null && Math.abs(nd.s - CAM.feed) < 14) h += `<path d="M${(hookX + 2).toFixed(1)} 26 V${yN - 14}" stroke="${C.or}" stroke-width="1.4" stroke-dasharray="2 2"/>` + txt(hookX + 6, 32, 'GUIAHILO', 'start', C.or);
        h += txt(0, 148, nd.s === null ? '' : Math.abs(nd.s) > 82 ? 'EL CARRO ESTÁ LEJOS' : `EL CARRO A ${n(Math.abs(nd.s), 0)} MM`);
        side.innerHTML = h;
        PHASES.forEach((p, i) => {
          const on = i === nd.phase;
          phaseRows[i].innerHTML = `<span style="color:${on ? C.or : C.faint}">${on ? '▶' : '·'}</span> <span style="color:${on ? C.ink : C.mute};font-weight:${on ? 700 : 500}">${p.name}</span>`;
        });
        r01[0].innerHTML = `<span style="color:${nd.z !== 0 ? C.or : C.ink}">${nd.z >= 0 ? '+' : '−'}${n(Math.abs(nd.z))} mm</span>`;
        r01[1].textContent = nd.latch > 0.5 ? 'ABIERTA' : 'CERRADA';
      }
      // 02: la ranura de la leva y los talones de las agujas de trabajo dentro de la cerradura
      {
        const kx = 1.55;
        const cx = 131;
        const ky = 3.0;
        const y0 = 62;
        const X = (sv) => cx + s.dir * sv * kx;
        const Y = (z) => y0 - z * ky;
        let p = '';
        for (let sv = 82; sv >= -82; sv -= 2) p += `${sv === 82 ? 'M' : 'L'}${X(sv).toFixed(1)} ${Y(camProfile(sv, s.dial)).toFixed(1)}`;
        let h = `<rect x="${Math.min(X(-CAM.lock), X(CAM.lock)).toFixed(1)}" y="16" width="${(2 * CAM.lock * kx).toFixed(1)}" height="92" fill="#4b5054" opacity=".08"/>`;
        h += `<line x1="0" x2="262" y1="${Y(0)}" y2="${Y(0)}" stroke="${C.faint}" stroke-dasharray="3 3"/>`;
        h += `<path d="${p}" fill="none" stroke="${C.or}" stroke-width="7" stroke-opacity=".22" stroke-linejoin="round"/><path d="${p}" fill="none" stroke="${C.or}" stroke-width="1.6"/>`;
        for (let i = BED.work[0]; i <= BED.work[1]; i++) {
          const sv = s.dir * (needleX(i) - s.x);
          if (Math.abs(sv) > 82) continue;
          const z = camProfile(sv, s.dial);
          h += `<rect x="${(X(sv) - 1.6).toFixed(1)}" y="${(Y(z) - 3).toFixed(1)}" width="3.2" height="6" fill="${i === TRACK ? C.ink : z !== 0 ? C.or : C.steel}"/>`;
        }
        h += `<line x1="${X(CAM.feed).toFixed(1)}" x2="${X(CAM.feed).toFixed(1)}" y1="16" y2="108" stroke="${C.yarn}" stroke-width="1.2" stroke-dasharray="2 2"/>` + txt(X(CAM.feed) + 3 * s.dir, 116, 'GUIAHILO', s.dir > 0 ? 'start' : 'end', C.yarn);
        const ar = s.dir > 0 ? `M226 8 h26 m-6 -4 l6 4 l-6 4` : `M36 8 h-26 m6 -4 l-6 4 l6 4`;
        h += `<path d="${ar}" fill="none" stroke="${C.ink}" stroke-width="1.4"/>`;
        h += txt(X(33), Y(13) - 8, 'LEVA CENTRAL', 'middle') + txt(X(-36), Y(-7) + 16, 'LEVA DE PUNTADA', 'middle') + txt(s.dir > 0 ? 262 : 0, Y(0) - 4, 'B', s.dir > 0 ? 'end' : 'start');
        cam.innerHTML = h;
        r02[0].textContent = s.dir > 0 ? 'IZQUIERDA → DERECHA' : 'DERECHA → IZQUIERDA';
        r02[1].textContent = `${n(Math.abs(s.vel) / 1000, 2)} m/s`;
        r02[2].innerHTML = `${n(CAM.clear, 0)} · <span style="color:${C.or}">${n(s.depth)} mm</span>`;
      }
      // 03: las piezas del suéter; la espalda se llena con las filas
      {
        const fr = Math.min(1, s.rowsDone / ROWS);
        const bx = 12;
        const by = 20;
        const bw = 96;
        const bh = 132;
        let h = txt(bx, 10, 'SE TEJE DE ABAJO HACIA ARRIBA');
        h += `<rect x="${bx}" y="${(by + bh * (1 - fr)).toFixed(1)}" width="${bw}" height="${(bh * fr).toFixed(1)}" fill="${C.yarn}"/><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="none" stroke="${C.ink}" stroke-width="1"/>`;
        if (fr > 0 && fr < 1) h += `<line x1="${bx - 6}" x2="${bx + bw + 6}" y1="${(by + bh * (1 - fr)).toFixed(1)}" y2="${(by + bh * (1 - fr)).toFixed(1)}" stroke="${C.or}" stroke-width="1.6"/>`;
        h += txt(bx + bw / 2, by + bh + 14, 'ESPALDA', 'middle', C.ink, 'font-weight="700"');
        h += `<path d="M128 20 h44 q12 22 24 0 h44 v132 h-112 Z" fill="none" stroke="${C.faint}"/>` + txt(184, by + bh + 14, 'DELANTERO', 'middle');
        h += `<path d="M134 176 h30 l8 14 h-46 Z M196 176 h30 l8 14 h-46 Z" fill="none" stroke="${C.faint}"/>` + txt(116, 188, 'MANGAS', 'end');
        piece.innerHTML = h;
        r03[0].innerHTML = `<span style="color:${C.or}">${n(s.length / 10)} cm</span>`;
        r03[1].textContent = `${n(WORK_W / 10)} cm · ${N_WORK} agujas`;
      }
      // botones
      const onBtn = (k, on) => {
        btn[k].style.background = on ? C.or : '#fffdf9';
        btn[k].style.color = on ? '#fff' : C.ink;
        btn[k].style.borderColor = on ? C.or : C.faint;
      };
      for (const k of VIEWS) onBtn(k, s.view === k);
      for (const k of DISPLAY) onBtn(k, !!s.display[k]);
      for (const k of ['auto', 'manual']) {
        const on = (k === 'manual') === !!s.manual;
        btn[k].style.background = on ? C.or : 'transparent';
        btn[k].style.color = on ? '#fff' : '#8d8274';
      }
      const mk = s.dial / 10;
      mdFill.style.width = `${(mk * MD.w).toFixed(1)}px`;
      mdKnob.style.left = `${(MD.x + mk * MD.w).toFixed(1)}px`;
      mdKnob.style.opacity = s.manual ? '1' : '.45';
      mdVal.textContent = n(s.dial);
      // 07
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      opPhase.textContent = s.phaseText;
      const kk = s.tau / T_TOTAL;
      tlFill.style.width = `${(kk * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + kk * TL.w).toFixed(1)}px`;
      tlTime.textContent = `${fmtTime(s.tau)} / ${fmtTime(T_TOTAL)} · TIEMPO REAL · PASADA ${s.pass + 1} DE ${ROWS}`;
      spFill.style.width = `${(s.speedK * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + s.speedK * SP.w).toFixed(1)}px`;
      spVal.textContent = s.speed < 1 ? `×${n(s.speed, 2)}` : `×${Math.round(s.speed)}`;
      // 08
      r08a[0].textContent = `${BED.n} · 4,5 mm`;
      r08a[1].textContent = `${N_WORK} · L50–R50`;
      r08a[2].innerHTML = `<span style="color:${C.or}">${s.knitted}</span> / ${N_WORK}`;
      r08b[0].textContent = `${n(PASS_T, 1)} s (sup)`;
      r08b[1].textContent = '1';
      r08b[2].textContent = `${n(rowHeight(s.dial), 2)} mm (sup)`;
      // etiquetas
      let lh = '';
      let ch = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx, ly] = c.label;
        const ex = lx > ax ? lx - 6 : lx + c.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${(ly + 6).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9" opacity="${c.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.4" fill="${C.or}" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
