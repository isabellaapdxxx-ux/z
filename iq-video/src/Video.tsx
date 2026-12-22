import React from 'react';
import '@fontsource-variable/archivo/wdth.css';
import {continueRender, delayRender, useCurrentFrame, useVideoConfig} from 'remotion';
import {Captions} from './Captions';
import {AX, C, Fill, clamp, cue, ease, lerp, pr} from './lib';
import {Hook, DOT} from './scenes/Hook';
import {What} from './scenes/What';
import {Curve} from './scenes/Curve';
import {Record as RecordScene} from './scenes/Record';
import {Close} from './scenes/Close';

const wait = delayRender('font');
Promise.all([400, 750, 800, 850, 900].map((w) => document.fonts.load(`${w} 100px 'Archivo Variable'`, 'IQ 0123456789×–')))
  .then(() => continueRender(wait));

export const Video: React.FC = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const {t1, t2, t3, t4} = cue;
  // 1 -> 2: dive through the dot of the question mark
  const z = pr(t, t1 - 0.32, 0.6, (x) => x);
  const zs = Math.pow(60, ease.in(z) * 0.75 + z * 0.25);
  // 2 -> 3: the ruler thickens until it is the next scene's background
  const m = pr(t, t2 - 0.28, 0.56, ease.io);
  // 3 -> 4: whip pan along the axis
  const p = pr(t, t3 - 0.3, 0.6, ease.io);
  // 4 -> 5: diagonal colour bands
  const b = (i: number) => pr(t, t4 - 0.36 + i * 0.07, 0.5, ease.io);
  const band = (k: number) => `polygon(${lerp(-60, 100, k) - 100}% 0, ${lerp(-60, 160, k)}% 0, ${lerp(-100, 120, k)}% 100%, ${lerp(-60, 100, k) - 160}% 100%)`;
  return (
    <Fill style={{background: C.ink}}>
      {z < 1 && t < t1 + 0.4 && (
        <Fill style={{transformOrigin: `${DOT.x}px ${DOT.y}px`, transform: `scale(${z > 0 ? zs : 1})`}}><Hook t={t} /></Fill>
      )}
      {z > 0 && t < t2 + 0.4 && (
        <Fill style={{clipPath: z < 1 ? `circle(${26 * zs}px at ${lerp(DOT.x, 960, z)}px ${lerp(DOT.y, 540, z)}px)` : undefined}}>
          <Fill style={{transform: `scale(${lerp(0.5, 1, ease.out(z))})`}}><What t={t} /></Fill>
        </Fill>
      )}
      {m > 0 && t < t3 + 0.4 && (
        <Fill style={{clipPath: m < 1 ? `inset(${lerp(AX.y - 6, 0, m)}px 0 ${lerp(1080 - AX.y - 6, 0, m)}px 0)` : undefined}}>
          <Fill style={{transform: `translateX(${-p * 1920}px) skewX(${Math.sin(p * Math.PI) * 10}deg)`}}><Curve t={t} /></Fill>
        </Fill>
      )}
      {p > 0 && t < t4 + 0.4 && (
        <Fill style={{transform: `translateX(${(1 - p) * 1920}px) skewX(${Math.sin(p * Math.PI) * 10}deg)`}}><RecordScene t={t} /></Fill>
      )}
      {p > 0 && p < 1 && (
        <svg width={1920} height={1080} style={{position: 'absolute'}}>
          {Array.from({length: 26}, (_, i) => { const h = Math.abs(Math.sin(i * 91.7)) ; return <rect key={i} x={lerp(2300, -1500, clamp(p * 1.1 + h * 0.2 - 0.1))} y={(i / 26) * 1080} width={500 + h * 900} height={5 + h * 12} rx={6} fill={[C.paper, C.yellow, C.sky][i % 3]} opacity={Math.sin(p * Math.PI) * 0.8} />; })}
        </svg>
      )}
      {b(0) > 0 && b(2) < 1 && [C.ink, C.blue].map((c, i) => <Fill key={c} style={{background: c, clipPath: band(b(i))}} />)}
      {b(2) > 0 && <Fill style={{clipPath: b(2) < 1 ? band(b(2)) : undefined}}><Close t={t} /></Fill>}
      <Captions t={t} />
    </Fill>
  );
};
