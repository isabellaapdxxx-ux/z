import React from 'react';
import {Burst, C, Dots, Fill, FONT, Stripes, T, Tag, clamp, cue, ease, lerp, pop, pr, shake} from '../lib';

const Sticker: React.FC<{t: number; t0: number; x: number; y: number; r?: number; s?: number; txt?: string}> = ({t, t0, x, y, r = 12, s = 1, txt = 'CLAIM'}) => {
  if (t < t0) return null;
  const k = 1 + 1.4 * Math.pow(1 - clamp((t - t0) / 0.18), 2);
  return (
    <div style={{position: 'absolute', left: x - 95 * s, top: y - 95 * s, width: 190 * s, height: 190 * s, transform: `rotate(${r + Math.sin(t * 2.4 + x) * 4}deg) scale(${k})`}}>
      <svg viewBox="-100 -100 200 200" width="100%" height="100%" style={{position: 'absolute', overflow: 'visible'}}>
        <path fill={C.coral} d={Array.from({length: 32}, (_, i) => { const a = (i / 32) * Math.PI * 2; const q = i % 2 ? 86 : 100; return `${i ? 'L' : 'M'} ${Math.cos(a) * q} ${Math.sin(a) * q}`; }).join(' ') + ' Z'} />
      </svg>
      <T x={95 * s} y={95 * s} size={44 * s} wd={104}>{txt}</T>
    </div>
  );
};

const SC = {x0: 170, k: 7.9, y: 560}; // measuring bar: 100 to 300
const sx = (iq: number) => SC.x0 + (iq - 100) * SC.k;

