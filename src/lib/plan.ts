/** 排行程：照位置分天、避開公休日、照建議時段和營業時間排順序。時間都是分鐘（0＝半夜 12 點）。 */
import { isOff } from './spotinfo';
export interface Spot { k: string; n: string; i: string; a: number; o: number; m: number; r: string; u: string; h?: string[]; t?: number; b?: [string, number, number, string]; e?: number }
export interface Stop { s: Spot; at: number; end: number; move: number; other: number; km: number; lunch?: number; warn: string[]; note?: string }
export interface Opt { start: number; end: number; date?: Date; wd?: number; car?: boolean }
const R = Math.PI / 180;
export const km = (p: Spot, q: Spot) => { const a = Math.sin(((q.a - p.a) * R) / 2) ** 2 + Math.cos(p.a * R) * Math.cos(q.a * R) * Math.sin(((q.o - p.o) * R) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(a)); };
/** 移動時間用直線距離粗估：1.2 公里內走路，再遠就算搭車（含等車、走到車站） */
export const walk = (d: number, car = false) => d <= (car ? 0.7 : 1.2);
let CAR = false; // 現在用哪一版算：false 大眾運輸，true 包車
export function travel(d: number, car = CAR) {
  if (car && !walk(d, true) && d < 350) { // 包車：市區塞車、上下車抓 10 分鐘，遠的走高速公路
    const v = d < 15 ? 20 : d < 60 ? 42 : 65; return Math.round((10 + (d * 1.3) / v * 60) / 5) * 5;
  }
  if (d <= 1.2) return Math.max(5, Math.round((d * 1.35) / 4.5 * 12) * 5);
  const v = d < 15 ? 22 : d < 60 ? 45 : d < 350 ? 95 : 260, base = d < 15 ? 14 : d < 60 ? 22 : d < 350 ? 45 : 150;
  return Math.round((base + (d * 1.25) / v * 60) / 5) * 5;
}
export const how = (d: number, car = CAR) => (walk(d, car) ? '走路' : d >= 350 ? '飛機或新幹線' : car ? '包車' : '大眾運輸');
/** 日落（日本時間，分鐘），誤差幾分鐘內 */
export function sunset(date: Date, lat: number, lng: number) {
  const n = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 0)) / 864e5), g = ((2 * Math.PI) / 365) * (n - 1 + 0.75);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const de = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * R) / (Math.cos(lat * R) * Math.cos(de)) - Math.tan(lat * R) * Math.tan(de)) / R;
  return Math.round(720 - 4 * (lng - ha) - eq + 540);
}
/** 當天營業時間；null＝公休；known＝有沒有查到確切時間 */
export function open(s: Spot, wd?: number): { o: number; c: number; known: boolean } | null {
  if (s.i === 'plane') return { o: 0, c: 1440, known: true };
  const h = s.h ? (s.h.length === 1 ? s.h[0] : wd === undefined ? s.h.find((x) => !isOff(x))! : s.h[wd]) : '';
  if (h && isOff(h)) return null;
  const m = h.match(/(\d{1,2}):(\d\d)\D+(\d{1,2}):(\d\d)/);
  if (m) return { o: +m[1] * 60 + +m[2], c: +m[3] * 60 + +m[4], known: true };
  if (/24 小時/.test(h)) return { o: 0, c: 1440, known: true };
  if (/日出/.test(h)) return { o: 420, c: 960, known: true };
  if (s.b && (s.b[0] === 'night' || s.b[0] === 'sunset' || s.b[0] === 'dinner')) return { o: 600, c: 1380, known: false };
  return { o: 600, c: /torii|temple|pagoda|castle|museum|buddha/.test(s.i) ? 990 : 1140, known: false };
}
export const wdOf = (o: Opt, day: number) => (o.date ? (new Date(o.date.getFullYear(), o.date.getMonth(), o.date.getDate() + day).getDay() + 6) % 7 : o.wd === undefined ? undefined : (o.wd + day) % 7);
const dateOf = (o: Opt, day: number) => { const d = o.date ?? new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + day); };
/** 建議抵達的時段 */
export function best(s: Spot, o: Opt, day: number): [number, number] | null {
  if (!s.b) return null; const [k, a, z] = s.b;
  if (k === 'open') return [0, (open(s, wdOf(o, day))?.o ?? 540) + 45];
  if (k === 'sunset' || k === 'night') { const ss = sunset(dateOf(o, day), s.a, s.o); return k === 'sunset' ? [ss - 65, ss - 20] : [ss + 15, ss + 180]; }
  return [a, z];
}
const lateK = (s: Spot) => !!s.b && ['sunset', 'night', 'dinner'].includes(s.b[0]);
/** 照順序跑一天，算每站時間 */
export function run(list: Spot[], day: number, o: Opt): { stops: Stop[]; cost: number; end: number } {
  CAR = !!o.car;
  const wd = wdOf(o, day), stops: Stop[] = []; let t = o.start, cost = 0, ate = false;
  list.forEach((s, i) => {
    const w = open(s, wd), d = i ? km(list[i - 1], s) : 0, mv = i ? travel(d) : 0, warn: string[] = []; let lunch: number | undefined;
    t += mv; cost += mv * 1.5 + Math.max(0, mv - 45) * 3;
    if (!ate && t >= 690 && t < 870 && i) { lunch = t; t += 60; ate = true; }
    const b = best(s, o, day); let at = t;
    if (w) { if (at < w.o) at = w.o; }
    // 夕陽、夜景一定等到時段才去；其他的要等太久就直接去
    let skip = false;
    if (b && at < b[0]) { const go = Math.min(b[0], (w?.c ?? 1440) - 30); if (lateK(s) || go - at <= 60) at = Math.max(at, go); else { skip = true; cost += 35; } }
    const wait = at - t; cost += lateK(s) ? Math.min(110, wait * 0.4) : wait * 0.55;
    if (b && at > b[1]) { const must = /日落前/.test(s.b![3]) ? 3 : 1; cost += Math.min(150 * must, (at - b[1]) * 0.6 * must); }
    const last = w ? w.c - Math.min(s.m, 45) : 0;
    if (!w) { warn.push('這天公休'); cost += 2500; }
    else if (at > last) { warn.push(w.known ? '到的時候快關門或已經關了' : '可能太晚'); cost += w.known ? 700 + (at - last) : 90; }
    if (s.e) warn.push('季節活動，先確認日期');
    let end = at + s.m; if (w && w.known && end > w.c && at <= last) end = w.c;
    if (!ate && at < 750 && end > 780) ate = true;
    const lim = lateK(s) ? 1320 : o.end; if (end > lim) cost += (end - lim) * 3;
    stops.push({ s, at, end, move: mv, other: i ? travel(d, !CAR) : 0, km: d, lunch, warn, note: b && s.b![0] === 'sunset' && at > b[1] + 35 ? '到的時候天黑了，看夜景' : skip ? '下午去更熱鬧' : wait >= 40 && i ? `前面有 ${dur(Math.round(wait / 10) * 10)}空檔，可以多逛或休息` : undefined }); t = end;
  });
  return { stops, cost, end: t };
}
/** 一天裡的最佳順序：少的全部試，多的用交換改進 */
export function order(all: Spot[], day: number, o: Opt): { l: Spot[]; c: number } {
  const air = all.filter((s) => s.i === 'plane'), list = all.filter((s) => s.i !== 'plane');
  if (air.length) { const l = [...(list.length ? order(list, day, o).l : []), ...air]; return { l, c: run(l, day, o).cost }; }
  const c = (l: Spot[]) => run(l, day, o).cost;
  if (list.length < 2) return { l: list, c: c(list) };
  if (list.length <= 6) {
    let bl = list, bc = 1e18;
    const go = (a: Spot[], r: Spot[]) => { if (!r.length) { const x = c(a); if (x < bc) { bc = x; bl = a; } return; } r.forEach((s, i) => go([...a, s], [...r.slice(0, i), ...r.slice(i + 1)])); };
    go([], list); return { l: bl, c: bc };
  }
  const key = (s: Spot) => { const b = best(s, o, day); return b ? (b[0] + b[1]) / 2 : 780; };
  let l = [...list].sort((a, b) => key(a) - key(b)), bc = c(l);
  for (let again = true, n = 0; again && n < 40; n++) {
    again = false;
    for (let i = 0; i < l.length; i++) for (let j = 0; j < l.length; j++) {
      if (i === j) continue; const x = [...l], [s] = x.splice(i, 1); x.splice(j, 0, s); let v = c(x); if (v < bc - 0.1) { l = x; bc = v; again = true; continue; }
      if (j > i) { const y = [...l.slice(0, i), ...l.slice(i, j + 1).reverse(), ...l.slice(j + 1)]; v = c(y); if (v < bc - 0.1) { l = y; bc = v; again = true; } }
    }
  }
  return { l, c: bc };
}
const load = (l: Spot[]) => l.reduce((n, s, i) => n + s.m + (i ? travel(km(l[i - 1], s)) : 0), l.length > 2 ? 60 : 0);
/** 走一圈最短的順序（最近鄰＋反轉），拿來切天 */
function path(sp: Spot[]) {
  let bl: Spot[] = [], bd = 1e18; const len = (l: Spot[]) => l.reduce((n, s, i) => n + (i ? travel(km(l[i - 1], s)) : 0), 0);
  for (const st of sp.slice(0, 12)) {
    const left = new Set(sp); let l = [st]; left.delete(st);
    while (left.size) { const c = l[l.length - 1]; const nx = [...left].sort((a, b) => km(c, a) - km(c, b))[0]; l.push(nx); left.delete(nx); }
    for (let imp = true; imp; ) { imp = false; for (let i = 0; i < l.length - 1; i++) for (let j = i + 1; j < l.length; j++) { const x = [...l.slice(0, i), ...l.slice(i, j + 1).reverse(), ...l.slice(j + 1)]; if (len(x) < len(l) - 0.1) { l = x; imp = true; } } }
    if (len(l) < bd) { bd = len(l); bl = l; }
  }
  return bl;
}
function split(l: Spot[], D: number, cap: number) {
  const n = l.length, C = (i: number, j: number) => { const x = load(l.slice(i, j)), late = l.slice(i, j).filter(lateK).length; return Math.max(0, x - cap) * 6 + Math.abs(x - cap * 0.8) * 0.12 + l.slice(i + 1, j).reduce((s, q, m) => { const t = travel(km(l[i + m], q)); return s + t * 1.4 + Math.max(0, t - 45) * 3; }, 0) + Math.max(0, late - 2) * 120; };
  const f = Array.from({ length: D + 1 }, () => Array(n + 1).fill(1e18)), p = f.map((r) => r.map(() => 0)); f[0][0] = 0;
  for (let d = 1; d <= D; d++) for (let j = d; j <= n; j++) for (let i = d - 1; i < j; i++) { const v = f[d - 1][i] + C(i, j); if (v < f[d][j]) { f[d][j] = v; p[d][j] = i; } }
  const o: Spot[][] = []; for (let d = D, j = n; d > 0; d--) { const i = p[d][j]; o.unshift(l.slice(i, j)); j = i; } return { g: o, c: f[D][n] };
}
/** 主程式：days＝0 代表自動決定天數 */
export function plan(all: Spot[], days: number, o: Opt): Spot[][] {
  CAR = !!o.car;
  // 機場放在最後一天的最後
  const air = all.filter((s) => s.i === 'plane'), sp = all.filter((s) => s.i !== 'plane');
  if (!sp.length) return air.length ? [air] : [];
  const l = path(sp), cap = o.end - o.start + 60; let D = Math.min(days || 1, sp.length);
  if (!days) { let bc = 1e18; for (let d = 1; d <= Math.min(sp.length, 14); d++) { const c = split(l, d, cap).c + d * 150; if (c < bc) { bc = c; D = d; } } }
  let g = split(l, D, cap).g;
  // 換日子：讓公休的日子錯開（天數少全部試，多的兩兩交換）
  const known = o.date || o.wd !== undefined;
  if (known && D > 1) {
    const cs = g.map((q) => g.map((_, d) => order(q, d, o).c));
    let perm = g.map((_, i) => i), bc = perm.reduce((n, q, d) => n + cs[q][d], 0);
    for (let imp = true; imp; ) { imp = false; for (let i = 0; i < D; i++) for (let j = i + 1; j < D; j++) { const x = [...perm]; [x[i], x[j]] = [x[j], x[i]]; const v = x.reduce((n, q, d) => n + cs[q][d], 0); if (v < bc - 1) { perm = x; bc = v; imp = true; } } }
    g = perm.map((i) => g[i]);
  }
  // 單獨搬移：還有公休或太滿、太晚的，搬到別天看看
  if (D > 1) {
    const val = g.map((q, d) => order(q, d, o).c + Math.max(0, load(q) - cap) * 4);
    for (let r = 0; r < 3; r++) for (const s of sp) {
      const from = g.findIndex((q) => q.includes(s)); if (g[from].length < 2) continue;
      const rest = g[from].filter((x) => x !== s), rv = order(rest, from, o).c + Math.max(0, load(rest) - cap) * 4; let bd = -1, bg = 8, bv = 0;
      g.forEach((q, d) => { if (d === from) return; const nq = [...q, s], v = order(nq, d, o).c + Math.max(0, load(nq) - cap) * 4, gain = val[from] + val[d] - rv - v; if (gain > bg) { bg = gain; bd = d; bv = v; } });
      if (bd >= 0) { g[from] = rest; g[bd] = [...g[bd], s]; val[from] = rv; val[bd] = bv; }
    }
  }
  const r = g.map((q, d) => order(q, d, o).l); r[r.length - 1].push(...air); return r;
}
export const hm = (t: number) => `${Math.floor(t / 60) % 24}:${String(Math.round(t % 60)).padStart(2, '0')}`;
export const dur = (m: number) => (m < 60 ? `${m} 分` : m % 60 ? `${Math.floor(m / 60)} 小時 ${m % 60} 分` : `${m / 60} 小時`);
