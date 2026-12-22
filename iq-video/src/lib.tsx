import React from 'react';
import cuesJson from './cues.json';

export const C = {
  ink: '#14163A',
  ink2: '#20245A',
  paper: '#FFF3DC',
  yellow: '#FFC42E',
  coral: '#FF5C46',
  blue: '#4059FF',
  sky: '#8FA2FF',
};
export const cue = cuesJson;
export const FONT = "'Archivo Variable', sans-serif";

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export const ease = {
  lin: (x: number) => x,
  out: (x: number) => 1 - Math.pow(1 - x, 3),
  outQ: (x: number) => 1 - Math.pow(1 - x, 5),
  in: (x: number) => x * x * x,
  io: (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  back: (x: number) => 1 + 2.9 * Math.pow(x - 1, 3) + 1.9 * Math.pow(x - 1, 2),
};
/** progress 0..1 from t0 over dur seconds */
export const pr = (t: number, t0: number, dur: number, e: (x: number) => number = ease.out) => e(clamp((t - t0) / dur));
/** springy scale-in */
export const pop = (t: number, t0: number, dur = 0.42) => (t < t0 ? 0 : pr(t, t0, dur, ease.back));
/** decaying shake after an impact */
export const shake = (t: number, t0: number, amp = 14, dur = 0.45) => {
  if (t < t0 || t > t0 + dur) return {x: 0, y: 0};
  const k = Math.pow(1 - (t - t0) / dur, 2) * amp;
  return {x: Math.sin((t - t0) * 95) * k, y: Math.cos((t - t0) * 78) * k};
};

export const Fill: React.FC<{children?: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, overflow: 'hidden', ...style}}>{children}</div>
);

/** Text centred on (x, y) by default. */
export const T: React.FC<{
  x: number; y: number; size: number; children: React.ReactNode; color?: string; w?: number; wd?: number;
  align?: 'left' | 'center' | 'right'; scale?: number; rot?: number; op?: number; ls?: number; style?: React.CSSProperties;
}> = ({x, y, size, children, color = C.ink, w = 900, wd = 100, align = 'center', scale = 1, rot = 0, op = 1, ls = -0.01, style}) => {
  const tx = align === 'center' ? '-50%' : align === 'right' ? '-100%' : '0%';
  const origin = align === 'center' ? '50% 50%' : align === 'right' ? '100% 50%' : '0% 50%';
  if (scale <= 0.001 || op <= 0.001) return null;
  return (
    <div style={{
      position: 'absolute', left: x, top: y, transform: `translate(${tx}, -50%) rotate(${rot}deg) scale(${scale})`, transformOrigin: origin,
      fontFamily: FONT, fontSize: size, lineHeight: 1, fontWeight: w, fontStretch: `${wd}%`, letterSpacing: `${ls}em`, color, opacity: op,
      whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', ...style,
    }}>{children}</div>
  );
};

/** Label on a solid tile. */
export const Tag: React.FC<{x: number; y: number; size?: number; bg?: string; color?: string; children: React.ReactNode; scale?: number; rot?: number; align?: 'left' | 'center' | 'right'; wd?: number}> = ({
  x, y, size = 40, bg = C.ink, color = C.paper, children, scale = 1, rot = 0, align = 'center', wd = 108}) => (
  <T x={x} y={y} size={size} color={color} scale={scale} rot={rot} align={align} wd={wd} w={800} ls={0.01}
    style={{background: bg, padding: `${size * 0.32}px ${size * 0.55}px`, borderRadius: size * 0.28}}>{children}</T>
);

/** Slowly drifting dot grid: keeps every background alive. */
export const Dots: React.FC<{t: number; color: string; op?: number; step?: number; r?: number; vx?: number; vy?: number; id: string}> = ({t, color, op = 1, step = 64, r = 5, vx = 34, vy = 20, id}) => (
  <svg width={1920} height={1080} style={{position: 'absolute', opacity: op}}>
    <defs>
      <pattern id={id} width={step} height={step} patternUnits="userSpaceOnUse" patternTransform={`translate(${(t * vx) % step} ${(t * vy) % step})`}>
        <circle cx={step / 2} cy={step / 2} r={r} fill={color} />
      </pattern>
    </defs>
    <rect width={1920} height={1080} fill={`url(#${id})`} />
  </svg>
);

/** Slowly sliding diagonal stripes. */
export const Stripes: React.FC<{t: number; color: string; op?: number; w?: number; v?: number; id: string}> = ({t, color, op = 1, w = 90, v = 36, id}) => (
  <svg width={1920} height={1080} style={{position: 'absolute', opacity: op}}>
    <defs>
      <pattern id={id} width={w * 2} height={w * 2} patternUnits="userSpaceOnUse" patternTransform={`rotate(35) translate(${(t * v) % (w * 2)} 0)`}>
        <rect width={w} height={w * 2} fill={color} />
      </pattern>
    </defs>
    <rect width={1920} height={1080} fill={`url(#${id})`} />
  </svg>
);

/** Little shapes thrown out from a point. */
export const Burst: React.FC<{t: number; t0: number; x: number; y: number; n?: number; r?: number; colors: string[]; dur?: number; size?: number; seed?: number}> = ({t, t0, x, y, n = 14, r = 260, colors, dur = 0.7, size = 20, seed = 1}) => {
  if (t < t0 || t > t0 + dur) return null;
  const k = clamp((t - t0) / dur);
  return (
    <svg width={1920} height={1080} style={{position: 'absolute', overflow: 'visible'}}>
      {Array.from({length: n}, (_, i) => {
        const h = Math.sin((i + 1) * 127.1 * seed) * 43758.5; const f = h - Math.floor(h);
        const a = (i / n) * Math.PI * 2 + f * 0.5; const d = ease.out(k) * r * (0.6 + 0.6 * f);
        const s = size * (0.6 + f * 0.8) * (1 - k) * Math.min(1, k * 7);
        const px = x + Math.cos(a) * d; const py = y + Math.sin(a) * d + 120 * k * k;
        return i % 2 ? <circle key={i} cx={px} cy={py} r={s / 2} fill={colors[i % colors.length]} />
          : <rect key={i} x={px - s / 2} y={py - s / 2} width={s} height={s} fill={colors[i % colors.length]} transform={`rotate(${k * 300 * (f + 0.4)} ${px} ${py})`} />;
      })}
    </svg>
  );
};

/** Hand-cut X that draws itself in two strokes. */
export const Cross: React.FC<{t: number; t0: number; x: number; y: number; s: number; color?: string; w?: number}> = ({t, t0, x, y, s, color = C.coral, w = 40}) => {
  const a = pr(t, t0, 0.14, ease.out); const b = pr(t, t0 + 0.12, 0.14, ease.out);
  return (
    <svg width={1920} height={1080} style={{position: 'absolute', overflow: 'visible'}}>
      {a > 0 && <line x1={x - s} y1={y - s} x2={x - s + 2 * s * a} y2={y - s + 2 * s * a} stroke={color} strokeWidth={w} strokeLinecap="round" />}
      {b > 0 && <line x1={x + s} y1={y - s} x2={x + s - 2 * s * b} y2={y - s + 2 * s * b} stroke={color} strokeWidth={w} strokeLinecap="round" />}
    </svg>
  );
};

// Shared axis: the ruler of scene 2 is exactly the axis of scene 3, so one morphs into the other.
export const AX = {y: 780, k: 14};
export const iqx = (iq: number) => 960 + (iq - 100) * AX.k;
