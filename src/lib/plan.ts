/** 排行程：照位置分天、避開公休日、照建議時段和營業時間排順序。時間都是分鐘（0＝半夜 12 點）。 */
import { isOff } from './spotinfo';
export interface Spot { k: string; n: string; i: string; a: number; o: number; m: number; r: string; u: string; h?: string[]; t?: number; b?: [string, number, number, string]; e?: number }
export interface Pt { k: string; n: string; a: number; o: number }
/** 一段移動：by＝怎麼走，t＝幾分鐘；by2、t2＝另一版（大眾運輸或包車）；walk＝走得到 */
export interface Leg { from: Pt; km: number; by: string; t: number; by2: string; t2: number; walk: boolean }
export interface Stop { s: Spot; at: number; end: number; leg?: Leg; lunch?: number; warn: string[]; note?: string }
/** 起點和終點：住宿區或機場 */
export interface Node { p: Pt; air: boolean; at: number; end: number; leg?: Leg; text: string; warn?: string }
/** home 住宿區；inn／arr 去程機場和抵達時間；out／dep 回程機場和起飛時間；n 總天數 */
export interface Opt { start: number; end: number; date?: Date; wd?: number; car?: boolean; home?: Pt; inn?: Pt; arr?: number; out?: Pt; dep?: number; n?: number }
/** 住宿區用車站當中心點 */
export const AREAS: Pt[] = [
  { k: 'ueno', n: '上野', a: 35.7138, o: 139.777 }, { k: 'asakusa', n: '淺草', a: 35.7108, o: 139.7976 }, { k: 'tokyo', n: '東京車站・銀座', a: 35.6785, o: 139.7665 }, { k: 'shinjuku', n: '新宿', a: 35.6896, o: 139.7006 },
  { k: 'ikebukuro', n: '池袋', a: 35.7295, o: 139.7109 }, { k: 'shibuya', n: '澀谷', a: 35.658, o: 139.7016 }, { k: 'shinagawa', n: '品川', a: 35.6285, o: 139.7388 }, { k: 'maihama', n: '舞濱（迪士尼）', a: 35.6363, o: 139.8833 },
];
export const AIRS: Pt[] = [{ k: 'nrt', n: '成田機場', a: 35.7724, o: 140.3899 }, { k: 'hnd', n: '羽田機場', a: 35.5548, o: 139.7569 }];
/** 機場到住宿區［大眾運輸, 包車］分鐘。羽田的電車時間照機場官網，成田照 N'EX、Skyliner，都多加 15 分鐘走路和等車；包車是估的 */
const AIRT: Record<string, Record<string, [number, number]>> = {
  nrt: { ueno: [75, 75], asakusa: [75, 75], tokyo: [75, 75], shinjuku: [95, 90], ikebukuro: [90, 90], shibuya: [90, 90], shinagawa: [90, 80], maihama: [90, 60] },
  hnd: { ueno: [55, 45], asakusa: [55, 45], tokyo: [45, 35], shinjuku: [65, 50], ikebukuro: [70, 55], shibuya: [60, 45], shinagawa: [30, 25], maihama: [65, 40] },
};
const NIGHT = '末班車可能沒了，建議搭計程車或住機場附近';
const FAR = 90, EARLY = 90; // 第一段要坐 90 分鐘以上，就提早 90 分鐘出門（最早 7 點）
export const ENTRY = 75, BEFORE = 150, BAG = 20; // 入境領行李、起飛前多久到機場、放行李或拿行李
const R = Math.PI / 180;
export const km = (p: { a: number; o: number }, q: { a: number; o: number }) => { const a = Math.sin(((q.a - p.a) * R) / 2) ** 2 + Math.cos(p.a * R) * Math.cos(q.a * R) * Math.sin(((q.o - p.o) * R) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(a)); };
/** 移動時間用直線距離粗估：1.2 公里內走路，再遠就算搭車（含等車、走到車站） */
export const walk = (d: number, car = false) => d <= (car ? 0.7 : 1.2);
const isAir = (s: Spot) => s.i === 'plane' && s.n.includes('機場');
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
export function leg(p: Pt, q: Pt): Leg {
  const d = km(p, q), air = AIRS.find((x) => x.k === p.k || x.k === q.k), z = air && (air.k === p.k ? q : p);
  if (air && z && d > 3) {
    const n = AREAS.reduce((a, b) => (km(a, z) <= km(b, z) ? a : b)), x = km(n, z);
    if (x < 12) { const add = x < 0.8 ? 0 : Math.round((x * 3) / 5) * 5, [a, b] = AIRT[air.k][n.k]; return { from: p, km: d, by: CAR ? '包車' : '大眾運輸', t: (CAR ? b : a) + add, by2: CAR ? '大眾運輸' : '包車', t2: (CAR ? a : b) + add, walk: false }; }
  }
  return { from: p, km: d, by: how(d, CAR), t: travel(d, CAR), by2: how(d, !CAR), t2: travel(d, !CAR), walk: walk(d, CAR) };
}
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
  if (isAir(s)) return { o: 0, c: 1440, known: true };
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
  if (k === 'sunset' || k === 'night') { const ss = Math.ceil(sunset(dateOf(o, day), s.a, s.o) / 5) * 5; return k === 'sunset' ? [ss - 65, ss - 20] : [ss + 15, ss + 180]; }
  return [a, z];
}
const lateK = (s: Spot) => !!s.b && ['sunset', 'night', 'dinner'].includes(s.b[0]);
const isIn = (o: Opt, day: number) => !!o.inn && day === 0, isOut = (o: Opt, day: number) => !!o.out && !!o.n && day === o.n - 1;
/** 照順序跑一天，算每站時間；head、tail 是起點和終點 */
export function run(list: Spot[], day: number, o: Opt): { stops: Stop[]; head: Node[]; tail: Node[]; cost: number; end: number } {
  CAR = !!o.car;
  const wd = wdOf(o, day), stops: Stop[] = [], head: Node[] = [], tail: Node[] = []; let t = o.start, cost = 0, ate = false, prev: Pt | undefined;
  const inn = isIn(o, day), out = isOut(o, day), home = o.home;
  if (inn) {
    t = o.arr! + ENTRY; head.push({ p: o.inn!, air: true, at: o.arr!, end: t, text: `飛機 ${hm(o.arr!)} 到，入境和領行李抓 ${dur(ENTRY)}` }); prev = o.inn;
    if (home && !o.car) { const g = leg(prev!, home); t += g.t; head.push({ p: home, air: false, at: t, end: t + BAG, leg: g, text: '先把行李放飯店', warn: t > 1435 ? NIGHT : undefined }); t += BAG; prev = home; }
  } else if (home) {
    const early = list.length > 0 && !isAir(list[0]) && leg(home, list[0]).t >= FAR; if (early) t = Math.max(Math.min(420, t), t - EARLY);
    head.push({ p: home, air: false, at: t, end: t, text: early ? '今天去遠的地方，早一點出門' : '從飯店出發' }); prev = home;
  }
  list.forEach((s, i) => {
    const w = open(s, wd), g = prev ? leg(prev, s) : undefined, mv = g?.t ?? 0, warn: string[] = []; let lunch: number | undefined;
    t += mv; cost += mv * 1.5 + Math.max(0, mv - 45) * 3 + (i ? Math.max(0, mv - 120) * 6 : 0);
    if (!ate && t >= 690 && t < 870 && (i || inn)) { lunch = t; t += 60; ate = true; }
    const b = best(s, o, day); let at = t;
    if (w) { if (at < w.o) at = w.o; }
    // 夕陽、夜景一定等到時段才去；其他的要等太久就直接去
    let skip = false;
    if (b && at < b[0]) { const go = Math.min(b[0], (w?.c ?? 1440) - 30); if (lateK(s) || go - at <= 60) at = Math.max(at, go); else { skip = true; cost += 35; } }
    let wait = at - t; if (!i && home && !inn) { head[0].at = head[0].end = at - mv; cost += wait * 0.3; wait = 0; } // 第一站還沒開，就晚點出門
    cost += lateK(s) ? Math.min(110, wait * 0.4) : wait * 0.55;
    if (b && at > b[1]) { const must = s.b![0] === 'open' ? 4 : /日落前/.test(s.b![3]) ? 3 : 1; cost += Math.min(150 * must, (at - b[1]) * 0.6 * must); }
    const last = w ? w.c - Math.min(s.m, 45) : 0;
    if (!w) { warn.push('這天公休'); cost += 2500; }
    else if (at > last) { warn.push(w.known ? '到的時候快關門或已經關了' : '可能太晚'); cost += w.known ? 700 + (at - last) : 90; }
    if (s.b && (s.b[0] === 'am' || s.b[0] === 'day') && w && at <= last && at > sunset(dateOf(o, day), s.a, s.o) - 15) { warn.push('到的時候天黑了，換個時間比較好'); cost += 400; }
    if (inn && mv > 90) cost += 400; // 剛到的那天不跑遠
    if (s.e) warn.push('季節活動，先確認日期');
    let end = at + s.m; if (w && w.known && end > w.c && at <= last) end = w.c;
    const lost = at + s.m - end; if (lost > s.m * 0.3) { warn.push(`關門前只剩 ${dur(Math.max(0, end - at))}，不夠玩`); cost += 300 + lost * 3; }
    if (!ate && at < 750 && end > 780) ate = true;
    const lim = lateK(s) ? 1320 : o.end; if (end > lim) cost += (end - lim) * 3;
    stops.push({ s, at, end, leg: g, lunch, warn, note: b && s.b![0] === 'sunset' && at > b[1] + 35 ? '到的時候天黑了，看夜景' : skip ? '下午去更熱鬧' : wait >= 40 && (i || inn) ? `前面有 ${dur(Math.round(wait / 10) * 10)}空檔，可以多逛或休息` : undefined }); t = end; prev = s;
  });
  if (out && prev) {
    const due = o.dep! - BEFORE, atAir = list.length && isAir(list[list.length - 1]);
    if (home && !o.car && prev !== home && !atAir) { const g = leg(prev, home); t += g.t; cost += g.t * 1.5; tail.push({ p: home, air: false, at: t, end: t + BAG, leg: g, text: '回飯店拿行李' }); t += BAG; prev = home; }
    const g = leg(prev, o.out!);
    if (!list.length && !inn) { t = Math.max(due - g.t, 0); head[0].at = head[0].end = t; }
    t += g.t; const over = t - due; if (over > 0) cost += 900 + over * 12;
    tail.push({ p: o.out!, air: true, at: t, end: t, leg: g, text: `飛機 ${hm(o.dep!)} 飛，最晚 ${hm(Math.max(0, due))} 要到機場`, warn: due - g.t < 300 && !o.car ? '首班車可能趕不上，建議搭計程車或前一晚住機場附近' : over > 0 ? '可能趕不上飛機，拿掉景點或搬到別天' : undefined });
  } else if (out) tail.push({ p: o.out!, air: true, at: o.dep! - BEFORE, end: o.dep!, text: `飛機 ${hm(o.dep!)} 飛` });
  else if (home && prev && prev !== home) { const g = leg(prev, home); t += g.t; cost += g.t * 1.5; tail.push({ p: home, air: false, at: t, end: t, leg: g, text: '回到飯店', warn: inn && t > 1435 ? NIGHT : g.km >= 170 ? '離住宿很遠，這天改住附近比較好' : undefined }); }
  return { stops, head, tail, cost, end: t };
}
/** 一天裡的最佳順序：少的全部試，多的用交換改進 */
export function order(all: Spot[], day: number, o: Opt): { l: Spot[]; c: number } {
  const air = all.filter((s) => isAir(s)), list = all.filter((s) => !isAir(s));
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
const load = (l: Spot[], o: Opt) => l.reduce((n, s, i) => n + s.m + (i ? travel(km(l[i - 1], s)) : 0), l.length > 2 ? 60 : 0) + (o.home && l.length ? travel(km(o.home, l[0])) + travel(km(l[l.length - 1], o.home)) - (travel(km(o.home, l[0])) >= FAR ? EARLY : 0) : 0);
/** 這一天能用幾分鐘：抵達那天從入境算起，回程那天到要去機場為止 */
function capOf(d: number, o: Opt) {
  const bag = o.car ? 0 : BAG; let a = o.start, z = o.end + 60;
  if (isIn(o, d)) a = o.arr! + ENTRY + (o.home ? leg(o.inn!, o.home).t + bag : 45);
  if (isOut(o, d)) z = Math.min(z, o.dep! - BEFORE - (o.home ? leg(o.home, o.out!).t + bag : 60));
  return z - a;
}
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
function split(l: Spot[], caps: number[], o: Opt) {
  const D = caps.length, n = l.length, C = (i: number, j: number, cap: number) => { const x = load(l.slice(i, j), o), late = l.slice(i, j).filter(lateK).length; return Math.max(0, x - cap) * 6 + Math.abs(x - cap * 0.8) * 0.12 + l.slice(i + 1, j).reduce((s, q, m) => { const t = travel(km(l[i + m], q)); return s + t * 1.4 + Math.max(0, t - 45) * 3; }, 0) + Math.max(0, late - 2) * 120 + (o.home ? (travel(km(o.home, l[i])) + travel(km(l[j - 1], o.home))) * 0.7 : 0); };
  const f = Array.from({ length: D + 1 }, () => Array(n + 1).fill(1e18)), p = f.map((r) => r.map(() => 0)); f[0][0] = 0;
  for (let d = 1; d <= D; d++) for (let j = d; j <= n; j++) for (let i = d - 1; i < j; i++) { const v = f[d - 1][i] + C(i, j, caps[d - 1]); if (v < f[d][j]) { f[d][j] = v; p[d][j] = i; } }
  const r: Spot[][] = []; for (let d = D, j = n; d > 0; d--) { const i = p[d][j]; r.unshift(l.slice(i, j)); j = i; } return { g: r, c: f[D][n] };
}
/** 主程式：days＝0 代表自動決定天數；排太滿就多加一天再試 */
export function plan(all: Spot[], days: number, o: Opt): Spot[][] {
  let r = make(all, days, o); if (days || all.length > 60) return r;
  const bad = (g: Spot[][]) => g.reduce((n, q, d) => { const x = run(q, d, { ...o, n: g.length }), z = x.stops[x.stops.length - 1]; return n + (q.length > 2 && z.end > 1200 ? 1 : 0) + (x.tail.some((t) => t.warn?.includes('趕不上飛機')) ? 2 : 0) + x.stops.filter((t) => t.warn.some((w) => /公休|關門|天黑換|到的時候天黑|太晚/.test(w)) || (t.s.b?.[0] === 'open' && t.at > best(t.s, o, d)![1] + 60)).length; }, 0);
  // 同一個遠的地方跑兩天，等於多坐一趟來回的長途車，算成很大的缺點
  const all2 = (g: Spot[][]) => bad(g) + twice(g, o) * 2;
  for (let i = 0, b = all2(r); b && i < 3 && r.length < 16; i++) { const q = make(all, r.length + 1, o), c = all2(q); if (c >= b || q.length <= r.length) break; r = q; b = c; }
  for (let i = 0; i < 3 && r.length > 1 && twice(r, o); i++) { const q = make(all, r.length - 1, o); if (all2(q) >= all2(r) || q.length >= r.length) break; r = q; }
  // 中間空出一整天，就少排一天
  for (let i = 0; i < 3 && r.some((q, d) => !q.length && !isIn({ ...o, n: r.length }, d) && !isOut({ ...o, n: r.length }, d)); i++) { const q = make(all, r.length - 1, o); if (all2(q) > all2(r) || q.length >= r.length) break; r = q; }
  return r;
}
const farOf = (s: Spot, o: Opt) => !!o.home && km(o.home, s) > 60;
/** 有幾對日子去同一個遠的地方 */
const twice = (g: Spot[][], o: Opt) => g.reduce((n, q, i) => n + g.slice(i + 1).filter((p) => q.some((s) => farOf(s, o) && p.some((x) => farOf(x, o) && km(x, s) < 35))).length, 0);
function make(all: Spot[], days: number, o: Opt): Spot[][] {
  CAR = !!o.car;
  // 機場放在最後一天的最後
  const air = all.filter((s) => isAir(s)), sp = all.filter((s) => !isAir(s));
  if (!sp.length) return air.length ? [air] : [];
  const l = path(sp), N = sp.length;
  // 哪幾天排得下景點：太晚到、太早飛的那天只排交通
  const use = (D: number) => { const q = { ...o, n: D }, c = Array.from({ length: D }, (_, d) => capOf(d, q)); let A = c.map((_, d) => d).filter((d) => c[d] >= 100); if (!A.length) A = [c.indexOf(Math.max(...c))]; return { A, caps: A.map((d) => Math.max(60, c[d])) }; };
  let D = days || 1;
  if (days) while (D > 1 && use(D).A.length > N) D--;
  else { let bc = 1e18; for (let d = o.inn && o.out ? 2 : 1; d <= 16; d++) { const u = use(d); if (u.A.length > N) break; const c = split(l, u.caps, o).c + d * 150; if (c < bc) { bc = c; D = d; } } }
  const { A, caps } = use(D), K = A.length; o = { ...o, n: D };
  let g = split(l, caps, o).g;
  const val1 = (q: Spot[], k: number) => order(q, A[k], o).c + Math.max(0, load(q, o) - caps[k]) * 4;
  // 換日子：讓公休的日子錯開（兩兩交換）
  const known = o.date || o.wd !== undefined;
  if ((known || o.inn || o.out) && K > 1) {
    const cs = g.map((q) => g.map((_, d) => val1(q, d)));
    let perm = g.map((_, i) => i), bc = perm.reduce((n, q, d) => n + cs[q][d], 0);
    for (let imp = true; imp; ) { imp = false; for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) { const x = [...perm]; [x[i], x[j]] = [x[j], x[i]]; const v = x.reduce((n, q, d) => n + cs[q][d], 0); if (v < bc - 1) { perm = x; bc = v; imp = true; } } }
    g = perm.map((i) => g[i]);
  }
  // 單獨搬移：還有公休或太滿、太晚的，搬到別天看看
  if (K > 1) {
    const val = g.map(val1);
    for (let r = 0; r < 3; r++) for (const s of sp) {
      const from = g.findIndex((q) => q.includes(s)); if (g[from].length < 2 && !isIn(o, A[from]) && !isOut(o, A[from]) && !(farOf(s, o) && g.some((q, d) => d !== from && q.some((x) => km(x, s) < 35)))) continue; // 抵達日、回程日可以空著；遠的地方可以併到同一天
      const rest = g[from].filter((x) => x !== s), rv = val1(rest, from); let bd = -1, bg = 8, bv = 0;
      g.forEach((q, d) => { if (d === from) return; const v = val1([...q, s], d), gain = val[from] + val[d] - rv - v; if (gain > bg) { bg = gain; bd = d; bv = v; } });
      if (bd >= 0) { g[from] = rest; g[bd] = [...g[bd], s]; val[from] = rv; val[bd] = bv; }
    }
  }
  const r: Spot[][] = Array.from({ length: D }, () => []); g.forEach((q, k) => { r[A[k]] = order(q, A[k], o).l; });
  r[D - 1].push(...air); return r;
}
export const hm = (t: number) => `${Math.floor(t / 60) % 24}:${String(Math.round(t % 60)).padStart(2, '0')}`;
export const dur = (m: number) => (m < 60 ? `${m} 分` : m % 60 ? `${Math.floor(m / 60)} 小時 ${m % 60} 分` : `${m / 60} 小時`);
