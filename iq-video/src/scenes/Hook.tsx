import React from 'react';
import {Burst, C, Dots, Fill, FONT, T, clamp, cue, ease, lerp, pop, pr, shake} from '../lib';

export const TILE = {w: 330, h: 450, y: 590, gap: 44};
// centre of the dot in the middle "?" (the camera dives into it)
export const DOT = {x: 960, y: 679};
const LANDS = [cue.reel1, cue.reel2, cue.reel3];

const Reel: React.FC<{t: number; i: number}> = ({t, i}) => {
  const land = LANDS[i];
  const x = 960 + (i - 1) * (TILE.w + TILE.gap);
  const enter = pr(t, -0.25 + i * 0.07, 0.4, ease.out);
  const landed = t >= land;
  const pos = t * (16.3 + i * 2.3) + i * 3; // digits per second
  const s = landed ? 1 + 0.16 * Math.pow(1 - clamp((t - land) / 0.35), 3) : 1;
  const bob = Math.sin(t * 2.6 + i * 1.3) * 7 * (1 - pr(t, land, 0.3));
  return (
    <div style={{
      position: 'absolute', left: x - TILE.w / 2, top: TILE.y - TILE.h / 2 + bob + (1 - enter) * 500, width: TILE.w, height: TILE.h,
      background: landed ? C.yellow : C.paper, borderRadius: 48, overflow: 'hidden', transform: `scale(${s})`,
    }}>
      {!landed && [0, 1, 2].map((n) => {
        const f = pos % 1; const d = (((Math.floor(pos) - n) % 10) + 10) % 10;
        const y = TILE.h / 2 + (f + n - 1) * 430;
        return [0, 1, 2].map((g) => (
          <div key={`${n}${g}`} style={{position: 'absolute', left: 0, width: '100%', top: y - 200 - g * 34, height: 400, lineHeight: '400px', textAlign: 'center',
            fontFamily: FONT, fontWeight: 900, fontStretch: '105%', fontSize: 380, color: C.ink, opacity: [0.75, 0.3, 0.14][g]}}>{d}</div>
        ));
      })}
      {landed && <div style={{position: 'absolute', left: 0, width: '100%', top: TILE.h / 2 - 200 + (1 - pr(t, land, 0.22, ease.back)) * -160, height: 400, lineHeight: '400px', textAlign: 'center',
        fontFamily: FONT, fontWeight: 900, fontStretch: '105%', fontSize: 380, color: C.ink}}>?</div>}
      <div style={{position: 'absolute', inset: 0, boxShadow: landed ? 'none' : 'inset 0 60px 50px -30px rgba(20,22,58,.35), inset 0 -60px 50px -30px rgba(20,22,58,.35)', borderRadius: 48}} />
    </div>
  );
};

export const Hook: React.FC<{t: number}> = ({t}) => {
  const words = ['HIGHEST', 'IQ', 'EVER', 'RECORDED?'];
  const out = pr(t, LANDS[0] - 0.12, 0.2, ease.in);
  const sh = LANDS.map((l) => shake(t, l, 12, 0.3)).reduce((a, b) => ({x: a.x + b.x, y: a.y + b.y}));
  return (
    <Fill style={{background: C.ink}}>
      <Dots t={t} color={C.ink2} id="hd" r={7} vx={60} vy={40} />
      <svg width={1920} height={1080} style={{position: 'absolute'}}>
        {[0, 1, 2, 3].map((i) => {
          const k = ((t * 0.42 + i / 4) % 1);
          return <circle key={i} cx={960} cy={TILE.y} r={lerp(260, 1150, k)} fill="none" stroke={C.blue} strokeWidth={lerp(36, 4, k)} opacity={(1 - k) * 0.55} />;
        })}
      </svg>
      <div style={{position: 'absolute', inset: 0, transform: `translate(${sh.x}px, ${sh.y}px)`}}>
        {[0, 1, 2].map((i) => <Reel key={i} t={t} i={i} />)}
        {LANDS.map((l, i) => <Burst key={i} t={t} t0={l} x={960 + (i - 1) * (TILE.w + TILE.gap)} y={TILE.y} r={330} colors={[C.yellow, C.coral, C.sky]} seed={i + 1} size={30} />)}
      </div>
      {out < 1 && (
        <div style={{position: 'absolute', left: 0, width: 1920, top: 150, display: 'flex', justifyContent: 'center', gap: 28, transform: `translateY(${-out * 330}px)`}}>
          {words.map((w, i) => {
            const k = pr(t, -0.12 + i * 0.09, 0.36, ease.back);
            return <span key={i} style={{fontFamily: FONT, fontWeight: 900, fontStretch: '108%', fontSize: 97, lineHeight: 1, letterSpacing: '-0.02em', color: w === 'IQ' ? C.yellow : C.paper, transform: `translateY(${(1 - k) * -260}px) rotate(${(1 - k) * -8}deg)`, display: 'inline-block'}}>{w}</span>;
          })}
        </div>
      )}
      <T x={960 + 40} y={214} size={150} wd={116} color={C.paper} align="right" scale={pop(t, LANDS[0], 0.3)} rot={-2}>NOBODY</T>
      <T x={960 + 88} y={214} size={150} wd={116} color={C.yellow} align="left" scale={pop(t, LANDS[2], 0.3)} rot={2}>KNOWS</T>
    </Fill>
  );
};
