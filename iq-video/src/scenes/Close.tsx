import React from 'react';
import {Burst, C, Dots, Fill, T, clamp, cue, ease, lerp, pop, pr, shake} from '../lib';

// The "you" ball sits on a small bell curve, then leaves the chart entirely.
const cx = 1370, base = 800, W = 440, HGT = 400;
const bell = (u: number) => base - HGT * Math.exp(-u * u * 4.2);
const start = {x: cx + 0.42 * W, y: bell(0.42) - 40};
const flight = (k: number) => { // loop, then climb out of frame
  if (k < 0.45) { const a = (k / 0.45) * Math.PI * 2; return {x: start.x + 170 * Math.sin(a) + 60 * (k / 0.45), y: start.y - 150 * (1 - Math.cos(a)) * 0.9 - 40 * (k / 0.45)}; }
  const q = (k - 0.45) / 0.55; return {x: start.x + 60 + 760 * q, y: start.y - 40 - 60 * q - 1000 * q * q};
};

export const Close: React.FC<{t: number}> = ({t}) => {
  const draw = pr(t, cue.rankCurve, 0.8, ease.io);
  const fk = pr(t, cue.launch - 0.1, 1.5, (x) => x);
  const lock = pr(t, cue.lock, 0.5, ease.io);
  const pts = Array.from({length: 90}, (_, i) => flight((i / 89) * fk));
  const p = flight(fk);
  const sh = shake(t, cue.go + 0.05, 10, 0.35);
  const roll = Math.min(1, Math.max(0, (t - cue.rankCurve - 0.5) / (cue.rank - cue.rankCurve - 0.5)));
  const u = lerp(-0.95, 0.42, ease.io(roll));
  const ball = t < cue.launch - 0.1 ? {x: cx + u * W, y: bell(u) - 40 + Math.sin(t * 6) * 3} : p;
  const chart = 1 - lock;
  return (
    <Fill style={{background: C.yellow}}>
      <Dots t={t} color="#FFD567" id="kd" r={9} vx={44} vy={-34} />
      {/* radiating lines behind the final line */}
      <svg width={1920} height={1080} style={{position: 'absolute', opacity: 0.55 * lock}}>
        {Array.from({length: 18}, (_, i) => { const a = (i / 18) * Math.PI * 2 + t * 0.12; const b = a + 0.17; return <path key={i} d={`M 960 470 L ${960 + Math.cos(a) * 1500} ${470 + Math.sin(a) * 1500} L ${960 + Math.cos(b) * 1500} ${470 + Math.sin(b) * 1500} Z`} fill="#FFD567" />; })}
      </svg>
      <div style={{position: 'absolute', inset: 0, transform: `translate(${sh.x}px, ${sh.y}px)`}}>
        {draw > 0 && <svg width={1920} height={1080} style={{position: 'absolute', overflow: 'visible', opacity: chart, transform: `translateY(${lock * 260}px)`}}>
          <path d={Array.from({length: 80}, (_, i) => { const q = -1 + (i / 79) * 2; return `${i ? 'L' : 'M'} ${cx + q * W} ${bell(q)}`; }).join(' ') + ` L ${cx + W} ${base} L ${cx - W} ${base} Z`} fill="#FFFFFF" fillOpacity={0.35 * draw} />
          <path d={Array.from({length: 80}, (_, i) => { const q = -1 + (i / 79) * 2; return `${i ? 'L' : 'M'} ${cx + q * W} ${bell(q)}`; }).join(' ')} fill="none" stroke={C.ink} strokeWidth={16} strokeLinecap="round" pathLength={1} strokeDasharray={`${draw} 2`} />
          <line x1={cx - W * 1.08 * draw} x2={cx + W * 1.08 * draw} y1={base + 8} y2={base + 8} stroke={C.ink} strokeWidth={14} strokeLinecap="round" />
          {t > cue.rank && <line x1={start.x} x2={start.x} y1={start.y + 60} y2={lerp(start.y + 60, base, pr(t, cue.rank, 0.25))} stroke={C.coral} strokeWidth={12} strokeDasharray="20 16" strokeDashoffset={-t * 40} />}
        </svg>}
        {/* first half */}
        <div style={{position: 'absolute', inset: 0, opacity: clamp(1 - lock * 1.6), transform: `translateX(${-lock * 500}px)`}}>
          <T x={150} y={250} size={150} align="left" wd={110} scale={pop(t, cue.rankCurve + 0.35, 0.4)}>WHERE</T>
          <T x={150} y={400} size={150} align="left" wd={110} scale={pop(t, cue.rankCurve + 0.5, 0.4)}>YOU</T>
          <T x={150} y={580 + Math.sin(t * 2.4) * 6} size={205} align="left" wd={116} color={C.blue} scale={pop(t, cue.rank - 0.08, 0.4)}>RANK</T>
        </div>
        {/* trail + ball */}
        {fk > 0 && <svg width={1920} height={1080} style={{position: 'absolute', overflow: 'visible', opacity: 1 - lock * 0.0}}>
          <path d={pts.map((q, i) => `${i ? 'L' : 'M'} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' ')} fill="none" stroke={C.coral} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" opacity={1 - pr(t, cue.lock + 0.5, 0.6)} />
        </svg>}
        {t > cue.rankCurve + 0.4 && <div style={{position: 'absolute', left: ball.x - 38, top: ball.y - 38, width: 76, height: 76, borderRadius: 38, background: C.coral, transform: `scale(${pop(t, cue.rankCurve + 0.4, 0.35)})`}} />}
        <Burst t={t} t0={cue.launch - 0.08} x={start.x} y={start.y + 20} r={300} colors={[C.coral, C.ink, C.blue]} size={34} />
        {/* lock-up */}
        {lock > 0 && (
          <>
            <Burst t={t} t0={cue.lock + 0.62} x={960} y={520} n={30} r={1150} colors={[C.coral, C.blue, C.paper, C.ink]} size={52} dur={1.1} />
            <T x={960} y={205} size={92} wd={106} scale={pop(t, cue.lock + 0.1, 0.4)}>IQ SHOWS WHERE YOU RANK.</T>
            <T x={960} y={410} size={186} wd={116 + Math.sin(t * 2.6) * 5} color={C.blue} scale={pop(t, cue.lock + 0.42, 0.4)}>NOT HOW FAR</T>
            <T x={960} y={625} size={186} wd={116 - Math.sin(t * 2.6) * 5} color={C.ink} scale={pop(t, cue.lock + 0.62, 0.4)}>YOU’LL GO.</T>
            {[0, 1, 2].map((i) => { const k = ((t - cue.lock) * 0.55 + i / 3) % 1; const on = t > cue.lock + 0.9; return on && (
              <div key={i} style={{position: 'absolute', left: lerp(-120, 2040, k), top: 850 - 190 * Math.abs(Math.sin(k * Math.PI * 5)) * 0.35, width: 60, height: 60, borderRadius: 30, background: [C.coral, C.blue, C.ink][i]}} />
            ); })}
          </>
        )}
      </div>
    </Fill>
  );
};
