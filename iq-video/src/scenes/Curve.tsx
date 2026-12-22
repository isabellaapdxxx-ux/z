import React from 'react';
import {AX, C, Dots, Fill, T, clamp, cue, ease, iqx, lerp, pop, pr} from '../lib';
import {Ruler} from './What';

// 200 "people" placed at exact quantiles of a normal distribution (mean 100, SD 15), stacked in 3-point columns.
const N = 200, BIN = 3, SP = 28, R = 12;
const inv = (p: number): number => { // Acklam's inverse normal CDF
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - 0.02425) return -inv(1 - p);
  const q = p - 0.5, r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
};
type Dot = {iq: number; col: number; row: number; order: number};
const dots: Dot[] = (() => {
  const cnt: Record<number, number> = {};
  return Array.from({length: N}, (_, i) => {
    const iq = 100 + 15 * inv((i + 0.5) / N); const col = Math.floor((iq - 100) / BIN);
    cnt[col] = (cnt[col] ?? 0) + 1;
    const h = Math.sin((i + 1) * 78.233) * 43758.5453; const f = h - Math.floor(h);
    return {iq, col, row: cnt[col] - 1, order: f};
  });
})();
export const dotShares = {in68: dots.filter((d) => d.iq > 85 && d.iq < 115).length / N, in95: dots.filter((d) => d.iq > 70 && d.iq < 130).length / N, above: dots.filter((d) => d.iq > 130).length / N};

const pdf = (z: number) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
const FLOOR = AX.y - 8;
const cy = (iq: number) => FLOOR - 10 - N * (BIN / 15) * pdf((iq - 100) / 15) * SP;
const path = (a: number, b: number) => Array.from({length: 121}, (_, i) => { const q = lerp(a, b, i / 120); return `${i ? 'L' : 'M'} ${iqx(q).toFixed(1)} ${cy(q).toFixed(1)}`; }).join(' ');

