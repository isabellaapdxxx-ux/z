import React from 'react';
import {AX, Burst, C, Cross, Dots, Fill, FONT, T, Tag, clamp, cue, ease, iqx, lerp, pop, pr, shake} from '../lib';

const N = 9;
const H = [170, 330, 110, 250, 300, 210, 420, 140, 290]; // bar heights, index 4 is "you"
const BASE = 800;
const bx = (i: number) => 960 + (i - 4) * 190;

const Person: React.FC<{x: number; y: number; color: string; s?: number; arm?: number}> = ({x, y, color, s = 1, arm = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${arm})`}>
    <circle cx={0} cy={-104} r={31} fill={color} />
    <path d="M -44 0 L -44 -26 A 44 44 0 0 1 44 -26 L 44 0 Z" fill={color} />
  </g>
);

const NotEqual: React.FC<{x: number; y: number; s: number; k: number; t: number}> = ({x, y, s, k}) => (
  <svg width={1920} height={1080} style={{position: 'absolute'}}>
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={C.coral} strokeWidth={30} strokeLinecap="round">
      <line x1={-70} x2={70} y1={-34} y2={-34} /><line x1={-70} x2={70} y1={34} y2={34} />
      {k > 0 && <line x1={-46} y1={100} x2={lerp(-46, 46, k)} y2={lerp(100, -100, k)} />}
    </g>
  </svg>
);

/** The ruler, also drawn by the bell-curve scene. */
export const Ruler: React.FC<{t: number; color: string; labels: number; grow?: number; thick?: number; hot?: Record<number, string>}> = ({color, labels, grow = 1, thick = 12, hot = {}}) => (
  <>
    <div style={{position: 'absolute', left: 960 - 790 * grow, width: 1580 * grow, top: AX.y - thick / 2, height: thick, borderRadius: 6, background: color}} />
    {[55, 70, 85, 100, 115, 130, 145].map((q) => {
      const k = ease.back(clamp(labels * 1.9 - Math.abs(q - 100) / 50));
      if (labels <= 0 || k <= 0) return null;
      return (
        <React.Fragment key={q}>
          <div style={{position: 'absolute', left: iqx(q) - 4, top: AX.y - 20 * k, width: 8, height: 40 * k, borderRadius: 4, background: color}} />
          <T x={iqx(q)} y={AX.y + 62} size={hot[q] ? 66 : 54} color={hot[q] ?? color} scale={k} w={850}>{q}</T>
        </React.Fragment>
      );
    })}
  </>
);

/** where the hopping ball is at time t: [iq, height] */
const hops: [number, number, number, number][] = [
  // t0, t1, from, to
  [cue.ruler + 0.45, cue.sd, 100, 100], [cue.sd, cue.sd + 0.5, 100, 115], [cue.sd + 0.85, cue.sd + 1.4, 115, 100],
  [cue.hop1 - 0.1, cue.hop1 + 0.35, 100, 85], [cue.hop2 - 0.1, cue.hop2 + 0.32, 85, 70], [cue.hop3 - 0.1, cue.hop3 + 0.5, 70, 100],
];

export const What: React.FC<{t: number}> = ({t}) => {
  const showA = t < cue.people + 0.35;
  const aOut = pr(t, cue.people - 0.1, 0.35, ease.in);
  const lv = pr(t, cue.level, 0.45, ease.io); // bars level out
  const fl = pr(t, cue.level + 0.42, 0.4, ease.io); // bars flatten into the ruler
  const leave = (i: number) => pr(t, cue.level + 0.02 + Math.abs(i - 4) * 0.035, 0.5, ease.in);
  const s100 = shake(t, cue.hundred + 0.12, 20, 0.5);
  const toTick = pr(t, cue.ruler, 0.45, ease.io);
  const labels = pr(t, cue.ruler + 0.25, 0.7, ease.lin);

  let ball: {iq: number; h: number} | null = null;
  if (t >= cue.ruler + 0.45) {
    let iq = 100, h = 0;
    for (const [a, b, f, g] of hops) {
      if (t >= a) { const k = clamp((t - a) / (b - a)); iq = lerp(f, g, k); h = Math.sin(k * Math.PI) * (f === g ? 420 * (1 - k) : Math.abs(f - g) > 15 ? 430 : 142); }
    }
    ball = {iq, h};
  }
  return (
    <Fill style={{background: C.paper}}>
      <Dots t={t} color="#F7DFB4" id="wd" r={7} vx={-30} vy={24} />
      <div style={{position: 'absolute', inset: 0, transform: `translate(${s100.x}px, ${s100.y}px)`}}>
        {showA && (
          <div style={{position: 'absolute', inset: 0, transform: `translateY(${-aOut * 1100}px)`}}>
            <T x={390} y={480 + Math.sin(t * 2.2) * 9} size={415} wd={112} scale={pop(t, cue.iqIn, 0.45)}>IQ</T>
            <NotEqual x={760} y={480} s={pop(t, cue.iqIn + 0.55, 0.35)} k={pr(t, cue.iqIn + 0.9, 0.2)} t={t} />
            {([['87%', cue.pct, cue.pctX, C.yellow, 1110, -4, 'PERCENTAGE'], ['A+', cue.grade, cue.gradeX, C.sky, 1560, 5, 'GRADE']] as const).map(([txt, a, x, col, cx, r, lab]) => {
              const k = pop(t, a - 0.08, 0.36); const cy = 480 + Math.sin(t * 2.4 + cx) * 10;
              return k > 0 && (
                <React.Fragment key={txt}>
                  <div style={{position: 'absolute', left: cx - 190, top: cy - 230, width: 380, height: 460, borderRadius: 44, background: col, transform: `rotate(${r}deg) scale(${k})`}}>
                    <T x={190} y={200} size={txt === 'A+' ? 210 : 150} wd={92}>{txt}</T>
                    <T x={190} y={385} size={44} w={800} wd={100}>{lab}</T>
                  </div>
                  <Cross t={t} t0={x} x={cx} y={cy - 26} s={135} />
                </React.Fragment>
              );
            })}
          </div>
        )}
        {t >= cue.people && t < cue.level + 0.95 && (
          <>
            {H.map((h0, i) => {
              const up = pr(t, cue.bars + Math.abs(i - 4) * 0.05 - 0.3, 0.6, ease.back);
              const wob = Math.sin(t * 2.3 + i * 1.7) * 9 * (1 - lv);
              const h = lerp(lerp((h0 + wob) * up, 215, lv), 12, fl);
              const w = lerp(120, 192, lv); const you = i === 4;
              const lit = you && t > cue.you;
              const y = lerp(BASE, AX.y + 6, fl);
              const pk = pop(t, cue.people + 0.05 + Math.abs(i - 4) * 0.045, 0.4); const lk = leave(i);
              return (
                <React.Fragment key={i}>
                  <div style={{position: 'absolute', left: bx(i) - w / 2, top: y - h, width: w, height: Math.max(0, h), background: lv > 0.98 ? C.ink : lit && lv < 0.6 ? C.coral : C.blue, borderRadius: lerp(18, 0, lv)}} />
                  {lk < 1 && <svg width={1920} height={1080} style={{position: 'absolute', overflow: 'visible'}}>
                    <Person x={bx(i) + (i - 4) * lk * 60} y={y - h - 2 - Math.sin(lk * Math.PI * 0.7) * 160 + lk * 160 - lk * lk * 900} color={lit ? C.coral : C.ink} s={pk * (lit ? 1.15 : 1)} arm={Math.sin(t * 5 + i) * 3 + (i - 4) * lk * 14} />
                  </svg>}
                </React.Fragment>
              );
            })}
            {lv < 0.4 && <>
              <Tag x={bx(4)} y={BASE - H[4] - 212 + Math.sin(t * 5) * 6} size={56} bg={C.coral} color={C.ink} scale={pop(t, cue.you, 0.35) * (1 - lv * 2.5)}>YOU</Tag>
              <Tag x={960} y={862} size={48} scale={pop(t, cue.sameAge, 0.35) * (1 - lv * 2.5)}>SAME AGE GROUP</Tag>
              <T x={960} y={118} size={104} wd={112} scale={pop(t, cue.bars + 0.05, 0.36)} op={1 - lv * 2.5}>IT’S A COMPARISON</T>
            </>}
          </>
        )}
        {/* average = 100 */}
        {t >= cue.level + 0.8 && <Ruler t={t} color={C.ink} labels={labels} grow={lerp(1.08, 1, toTick)} />}
        {toTick < 1 && <T x={960} y={lerp(180, 60, toTick)} size={120} wd={lerp(125, 112, pr(t, cue.avg, 0.5))} scale={pop(t, cue.avg - 0.05, 0.36)} op={1 - toTick * 1.6}>THE AVERAGE</T>}
        <Burst t={t} t0={cue.hundred + 0.12} x={960} y={560} n={24} r={900} colors={[C.yellow, C.sky, C.blue]} size={48} dur={0.9} />
        {/* scores flicker past until the average locks to 100 */}
        {t > cue.avg + 0.1 && t < cue.hundred - 0.1 && (
          <T x={960} y={490 + Math.sin(t * 3) * 6} size={440} wd={104} color={C.sky} scale={0.82 * pop(t, cue.avg + 0.1, 0.3)}>
            {[87, 112, 94, 121, 78, 106, 99, 133, 91, 108][Math.floor((t - cue.avg) * 12) % 10]}
          </T>
        )}
        {t >= cue.hundred - 0.1 && toTick < 1 && (
          <T x={960} y={lerp(490, AX.y + 62, toTick) + Math.sin(t * 3) * 6 * (1 - toTick)} size={440} wd={112 + Math.sin(t * 3.2) * 10 * (1 - toTick)} color={C.coral}
            scale={lerp(1, 0.13, toTick) * (1 + 1.6 * Math.pow(1 - clamp((t - cue.hundred + 0.1) / 0.24), 2))}>100</T>
        )}
        {/* one standard deviation */}
        {t >= cue.ruler + 0.3 && (
          <>
            <T x={960} y={150} size={122} wd={112} scale={pop(t, cue.sd - 0.05, 0.36)}>1 STANDARD DEVIATION</T>
            <Tag x={960} y={290} size={78} bg={C.yellow} color={C.ink} scale={pop(t, cue.ruler + 0.35, 0.36)} rot={Math.sin(t * 2.5) * 1.6}>= 15 POINTS</Tag>
            <svg width={1920} height={1080} style={{position: 'absolute'}}>
              {([[100, 115, cue.sd], [100, 85, cue.hop1 - 0.1], [85, 70, cue.hop2 - 0.1], [115, 130, cue.hop2 + 0.05]] as const).map(([a, b, t0], i) => {
                const k = pr(t, t0, 0.45, ease.out); if (k <= 0) return null;
                const x0 = iqx(a), x1 = iqx(b);
                return <path key={i} d={`M ${x0} ${AX.y - 26} Q ${(x0 + x1) / 2} ${AX.y - 330} ${x1} ${AX.y - 26}`} fill="none" stroke={C.blue} strokeWidth={12} strokeLinecap="round" strokeDasharray={`${k * 480} 900`} />;
              })}
            </svg>
            <T x={iqx(107.5)} y={AX.y - 238} size={70} color={C.blue} scale={pop(t, cue.sd + 0.3)} >+15</T>
            <T x={iqx(92.5)} y={AX.y - 238} size={70} color={C.blue} scale={pop(t, cue.hop1 + 0.15)} >−15</T>
            {ball && <div style={{position: 'absolute', left: iqx(ball.iq) - 34, top: AX.y - 74 - ball.h, width: 68, height: 68, borderRadius: 34, background: C.coral, transform: `scale(${1 + 0.06 * Math.sin(t * 9)}, ${1 - 0.06 * Math.sin(t * 9)})`}} />}
          </>
        )}
      </div>
    </Fill>
  );
};
