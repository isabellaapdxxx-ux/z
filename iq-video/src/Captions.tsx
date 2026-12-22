import React from 'react';
import timeline from './timeline.json';
import {C, FONT, pr, ease} from './lib';

type W = {w: string; s: number; e: number};
type Page = {words: W[]; from: number; to: number};
const MAX = 42;

const pages: Page[] = [];
for (const l of timeline.lines) {
  const words = l.words as W[];
  // split each line into balanced chunks that fit in one row
  const total = words.map((w) => w.w).join(' ').length;
  const n = Math.ceil(total / MAX);
  const target = total / n;
  let cur: W[] = []; const chunks: W[][] = [];
  for (const w of words) {
    cur.push(w);
    const len = cur.map((c) => c.w).join(' ').length;
    // 'listed' keeps the name Marilyn vos Savant on one page
    if (chunks.length < n - 1 && (w.w === 'listed' || len >= target - 2 || (len > target * 0.55 && /[,:]$/.test(w.w)))) { chunks.push(cur); cur = []; }
  }
  if (cur.length) chunks.push(cur);
  chunks.forEach((c, i) => pages.push({words: c, from: c[0].s - 0.06, to: i < chunks.length - 1 ? chunks[i + 1][0].s - 0.06 : l.end + 0.28}));
}
for (let i = 0; i < pages.length - 1; i++) pages[i].to = Math.min(pages[i].to, pages[i + 1].from);
export const captionPages = pages;

export const Captions: React.FC<{t: number}> = ({t}) => {
  const p = pages.find((q) => t >= q.from && t < q.to);
  if (!p) return null;
  const k = pr(t, p.from, 0.16, ease.back);
  return (
    <div style={{position: 'absolute', left: 0, width: 1920, top: 938, display: 'flex', justifyContent: 'center', transform: `translateY(${(1 - k) * 26}px) scale(${0.92 + 0.08 * k})`}}>
      <div style={{background: '#07081C', borderRadius: 24, padding: '18px 38px 20px', fontFamily: FONT, fontWeight: 750, fontStretch: '104%', fontSize: 54, lineHeight: 1.08, whiteSpace: 'nowrap', display: 'flex', gap: 15}}>
        {p.words.map((w, i) => {
          const next = p.words[i + 1]?.s ?? p.to;
          const on = t >= w.s - 0.03 && t < next - 0.03;
          const said = t >= w.s - 0.03;
          return <span key={i} style={{color: on ? C.yellow : said ? C.paper : 'rgba(255,243,220,0.45)', transform: on ? 'translateY(-2px)' : undefined}}>{w.w.replace("'", '’')}</span>;
        })}
      </div>
    </div>
  );
};