export const Curve: React.FC<{t: number}> = ({t}) => {
  const span = cue.rainEnd - cue.rain - 0.55;
  const draw = pr(t, cue.curve - 0.1, 0.75, ease.io);
  const k68 = pr(t, cue.p68 - 0.1, 0.55, ease.outQ), k95 = pr(t, cue.p95 - 0.1, 0.55, ease.outQ), z = pr(t, cue.zoom - 0.1, 0.9, ease.io);
  const lo = lerp(100, 85, k68) - 15 * k95, hi = lerp(100, 115, k68) + 15 * k95;
  const pct = Math.round(lerp(68 * pr(t, cue.p68 - 0.15, 0.6), 95, k95));
  // camera: glide, then push into the right tail
  const S = lerp(1 + 0.014 * Math.sin(Math.max(0, t - cue.t2 - 0.4) * 0.9), 2.0 + 0.03 * Math.sin(t * 1.4), z);
  const fx = lerp(960, iqx(136), z), fy = lerp(560, 735, z), ox = lerp(960, 640, z), oy = lerp(560, 615, z);
  const col = (d: Dot) => {
    if (d.iq > 130) return z > 0.3 ? C.coral : C.paper;
    if (k68 > 0 && d.iq > 85 && d.iq < 115) return Math.abs(d.iq - 100) < 15 * k68 ? C.yellow : C.paper;
    if (k95 > 0 && d.iq > 70 && d.iq < 130) return Math.abs(d.iq - 100) < 15 + 15 * k95 ? C.sky : C.paper;
    return C.paper;
  };
  const hot: Record<number, string> = {};
  if (t > cue.b85 && t < cue.p95) hot[85] = C.yellow;
  if (t > cue.b115 && t < cue.p95) hot[115] = C.yellow;
  if (t > cue.b70 && t < cue.zoom) hot[70] = C.sky;
  if (t > cue.b130) hot[130] = z > 0.3 ? C.coral : C.sky;
  const wall = (iq: number, color: string) => <line key={iq + color} x1={iqx(iq)} x2={iqx(iq)} y1={FLOOR} y2={lerp(FLOOR, Math.min(cy(iq) - 36, 560), 1)} stroke={color} strokeWidth={8} strokeDasharray="18 14" strokeDashoffset={-t * 40} strokeLinecap="round" />;
  return (
    <Fill style={{background: C.ink}}>
      <Dots t={t} color={C.ink2} id="cd" r={7} vx={36} vy={-26} />
      <div style={{position: 'absolute', inset: 0, transformOrigin: '0 0', transform: `translate(${ox}px, ${oy}px) scale(${S}) translate(${-fx}px, ${-fy}px)`}}>
        <svg width={1920} height={1080} style={{position: 'absolute', overflow: 'visible'}}>
          {k68 > 0 && <path d={`${path(lo, hi)} L ${iqx(hi)} ${FLOOR} L ${iqx(lo)} ${FLOOR} Z`} fill={k95 > 0.5 ? C.sky : C.yellow} opacity={0.2 * (1 - z)} />}
          {z > 0 && <path d={`${path(130, 156)} L ${iqx(156)} ${FLOOR} L ${iqx(130)} ${FLOOR} Z`} fill={C.coral} opacity={0.35 * z} />}
          {dots.map((d, i) => {
            const t0 = cue.rain + d.order * span + d.row * 0.012; if (t < t0) return null;
            const k = clamp((t - t0) / 0.5); const fall = k < 0.72 ? Math.pow(k / 0.72, 2) : 1 - 0.05 * Math.sin(((k - 0.72) / 0.28) * Math.PI);
            const y1 = FLOOR - R - 4 - d.row * SP; const y = lerp(-60, y1, fall);
            const x = iqx(100 + (d.col + 0.5) * BIN);
            const wave = t > cue.curve + 0.6 ? Math.sin(t * 3 - x * 0.006) * 1.8 : 0; // gentle ripple so the crowd stays alive
            const dim = z > 0 && d.iq < 130 ? lerp(1, 0.28, z) : 1;
            return <circle key={i} cx={x} cy={y + wave} r={R + (z > 0.3 && d.iq > 130 ? Math.sin(t * 6 + i) * 1.5 : 0)} fill={col(d)} opacity={dim} />;
          })}
          {draw > 0 && <path d={path(47, 153)} fill="none" stroke={C.paper} strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray={`${draw} 2`} />}
          {k68 > 0 && z < 0.5 && [wall(lo, k95 > 0.3 ? C.sky : C.yellow), wall(hi, k95 > 0.3 ? C.sky : C.yellow)]}
          {z > 0.5 && wall(130, C.coral)}
        </svg>
        <Ruler t={t} color={C.paper} labels={1} hot={hot} />
      </div>
      {t > cue.curve && t < cue.p68 && <T x={960} y={150} size={132} wd={116} color={C.paper} scale={pop(t, cue.curve, 0.36)} op={1 - pr(t, cue.p68 - 0.3, 0.2)}>THE BELL CURVE</T>}
      {k68 > 0 && z < 1 && (
        <div style={{position: 'absolute', inset: 0, opacity: 1 - clamp(z * 2.2), transform: `translateY(${-z * 200}px)`}}>
          <T x={935} y={156} size={236} wd={104} align="right" color={k95 > 0.5 ? C.sky : C.yellow} scale={pop(t, cue.p68 - 0.12, 0.36) * (1 + 0.14 * Math.sin(Math.PI * clamp((t - cue.p95 + 0.1) / 0.4)))}>{pct}%</T>
          <T x={980} y={116} size={58} w={800} align="left" color={C.paper} scale={pop(t, cue.p68 + 0.35, 0.36)}>OF PEOPLE SCORE</T>
          <T x={980} y={200} size={104} align="left" wd={108} color={C.paper} scale={t < cue.p95 ? pop(t, cue.b85 - 0.15, 0.36) : pop(t, cue.b70 - 0.15, 0.36)}>{t < cue.p95 ? '85 – 115' : '70 – 130'}</T>
        </div>
      )}
      {z > 0 && (
        <>
          <T x={1375} y={560} size={66} w={850} color={C.paper} scale={pop(t, cue.zoom + 0.35, 0.36)}>SCORE ABOVE 130</T>
          <T x={1375} y={355 + Math.sin(t * 3) * 6} size={360} wd={110} color={C.coral} scale={pop(t, cue.p2 - 0.06, 0.4)}>2%</T>
          <T x={1375} y={140} size={66} w={800} color={C.coral} scale={pop(t, cue.p2 - 0.3, 0.36)}>ONLY ABOUT</T>
        </>
      )}
    </Fill>
  );
};