export const Record: React.FC<{t: number}> = ({t}) => {
  // A: the listing -> slides left when the formula arrives
  const side = pr(t, cue.formula - 0.12, 0.5, ease.io);
  const flyA = pr(t, cue.others - 0.12, 0.35, ease.in);
  const cardIn = pr(t, cue.t3 - 0.12, 0.6, ease.out);
  const sh228 = shake(t, cue.n228 + 0.08, 16, 0.4);
  const num = t < cue.n228 ? Math.floor(100 + 128 * pr(t, cue.count, cue.n228 - cue.count, (x) => Math.pow(x, 1.4))) : 228;
  const wipe = pr(t, cue.scale - 0.18, 0.42, ease.io); // paper panel rises
  const push = pr(t, cue.page - 0.18, 0.42, ease.io);
  const go = pr(t, cue.barGo, cue.wall - cue.barGo + 0.05, ease.in);
  const shW = shake(t, cue.wall + 0.05, 18, 0.45), shS = shake(t, cue.stamp + 0.1, 26, 0.55);
  const stampK = clamp((t - cue.stamp + 0.02) / 0.13);
  const formulaRow = (t0: number) => pop(t, t0, 0.34);
  return (
    <Fill style={{background: C.blue}}>
      <Stripes t={t} color="#4B64FF" id="rs" w={80} v={44} />
      {t < cue.scale + 0.3 && (
        <div style={{position: 'absolute', inset: 0, transform: `translate(${sh228.x}px, ${sh228.y}px)`}}>
          {/* A: Guinness listing */}
          <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transformOrigin: '960px 470px',
            transform: `translate(${lerp(0, -510, side) - flyA * 1500}px, ${(1 - cardIn) * 900 + Math.sin(t * 1.9) * 8}px) rotate(${lerp(-3, -5, side) + Math.sin(t * 1.3) * 0.8 - flyA * 14}deg) scale(${lerp(1, 0.74, side)})`}}>
            <div style={{position: 'absolute', left: 460, top: 120, width: 1000, height: 700, background: C.ink, borderRadius: 40, transform: 'translate(22px, 24px)', opacity: 0.9}} />
            <div style={{position: 'absolute', left: 460, top: 120, width: 1000, height: 700, background: C.paper, borderRadius: 40, overflow: 'hidden'}}>
              <div style={{position: 'absolute', left: 0, top: 0, width: 1000, height: 128, background: C.ink}} />
              <T x={500} y={64} size={54} w={800} wd={106} color={C.paper}>LISTED BY GUINNESS, 1985–89</T>
              <T x={500} y={205} size={84} wd={106} color={C.blue} scale={pop(t, cue.card - 0.05, 0.34)} op={1 - pr(t, cue.name - 0.12, 0.1)}>HIGHEST IQ</T>
              <T x={500} y={205} size={72} wd={98} scale={pop(t, cue.name - 0.05, 0.36)}>MARILYN VOS SAVANT</T>
              <div style={{position: 'absolute', left: 130, top: 290, height: 350, width: 740 * pr(t, cue.n228 + 0.02, 0.25, ease.out), background: C.yellow, borderRadius: 26}} />
              <T x={500} y={468} size={310} wd={108} scale={pop(t, cue.count - 0.1, 0.3) * (1 + 0.2 * Math.pow(1 - clamp((t - cue.n228) / 0.3), 2) * (t > cue.n228 ? 1 : 0))}>{num}</T>
            </div>
            <Sticker t={t} t0={cue.claim1} x={1440} y={778} s={1.25} />
          </div>
          {t < cue.formula && <Burst t={t} t0={cue.n228 + 0.05} x={960} y={560} n={20} r={760} colors={[C.yellow, C.coral, C.paper]} size={40} />}
          {/* B: ratio formula */}
          {side > 0 && (
            <div style={{position: 'absolute', inset: 0, transform: `translate(${(1 - side) * 1200 + flyA * 1500}px, ${Math.sin(t * 2.1) * 6}px)`}}>
              <Tag x={1390} y={170} size={54} bg={C.yellow} color={C.ink} scale={formulaRow(cue.childhood - 0.05)} rot={-2}>CHILDHOOD TEST SCORE</Tag>
              <T x={1330} y={330} size={42} w={800} color={C.paper} scale={formulaRow(cue.formula + 0.3)}>MENTAL AGE</T>
              <T x={1330} y={402} size={84} color={C.paper} wd={96} scale={formulaRow(cue.formula + 0.35)}>22 yr 10 mo</T>
              <div style={{position: 'absolute', left: 1330 - 250 * pr(t, cue.f2 - 0.05, 0.3), top: 462, width: 500 * pr(t, cue.f2 - 0.05, 0.3), height: 12, borderRadius: 6, background: C.paper}} />
              <T x={1330} y={536} size={84} color={C.paper} wd={96} scale={formulaRow(cue.f2 + 0.05)}>10 yr</T>
              <T x={1330} y={608} size={42} w={800} color={C.paper} scale={formulaRow(cue.f2 + 0.1)}>ACTUAL AGE</T>
              <T x={1720} y={468} size={84} color={C.paper} wd={96} scale={formulaRow(cue.f3 - 0.1)}>× 100</T>
              <T x={1400} y={738} size={150} color={C.yellow} wd={112} scale={formulaRow(cue.f4 - 0.1)}>= 228</T>
              <T x={1400} y={856} size={46} w={800} color={C.paper} scale={formulaRow(cue.f3)}>AN OUTDATED WAY TO SCORE IQ</T>
            </div>
          )}
          {/* C: even bigger claims */}
          {t > cue.others - 0.05 && ([
            {x: 520, t0: cue.others + 0.08, n: '276', name: 'YOUNGHOON KIM', a: 'Not from a', b: 'standard IQ test', c: cue.claim2, rot: -3, bg: C.yellow},
            {x: 1400, t0: cue.sidis - 0.55, n: '250–300', name: 'WILLIAM JAMES SIDIS', a: 'Secondhand estimate,', b: 'no test on record', c: cue.claim3, rot: 3, bg: C.sky},
          ]).map((c) => {
            const k = pr(t, c.t0, 0.42, ease.back); if (t < c.t0) return null;
            return (
              <div key={c.n} style={{position: 'absolute', left: c.x - 390, top: 150, width: 780, height: 660, transform: `translateY(${(1 - k) * 950 + Math.sin(t * 2.3 + c.x) * 9}px) rotate(${c.rot + Math.sin(t * 1.5 + c.x) * 0.8}deg)`}}>
                <div style={{position: 'absolute', inset: 0, background: C.ink, borderRadius: 40, transform: 'translate(18px, 20px)', opacity: 0.9}} />
                <div style={{position: 'absolute', inset: 0, background: C.paper, borderRadius: 40, overflow: 'hidden'}}>
                  <T x={390} y={78} size={56} wd={98}>{c.name}</T>
                  <div style={{position: 'absolute', left: 50, top: 150, width: 680, height: 270, borderRadius: 26, background: c.bg}} />
                  <T x={390} y={288} size={c.n.length > 4 ? 146 : 250} wd={c.n.length > 4 ? 94 : 112}>{c.n}</T>
                  <T x={390} y={492} size={56} w={750}>{c.a}</T>
                  <T x={390} y={564} size={56} w={750}>{c.b}</T>
                </div>
                <Sticker t={t} t0={c.c} x={738} y={640} s={0.98} />
              </div>
            );
          })}
        </div>
      )}
      {/* D: the test ceiling */}
      {wipe > 0 && push < 1 && (
        <Fill style={{background: C.paper, clipPath: `polygon(0 ${lerp(118, -18, wipe)}%, 100% ${lerp(100, -18, wipe)}%, 100% 100%, 0 100%)`}}>
          <Dots t={t} color="#F7DFB4" id="sd" r={7} vx={30} vy={-22} />
          <div style={{position: 'absolute', inset: 0, transform: `translate(${shW.x}px, ${shW.y}px)`}}>
            <T x={170} y={150} size={104} wd={108} align="left" scale={pop(t, cue.scale + 0.05, 0.36)}>MOST MODERN TESTS</T>
            <T x={170} y={262} size={104} wd={108} align="left" color={C.blue} scale={pop(t, cue.barGo + 0.35, 0.36)}>TOP OUT NEAR 160</T>
            <div style={{position: 'absolute', left: SC.x0, top: SC.y - 70, width: 200 * SC.k, height: 140, borderRadius: 24, background: '#F3D9A8', overflow: 'hidden'}}>
              <div style={{position: 'absolute', left: 60 * SC.k, top: 0, width: 140 * SC.k * pr(t, cue.beyond - 0.05, 0.6, ease.io), height: 140, overflow: 'hidden', background: '#FF9C8A'}}>
                <Stripes t={t} color={C.coral} id="hz" w={36} v={60} />
              </div>
              <div style={{position: 'absolute', left: 0, top: 0, height: 140, width: 60 * SC.k * go + 6, background: C.blue}} />
            </div>
            <div style={{position: 'absolute', left: sx(160) - 9, top: SC.y - 118, width: 18, height: 236, borderRadius: 9, background: C.ink, transform: `scaleY(${pop(t, cue.barGo - 0.15, 0.3)})`}} />
            <T x={sx(100)} y={SC.y + 118} size={56} align="left" scale={pop(t, cue.scale + 0.25)}>100</T>
            <T x={sx(160)} y={SC.y + 172} size={88} color={C.ink} scale={pop(t, cue.wall - 0.03, 0.34)}>160</T>
            {([[228, '228'], [276, '276'], [300, '300']] as const).map(([q, s], i) => {
              const k = pop(t, cue.beyond + 0.1 + i * 0.14, 0.34); const a = Math.sin(t * 6 + i * 2) * 5;
              return k > 0 && (
                <div key={q} style={{position: 'absolute', left: sx(q) - 2, top: SC.y - 78, transform: `scale(${k}) rotate(${a}deg)`, transformOrigin: '0 0'}}>
                  <div style={{position: 'absolute', left: -5, top: -70, width: 10, height: 74, background: C.ink, borderRadius: 5}} />
                  <Tag x={0} y={-100} size={56}>{s}</Tag>
                </div>
              );
            })}
            <Tag x={sx(232)} y={SC.y + 172} size={88} bg={C.coral} color={C.ink} scale={pop(t, cue.unrel - 0.08, 0.36)} rot={-2 + Math.sin(t * 3) * 1}>NOT RELIABLE</Tag>
            <Burst t={t} t0={cue.wall + 0.05} x={sx(160)} y={SC.y} r={300} colors={[C.blue, C.ink, C.yellow]} size={34} />
          </div>
        </Fill>
      )}
      {/* E: category retired */}
      {push > 0 && (
        <Fill style={{background: C.coral, transform: `translateX(${(1 - push) * 1920}px)`}}>
          <Stripes t={t} color="#FF6F5B" id="es" w={90} v={-44} />
          <div style={{position: 'absolute', inset: 0, transform: `translate(${shS.x}px, ${shS.y}px)`}}>
            <Burst t={t} t0={cue.stamp + 0.1} x={960} y={560} n={26} r={1000} colors={[C.yellow, C.paper, C.ink]} size={44} dur={0.9} />
            <T x={960} y={150} size={230} wd={122} color={C.ink} scale={pop(t, cue.y1990 - 0.05, 0.4)}>1990</T>
            <div style={{position: 'absolute', left: 340, top: 290, width: 1240, height: 560, transform: `rotate(${-2 + Math.sin(t * 1.6) * 0.8}deg) translateY(${(1 - pr(t, cue.page + 0.05, 0.45, ease.back)) * 700}px)`}}>
              <div style={{position: 'absolute', inset: 0, background: C.ink, borderRadius: 40, transform: 'translate(20px, 22px)', opacity: 0.9}} />
              <div style={{position: 'absolute', inset: 0, background: C.paper, borderRadius: 40, overflow: 'hidden'}}>
                <T x={620} y={66} size={50} w={800} wd={104} color={C.blue}>GUINNESS RECORD CATEGORY</T>
                <T x={620} y={180} size={154} wd={106} op={lerp(1, 0.55, stampK)}>HIGHEST IQ</T>
                <T x={620} y={508} size={47} w={750} color={C.ink} scale={pop(t, cue.stamp + 0.45, 0.34)}>IQ tests: too unreliable to name one record holder</T>
              </div>
              {t > cue.stamp - 0.02 && (
                <div style={{position: 'absolute', left: 620, top: 346, transform: `translate(-50%, -50%) rotate(-4deg) scale(${lerp(3.2, 1, ease.in(stampK))})`, opacity: clamp(stampK * 2), border: `14px solid ${C.coral}`, background: 'rgba(255,243,220,.92)', borderRadius: 26, padding: '0px 40px 8px', fontFamily: FONT, fontWeight: 900, fontStretch: '116%', fontSize: 130, lineHeight: 1.05, color: C.coral, letterSpacing: '0.01em'}}>RETIRED</div>
              )}
            </div>
          </div>
        </Fill>
      )}
    </Fill>
  );
};
