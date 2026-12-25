/** 排行程：照位置分天、避開公休日、照建議時段和營業時間排順序。時間都是分鐘（0＝半夜 12 點）。 */
import { isOff, MAYBE } from './spotinfo';
import { AREAS, AIRS, AIRT, rail, isRail } from './stay';
export { AREAS, AIRS };
export interface Spot { k: string; n: string; i: string; a: number; o: number; m: number; r: string; u: string; h?: string[]; t?: number; b?: [string, number, number, string]; e?: number; p?: 1; must?: 1; /** 票價［大人, 小孩, 有別的收費］ */ c?: [number | null, number | null, 1?]; /** 有照片 */ f?: 1 }
export interface Pt { k: string; n: string; a: number; o: number }
/** 一段移動：by＝怎麼走，t＝幾分鐘；by2、t2＝另一版（大眾運輸或包車）；walk＝走得到 */
export interface Leg { from: Pt; km: number; by: string; t: number; by2: string; t2: number; walk: boolean }
export interface Stop { pre?: Node[]; s: Spot; at: number; end: number; leg?: Leg; lunch?: number; dinner?: number; warn: string[]; note?: string }
/** 起點和終點：住宿區或機場 */
export interface Node { p: Pt; air: boolean; at: number; end: number; leg?: Leg; text: string; warn?: string }
/** homes 每一晚住哪一區（換地方住才用，長度＝天數－1）；home 整趟住的區；inn／arr 去程機場和抵達時間；out／dep 回程機場和起飛時間；n 總天數；f1／f2 去程和回程班號 */
export interface Opt { start: number; end: number; date?: Date; wd?: number; car?: boolean; home?: Pt; homes?: Pt[]; inn?: Pt; arr?: number; out?: Pt; dep?: number; n?: number; f1?: string; f2?: string }
const NIGHT = '末班車可能沒了，建議搭計程車或住機場附近';
const BACK = 1290, FULL = 360; // 最晚 21:30 回到住的地方（看夜景那天 22:00）；要玩 6 小時以上的算一整天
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
  if (d >= 350) return Math.round((200 + (d * 1.1) / 750 * 60) / 5) * 5; // 飛機或新幹線，含去機場和等
  const v = d < 15 ? 22 : d < 60 ? 45 : 95, base = d < 15 ? 14 : d < 60 ? 22 : 45;
  return Math.round((base + (d * 1.25) / v * 60) / 5) * 5;
}
export const how = (d: number, car = CAR) => (walk(d, car) ? '走路' : d >= 350 ? '飛機或新幹線' : car ? '包車' : '大眾運輸');
/** 電車到不了、公車班次少的地方，大眾運輸多加幾分鐘［緯度, 經度, 分］ */
const SLOW: [number, number, number][] = [[32.702, 131.301, 90], [33.875, 133.835, 60], [44.12, 145.08, 60], [34.352, 130.84, 60], [35.675, 135.288, 45], [33.078, 131.142, 45]];
const slow = (p: Pt, q: Pt) => SLOW.reduce((n, [a, o, t]) => { const z = { a, o }, x = km(p, z) < 9, y = km(q, z) < 9; return x !== y ? n + t : n; }, 0);
const LEG = [new Map<string, Leg>(), new Map<string, Leg>()];
export function leg(p: Pt, q: Pt): Leg { const m = LEG[+CAR], k = `${p.k}|${q.k}`; let v = m.get(k); if (!v) { if (m.size > 2e4) m.clear(); v = leg0(p, q); m.set(k, v); } return v; }
function leg0(p: Pt, q: Pt): Leg {
  const d = km(p, q), air = AIRS.find((x) => x.k === p.k || x.k === q.k), z = air && (air.k === p.k ? q : p);
  if (air && z && d > 3) {
    const n = AREAS.reduce((a, b) => (km(a, z) <= km(b, z) ? a : b)), x = km(n, z);
    if (x < 12 && AIRT[air.k]?.[n.k]) { const add = x < 0.8 ? 0 : Math.round((x * 3) / 5) * 5, [a, b] = AIRT[air.k][n.k]; return { from: p, km: d, by: CAR ? '包車' : '大眾運輸', t: (CAR ? b : a) + add, by2: CAR ? '大眾運輸' : '包車', t2: (CAR ? a : b) + add, walk: false }; }
  }
  const z2 = rail(p, q); // 兩個住宿區之間有新幹線或特急
  const tr = d >= 90 && isRail(p, q) ? '新幹線或特急' : '大眾運輸';
  if (z2) return { from: p, km: d, by: CAR ? '包車' : tr, t: CAR ? travel(d, true) : z2, by2: CAR ? tr : '包車', t2: CAR ? z2 : travel(d, true), walk: false };
  const w = d > 15 ? slow(p, q) : 0; return { from: p, km: d, by: how(d, CAR), t: travel(d, CAR) + (CAR ? 0 : w), by2: how(d, !CAR), t2: travel(d, !CAR) + (CAR ? w : 0), walk: walk(d, CAR) };
}
/** 日落（日本時間，分鐘），誤差幾分鐘內 */
const SUN = new Map<string, number>();
export function sunset(date: Date, lat: number, lng: number) { const k = `${date.getFullYear()}.${date.getMonth()}.${date.getDate()}.${lat}.${lng}`; let v = SUN.get(k); if (v === undefined) { if (SUN.size > 5e3) SUN.clear(); v = sun0(date, lat, lng); SUN.set(k, v); } return v; }
function sun0(date: Date, lat: number, lng: number) {
  const n = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 0)) / 864e5), g = ((2 * Math.PI) / 365) * (n - 1 + 0.75);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const de = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * R) / (Math.cos(lat * R) * Math.cos(de)) - Math.tan(lat * R) * Math.tan(de)) / R;
  return Math.round(720 - 4 * (lng - ha) - eq + 540);
}
/** 當天營業時間；null＝公休；known＝有沒有查到確切時間 */
type Hrs = { o: number; c: number; known: boolean } | null; const OPEN = new WeakMap<Spot, Map<number, Hrs>>();
export function open(s: Spot, wd?: number): Hrs { let m = OPEN.get(s); if (!m) OPEN.set(s, (m = new Map())); const k = wd ?? 9; if (!m.has(k)) m.set(k, open0(s, wd)); return m.get(k)!; }
function open0(s: Spot, wd?: number): Hrs {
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
/** 這天早上從哪裡出門、晚上住哪裡 */
export const from = (o: Opt, d: number) => (o.homes?.length ? o.homes[Math.min(Math.max(0, d - 1), o.homes.length - 1)] : o.home);
export const to = (o: Opt, d: number) => (o.homes?.length ? o.homes[Math.min(d, o.homes.length - 1)] : o.home);
export const isMove = (o: Opt, d: number) => !isIn(o, d) && !!from(o, d) && from(o, d)!.k !== to(o, d)!.k;
/** 照順序跑一天，算每站時間；head、tail 是起點和終點 */
export function run(list: Spot[], day: number, o: Opt): { stops: Stop[]; head: Node[]; tail: Node[]; cost: number; end: number; bad: number } {
  CAR = !!o.car;
  const wd = wdOf(o, day), stops: Stop[] = [], head: Node[] = [], tail: Node[] = []; let t = o.start, cost = 0, ate = false, din = false, prev: Pt | undefined, bad = 0, ride = 0;
  const inn = isIn(o, day), out = isOut(o, day), home = to(o, day), hs = inn ? home : from(o, day), move = isMove(o, day);
  let gone = false, carry = false, moved = !move || !!o.car; // 換住宿那天，行李搬過去了沒；包車放車上
  const bagTo = (x: Node[], pick: boolean) => { // 拿行李 → 坐車 → 新的住宿區放行李
    if (pick && !carry) { const g = leg(prev!, hs!); t += g.t; cost += g.t * 1.5; x.push({ p: hs!, air: false, at: t, end: t + BAG, leg: g, text: '回飯店拿行李' }); t += BAG; prev = hs; }
    const g = leg(prev!, home!); t += g.t; cost += g.t * 1.5; x.push({ p: home!, air: false, at: t, end: t + BAG, leg: g, text: '換到這裡住，先放行李' }); t += BAG; prev = home; moved = true;
  };
  const near = (s: Spot) => km(s, home!) < km(s, hs!), drop = (p: Pt, s: Spot) => near(s) && leg(p, home!).t + leg(home!, s).t - leg(p, s).t <= 45; // 先去新飯店放行李會多繞 45 分鐘以上，就帶著走
  if (inn) {
    t = o.arr! + ENTRY; head.push({ p: o.inn!, air: true, at: o.arr!, end: t, text: `${o.f1 ?? '飛機'} ${hm(o.arr!)} 到，入境和領行李抓 ${dur(ENTRY)}` }); prev = o.inn;
    if (home && !o.car) { const g = leg(prev!, home); t += g.t; head.push({ p: home, air: false, at: t, end: t + BAG, leg: g, text: '先把行李放飯店', warn: t > 1435 ? NIGHT : undefined }); t += BAG; prev = home; }
  } else if (hs) {
    const go1 = !moved && list.length > 0 && drop(hs, list[0]), early = list.length > 0 && !isAir(list[0]) && leg(hs, go1 ? home! : list[0]).t >= FAR; if (early) t = Math.max(Math.min(420, t), t - EARLY);
    head.push({ p: hs, air: false, at: t, end: t, text: move ? (o.car ? '退房，行李放車上出發' : go1 ? '退房，帶行李出發' : list.length && (near(list[0]) || km(list[0], hs) > 15) ? '退房，行李帶著走，到了先寄置物櫃' : '退房，行李先寄放飯店') : early ? '今天去遠的地方，早一點出門' : '從飯店出發' }); prev = hs;
    if (go1) bagTo(head, false); else if (!moved && list.length && (near(list[0]) || km(list[0], hs) > 15)) carry = true; // 往外跑就不回來拿行李了
  }
  list.forEach((s, i) => {
    const pre: Node[] = []; if (!moved && drop(carry ? prev! : hs!, s)) bagTo(pre, true);
    else if (!moved && !carry && (near(s) || km(s, hs!) > 15)) { const g = leg(prev!, hs!); t += g.t; cost += g.t * 1.5; pre.push({ p: hs!, air: false, at: t, end: t + BAG, leg: g, text: '回飯店拿行李，後面帶著走，到了先寄置物櫃' }); t += BAG; prev = hs; carry = true; }
    if (move && !isAir(s)) { if (near(s)) gone = true; else if (gone && km(s, home!) > 15) { bad += 200; } } // 換到新的地方以後，不再跑回舊的地方
    const w = open(s, wd), g = prev ? leg(prev, s) : undefined, mv = g?.t ?? 0, warn: string[] = []; let lunch: number | undefined;
    t += mv; if (i || !inn) ride += mv; if (inn && home && mv > 60) bad += mv; // bad：不能這樣排的程度，0 才算排得下
    cost += mv * 1.5 + Math.max(0, mv - 45) * 3 + (i ? Math.max(0, mv - 120) * 6 : 0);
    if (!ate && t >= 690 && t < 870 && (i || inn)) { lunch = t; t += 60; ate = true; }
    let dinner: number | undefined; if (!din && t >= 1050 && t < 1230 && (i || inn) && s.b?.[0] !== 'dinner') { dinner = t; t += 60; din = true; }
    const b = best(s, o, day); let at = t;
    if (w) { if (at < w.o) at = w.o; }
    // 夕陽、夜景一定等到時段才去；其他的要等太久就直接去
    let skip = false;
    if (b && at < b[0]) { const go = Math.min(b[0], (w?.c ?? 1440) - 30); if (lateK(s) || go - at <= 60) at = Math.max(at, go); else { skip = true; cost += 35 + Math.max(0, go - at - 60) * 0.6; } }
    let wait = at - t; if (!i && hs && !inn) { const sh = move ? Math.min(wait, Math.max(0, 660 - head[0].at)) : wait; head.forEach((x) => { x.at += sh; x.end += sh; }); cost += sh * 0.3; wait -= sh; } // 退房那天最晚 11 點 // 第一站還沒開，就晚點出門
    cost += lateK(s) ? Math.min(110, wait * 0.4) : wait * 0.55;
    if (b && at > b[1]) { const must = s.b![0] === 'open' ? 4 : /日落前/.test(s.b![3]) ? 3 : 1; cost += Math.min(150 * must, (at - b[1]) * 0.6 * must); }
    const last = w ? w.c - Math.min(s.m, 45) : 0;
    if (!w) { warn.push('這天公休'); cost += 2500; bad += 600; }
    else if (at > last) { warn.push(w.known ? '到的時候快關門或已經關了' : '可能太晚'); cost += w.known ? 700 + (at - last) : 90; bad += 200 + (at - last); }
    else if (w && !w.known && !lateK(s) && at + s.m > w.c + 30) { warn.push('可能會待到關門以後'); bad += at + s.m - w.c; }
    if (s.b?.[0] === 'open' && s.m >= FULL && w && at > w.o + 90) { warn.push('太晚到，玩不夠'); bad += at - w.o; }
    if (s.b && (s.b[0] === 'am' || s.b[0] === 'day') && w && at <= last && at > sunset(dateOf(o, day), s.a, s.o) - 15) { warn.push('到的時候天黑了，換個時間比較好'); cost += 400; bad += 200; }
    if (inn && mv > 90) cost += 400; // 剛到的那天不跑遠
    if (!inn && !out && !move && home && wide(home) && km(s, home) > 22) cost += 400; // 在河口湖這種地方連住兩晚，那天留給附近，遠的排到換住宿那天
    if (s.e) warn.push('季節活動，先確認日期');
    let end = at + s.m; if (w && w.known && end > w.c && at <= last) end = w.c;
    const lost = at + s.m - end; if (lost > s.m * 0.3) { warn.push(`關門前只剩 ${dur(Math.max(0, end - at))}，不夠玩`); cost += 300 + lost * 3; bad += lost; }
    if (!ate && at < 750 && end > 780) ate = true; if (!din && (s.b?.[0] === 'dinner' || (at < 1110 && end > 1170 && s.m >= 180))) din = true;
    const lim = lateK(s) ? 1320 : o.end; if (end > lim) cost += (end - lim) * 3;
    stops.push({ pre: pre.length ? pre : undefined, s, at, end, leg: g, lunch, dinner, warn, note: b && s.b![0] === 'sunset' && at > b[1] + 35 ? '到的時候天黑了，看夜景' : skip ? '下午去更熱鬧' : wait >= 40 && (i || inn || move) ? `前面有 ${dur(Math.round(wait / 10) * 10)}空檔，可以多逛或休息` : undefined }); t = end; prev = s;
  });
  if (out && prev) {
    const due = o.dep! - BEFORE, atAir = list.length && isAir(list[list.length - 1]);
    if (home && !o.car && prev !== home && !atAir) { const g = leg(prev, home); t += g.t; cost += g.t * 1.5; tail.push({ p: home, air: false, at: t, end: t + BAG, leg: g, text: '回飯店拿行李' }); t += BAG; prev = home; }
    const g = leg(prev, o.out!);
    if (!list.length && !inn) { t = Math.max(due - g.t, 0); head[0].at = head[0].end = t; }
    t += g.t; const over = t - due; if (over > 0) { cost += 900 + over * 12; bad += 200 + over; }
    tail.push({ p: o.out!, air: true, at: t, end: t, leg: g, text: `${o.f2 ?? '飛機'} ${hm(o.dep!)} 飛，最晚 ${hm(Math.max(0, due))} 要到機場`, warn: due - g.t < 300 && !o.car ? '首班車可能趕不上，建議搭計程車或前一晚住機場附近' : over > 0 ? '可能趕不上飛機，拿掉景點或搬到別天' : undefined });
  } else if (!moved) bagTo(tail, !!list.length);
  else if (out) tail.push({ p: o.out!, air: true, at: o.dep! - BEFORE, end: o.dep!, text: `${o.f2 ?? '飛機'} ${hm(o.dep!)} 飛` });
  else if (home && prev && prev !== home) { const g = leg(prev, home); t += g.t; cost += g.t * 1.5; tail.push({ p: home, air: false, at: t, end: t, leg: g, text: move ? '入住' : '回到飯店', warn: inn && t > 1435 ? NIGHT : g.km >= 170 ? '離住宿很遠，這天改住附近比較好' : undefined }); }
  if (list.length) { // 太晚回來、一天坐太多車，都算排不下
    const z = list[list.length - 1], late = t - (lateK(z) ? BACK + 30 : BACK); if (!out && late > 0) bad += 60 + late;
    if (home && prev) ride += out ? 0 : leg(z, home).t; if (move) ride -= leg(hs!, home!).t; if (ride > 300) { bad += ride - 300; const z = tail[tail.length - 1]; if (z && !z.air && !z.warn) z.warn = `這天坐車加起來約 ${dur(Math.round(ride / 30) * 30)}，改住附近會輕鬆很多`; }
  }
  return { stops, head, tail, cost: cost + bad * 12, end: t, bad };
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
const load = (l: Spot[], o: Opt, d?: number) => l.reduce((n, s, i) => n + s.m + (i ? travel(km(l[i - 1], s)) : 0), l.length > 2 ? 60 : 0) + (o.homes && d !== undefined ? (l.length ? Math.min(travel(km(from(o, d)!, l[0])), travel(km(to(o, d)!, l[0]))) + travel(km(l[l.length - 1], to(o, d)!)) : 0) : o.home && l.length ? travel(km(o.home, l[0])) + travel(km(l[l.length - 1], o.home)) - (travel(km(o.home, l[0])) >= FAR ? EARLY : 0) : 0);
/** 這一天能用幾分鐘：抵達那天從入境算起，回程那天到要去機場為止 */
function capOf(d: number, o: Opt) {
  const bag = o.car ? 0 : BAG; let a = o.start, z = o.end + 60;
  const h = to(o, d);
  if (isIn(o, d)) a = o.arr! + ENTRY + (h ? leg(o.inn!, h).t + bag : 45);
  if (isOut(o, d)) z = Math.min(z, o.dep! - BEFORE - (h ? leg(h, o.out!).t + bag : 60));
  if (isMove(o, d)) a += Math.max(0, leg(from(o, d)!, h!).t - 60) + bag;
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
export function plan(all: Spot[], days: number, o: Opt): { g: Spot[][]; x: Spot[] } {
  if (o.homes?.length) { const q = { ...o, n: o.homes.length + 1 }, f = fit(makeStay(all, o), [], q, true); return { g: settle(f.g, q), x: f.x }; }
  if (days) return fitDays(all, days, o);
  let D = first(all, o).length, b = fitDays(all, D, o); const can = (n: number) => b.x.filter((s) => reach(s, n, o)).length;
  for (let miss = 0; D < 14 && miss < 2 && can(D + 1); ) { D++; const q = fitDays(all, D, o); if (q.x.length < b.x.length) { b = q; miss = 0; } else miss++; }
  return b;
}
/** 河口湖、箱根連住兩晚：中間那天的遠景點搬到別天。搬進去太滿，就再把那天的一個景點往外推，最多推三次 */
function settle(g0: Spot[][], o: Opt): Spot[][] {
  let g = g0; const caps = g.map((_, d) => capOf(d, o)), t0 = Date.now(), memo = new Map<string, { l: Spot[]; c: number; b: number }>();
  const ev = (l: Spot[], d: number) => { const k = d + l.map((s) => s.k).sort().join(); let v = memo.get(k); if (!v) { const w = order(l, d, o); memo.set(k, (v = { l: w.l, c: w.c, b: run(w.l, d, o).bad })); } return v; };
  const sum = (q: Spot[][]) => q.reduce((n, l, d) => n + ev(l, d).c, 0) + fuss(q, o, caps);
  g.forEach((_, d) => {
    const h = to(o, d); if (!h || isIn(o, d) || isOut(o, d) || isMove(o, d) || !wide(h)) return;
    for (const s of g[d].filter((s) => km(s, h) > 22 && !isAir(s))) {
      let bc = sum(g) - 1, best: Spot[][] | undefined;
      const go = (q: Spot[][], x: Spot, not: number, left: number) => q.forEach((l, b) => {
        if (b === not || b === d || Date.now() - t0 > 1500 || l.some((y) => y.m >= FULL)) return; const y = [...l, x], e = ev(y, b), z = q.map((v, i) => (i === b ? e.l : v));
        if (!e.b) { const c = sum(z); if (c < bc) { bc = c; best = z; } }
        if (left) l.forEach((t) => { if (!isAir(t) && !t.must) { const w = ev(y.filter((v) => v !== t), b); if (!w.b) go(q.map((v, i) => (i === b ? w.l : v)), t, b, left - 1); } });
      });
      go(g.map((l, i) => (i === d ? l.filter((v) => v !== s) : l)), s, d, 3); if (best) g = best;
    }
  });
  return g;
}
const fitDays = (all: Spot[], n: number, o: Opt) => { const g = make(all, n, o); while (g.length < n && all.length > g.length) g.splice(o.out && g.length > 1 ? g.length - 1 : g.length, 0, []); return fit(g, [], { ...o, n: g.length }, true); };
const reach = (s: Spot, n: number, o: Opt) => Array.from({ length: n }, (_, d) => d).some((d) => !run([s], d, { ...o, n }).bad);
/** 排不下的原因 */
export function why(s: Spot, n: number, o: Opt): string {
  const q = { ...o, n }, D = Array.from({ length: n }, (_, d) => d);
  if (D.every((d) => !open(s, wdOf(q, d)))) return '這幾天都公休';
  if (!reach(s, n, o)) return s.m >= FULL ? '要玩一整天，抵達、回程和換飯店的日子都不夠' : D.every((d) => { const h = to(q, d); return !!h && leg(h, s).t > 100; }) ? '離這幾天住的地方太遠' : '營業或適合去的時間，跟這幾天的空檔對不上';
  return s.m >= FULL ? '要空出一整天' : s.m >= 180 ? `要玩 ${dur(s.m)}，剩下的時間不夠` : '剩下的時間不夠';
}
/** 把排不下的拿出來，再看能不能塞進別天的空檔。g 每一天、x 排不下的。full＝false 是粗略版，拿來比較住哪裡用 */
function fit(g0: Spot[][], x0: Spot[], o: Opt, full: boolean): { g: Spot[][]; x: Spot[]; c: number } {
  const worth = (s: Spot) => (s.must ? 1e7 : 900 + s.m * 3 + (o.homes?.some((h) => km(h, s) < 12) ? 700 : 0)); // 住在那裡卻不去旁邊的景點，很奇怪
  const g = g0.map((q) => q.filter((s) => !isAir(s))), air = g0.flat().filter(isAir), n = g.length, t0 = Date.now(); let x = [...x0];
  type E = { l: Spot[]; c: number }; const memo = new Map<string, E>(), cost = (l: Spot[], d: number) => { const q = run(d === n - 1 && air.length ? [...l, ...air] : l, d, o); return q.cost + (q.bad ? (l.some((s) => s.must) ? 5e4 : 4e3) : 0); };
  /** 從現在的順序出發，把每一個景點往前往後挪，找更好的 */
  const ev = (l: Spot[], d: number): E => {
    const key = d + l.map((s) => s.k).sort().join(), hit = memo.get(key); if (hit) return hit;
    let b = l, c = l.length ? cost(l, d) : 0; for (let go = l.length > 1, r = 0; go && r < 4; r++) { go = false; for (let i = 0; i < b.length; i++) for (let j = 0; j < b.length; j++) { if (i === j) continue; const y = [...b], [s] = y.splice(i, 1); y.splice(j, 0, s); const v = cost(y, d); if (v < c - 0.1) { b = y; c = v; go = true; } } }
    const e = { l: b, c }; memo.set(key, e); return e;
  };
  const add = (l: Spot[], s: Spot, d: number) => { let b = [...l, s], c = 1e18; for (let i = 0; i <= l.length; i++) { const y = [...l.slice(0, i), s, ...l.slice(i)], v = cost(y, d); if (v < c) { c = v; b = y; } } return ev(b, d); };
  const caps = g.map((_, d) => capOf(d, o)), pen = (q: Spot[][]) => (o.homes ? fuss(q, o, caps) : 0), put = (...z: [number, Spot[]][]) => { const q = [...g]; z.forEach(([d, l]) => { q[d] = l; }); return q; };
  const v: number[] = []; g.forEach((q, d) => { const e = ev(q, d); g[d] = e.l; v[d] = e.c; });
  let p = pen(g); const take = (dx: Spot[], ...z: [number, E][]) => { z.forEach(([d, e]) => { g[d] = e.l; v[d] = e.c; }); x = dx; p = pen(g); };
  const gain = (...z: [number, E][]) => z.reduce((a, [d, e]) => a + v[d] - e.c, p - pen(put(...z.map(([d, e]) => [d, e.l] as [number, Spot[]])))), slow = () => Date.now() - t0 > (full ? 2500 : 250);
  for (let r = 0, hit = true; hit && r < 12 && !slow(); r++) {
    hit = false;
    // 1 拿掉：先拿最划算的
    for (;;) { let bs: Spot | undefined, bd = 0, be: E | undefined, bg = 5; g.forEach((q, d) => q.forEach((s) => { if (s.must) return; const e = ev(q.filter((y) => y !== s), d), z = gain([d, e]) - worth(s); if (z > bg) { bg = z; bs = s; bd = d; be = e; } })); if (!bs) break; take([...x, bs], [bd, be!]); hit = true; }
    // 2 放回去
    for (const s of [...x].sort((a, b) => worth(b) - worth(a))) { let bd = -1, be: E | undefined, bg = 5; g.forEach((q, d) => { const e = add(q, s, d), z = gain([d, e]) + worth(s); if (z > bg) { bg = z; bd = d; be = e; } }); if (bd >= 0) { take(x.filter((y) => y !== s), [bd, be!]); hit = true; } }
    // 3 換日子
    for (const s of g.flat()) { if (slow()) break; const a = g.findIndex((q) => q.includes(s)), e0 = ev(g[a].filter((y) => y !== s), a); let bd = -1, be: E | undefined, bg = 5; g.forEach((q, d) => { if (d === a) return; const e = add(q, s, d), z = gain([a, e0], [d, e]); if (z > bg) { bg = z; bd = d; be = e; } }); if (bd >= 0) { take(x, [a, e0], [bd, be!]); hit = true; } }
    if (!full) continue;
    // 4 拿排不下的換掉一個排好的；5 兩天各換一個；6 空出一整天給樂園
    for (const s of [...x]) for (let d = 0; d < n && x.includes(s) && !slow(); d++) for (const y of g[d]) { if (y.must) continue; const e = add(g[d].filter((q) => q !== y), s, d); if (gain([d, e]) + worth(s) - worth(y) > 5) { take([...x.filter((q) => q !== s), y], [d, e]); hit = true; break; } }
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (const s of [...g[a]]) for (const y of [...g[b]]) { if (slow() || !g[a].includes(s) || !g[b].includes(y)) continue; const e = add(g[a].filter((q) => q !== s), y, a), f = add(g[b].filter((q) => q !== y), s, b); if (gain([a, e], [b, f]) > 5) { take(x, [a, e], [b, f]); hit = true; } }
    for (const s of g.flat().filter((q) => q.m >= FULL)) for (let d = 0; d < n; d++) { const a = g.findIndex((q) => q.includes(s)); if (a === d) continue; const off = g[d].filter((q) => !q.must), e = add(g[d].filter((q) => q.must), s, d), e0 = ev(g[a].filter((q) => q !== s), a); if (gain([a, e0], [d, e]) - off.reduce((q, y) => q + worth(y), 0) > 5) { take([...x, ...off], [a, e0], [d, e]); hit = true; } }
    for (const s of [...x].filter((q) => q.m >= 180)) for (let d = 0; d < n && x.includes(s); d++) { const keep = g[d].filter((q) => q.must), off = g[d].filter((q) => !q.must), e = add(keep, s, d); if (gain([d, e]) + worth(s) - off.reduce((q, y) => q + worth(y), 0) > 5) { take([...x.filter((q) => q !== s), ...off], [d, e]); hit = true; } }
  }
  if (full) g.forEach((q, d) => { const e = order(q, d, o); e.c = cost(e.l, d); if (e.c < v[d]) { g[d] = e.l; v[d] = e.c; } });
  if (air.length) g[n - 1].push(...air);
  return { g, x, c: v.reduce((a, b) => a + b, 0) + p + x.reduce((a, s) => a + worth(s), 0) };
}
/** 大城市以外的住宿區，附近看遠一點 */
const wide = (h: Pt) => !['東京', '大阪', '京都・奈良', '名古屋・飛驒'].includes(AREAS.find((x) => x.k === h.k)?.g ?? '東京');
/** 住的地方附近的景點，近的、必排的在前面 */
export function around(h: Pt, pool: Spot[]): Spot[] {
  const R = wide(h) ? 18 : 5, rank = (s: Spot) => km(h, s) - (s.p ? 8 : 0);
  return pool.filter((s) => !isAir(s) && !s.e && km(h, s) <= R).sort((a, b) => rank(a) - rank(b)).filter((s, i, a) => !a.slice(0, i).some((x) => twin(x, s)));
}
const SNOW = /^富士山(五合目)?$|花之都公園/, snowy = (s: Spot, o: Opt) => SNOW.test(s.n) && !!o.date && [11, 0, 1, 2, 3].includes(o.date.getMonth()); // 冬天封路或沒有花，不主動推薦
const twin = (a: Spot, b: Spot) => a.k === b.k || km(a, b) < 0.35; // 同一個地方換個名字
/** 第 d 天還塞得下的附近景點，順的在前面；at 是插在第幾個 */
export function spare(g: Spot[][], d: number, pool: Spot[], o: Opt): { s: Spot; l: Spot[]; c: number }[] {
  const q = g[d], used = g.flat(); if (q.some((s) => s.m >= FULL || isAir(s)) || q.length > 6) return [];
  const H = [from(o, d), to(o, d)].filter((h, i, a): h is Pt => !!h && a.indexOf(h) === i && !(isIn(o, d) && i === 0 && a[1] !== h)), r0 = run(q, d, o), c0 = r0.cost, len = new Map(r0.stops.map((t) => [t.s.k, t.end - t.at])); // 原本的景點不能被擠短
  if (!H.length) return []; const cand = [...new Set(H.flatMap((h) => around(h, pool)))].filter((s) => s.m < 240 && !snowy(s, o) && !(s.t && MAYBE[s.t]?.[wdOf(o, d) ?? 9]) && !(lateK(s) && H.every((h) => leg(h, s).t > 35)) && !used.some((x) => twin(x, s)));
  return cand.flatMap((s) => { let b: { s: Spot; l: Spot[]; c: number } | undefined; for (let i = 0; i <= q.length; i++) { const l = [...q.slice(0, i), s, ...q.slice(i)], x = run(l, d, o); if (!x.bad && x.stops.every((t) => t.end - t.at >= (len.get(t.s.k) ?? 0)) && (!b || x.cost - c0 < b.c)) b = { s, l, c: x.cost - c0 }; } return b && b.c < 330 ? [b] : []; }).sort((a, b) => a.c - (a.s.p ? 90 : 0) - b.c + (b.s.p ? 90 : 0));
}
/** 空半天以上的日子，補上附近的景點，排到下午五點左右 */
export function fill(g0: Spot[][], pool: Spot[], o: Opt): { g: Spot[][]; add: Spot[] } {
  const g = g0.map((q) => [...q]), add: Spot[] = [], end = (d: number) => { const x = run(g[d], d, o); return x.stops.length ? x.stops[x.stops.length - 1].end : (x.head[x.head.length - 1]?.end ?? 1440); };
  g.forEach((q, d) => {
    if (isOut(o, d) && q.length) return; const far = [from(o, d), to(o, d)].some((h) => h && wide(h)), room = () => (far && !isIn(o, d) ? g[d].length < 4 && g[d].reduce((n, s) => n + s.m, 0) < 420 : i ? end(d) < 990 : end(d) <= 930); let i = 0; // 住在河口湖、箱根這種地方，就是要玩附近，一天排到四個
    for (; i < 4 && room(); i++) { const e0 = Math.max(end(d), 1110), z = spare(g, d, pool.filter((s) => !add.some((x) => twin(x, s))), o).find((y) => { const x = run(y.l, d, o).stops; return x[x.length - 1].end <= e0; }); if (!z) break; g[d] = z.l; add.push(z.s); }
    if (i) { const l = order(g[d], d, o).l; if (!run(l, d, o).bad) g[d] = l; }
  });
  return { g, add };
}
/** 不選天數時，先估要幾天 */
function first(all: Spot[], o: Opt): Spot[][] {
  let r = make(all, 0, o); if (all.length > 60) return r;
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
/** 換地方住時，整體不順的地方要扣多少分 */
function fuss(g: Spot[][], o: Opt, caps: number[]) {
  let n = 0; const H = [...new Set(o.homes!)], dist = (s: Spot, i: number) => Math.min(km(from(o, i)!, s), km(to(o, i)!, s));
  g.forEach((q, i) => q.forEach((s) => {
    const b = dist(s, i); if (b > 18) g.slice(i + 1).forEach((p) => { if (p.some((x) => km(x, s) < 4)) n += 160; }); // 離住宿遠的同一個地方拆成兩天，等於多跑一趟
    if (b > 18 && b > Math.min(...H.map((h) => km(h, s))) + 15) n += 90; // 住在旁邊那幾天不去，換到遠的地方才跑回來
    if (s.b?.[0] === 'open' && (isMove(o, i) || isIn(o, i))) n += 200; // 樂園要玩一整天，不排在搬家或剛到的那天
  }));
  // 有半天可以玩卻空著，隔壁天又塞三個以上
  g.forEach((q, d) => { if (!q.length && caps[d] >= 150 && g.some((p, e) => p.length > 2 && (to(o, e)!.k === to(o, d)!.k || from(o, e)!.k === to(o, d)!.k))) n += 150; });
  return n;
}
/** 中途換地方住：天數固定＝晚數＋1。先把景點分給最近的住宿區，再一個一個搬到更順的那天 */
function makeStay(all: Spot[], o0: Opt): Spot[][] {
  CAR = !!o0.car; const n = o0.homes!.length + 1, o: Opt = { ...o0, n };
  const air = all.filter((s) => isAir(s)), sp = all.filter((s) => !isAir(s)), g: Spot[][] = Array.from({ length: n }, () => []);
  const caps = g.map((_, d) => capOf(d, o)), stays: { p: Pt; days: number[] }[] = [];
  g.forEach((_, d) => { const p = to(o, d)!, z = stays[stays.length - 1]; if (z?.p.k === p.k) z.days.push(d); else stays.push({ p, days: [d] }); });
  const own = stays.map(() => [] as Spot[]); sp.forEach((s) => { let b = 0; stays.forEach((x, i) => { if (km(x.p, s) < km(stays[b].p, s) - 0.01) b = i; }); own[b].push(s); });
  stays.forEach((x, i) => {
    if (!own[i].length) return; let D = x.days.filter((d) => caps[d] >= 100); if (!D.length) D = [x.days.reduce((a, b) => (caps[a] >= caps[b] ? a : b))];
    while (D.length > own[i].length) D.splice(D.indexOf(D.reduce((a, b) => (caps[a] <= caps[b] ? a : b))), 1);
    split(path(own[i]), D.map((d) => Math.max(60, caps[d])), { ...o, homes: undefined, home: x.p }).g.forEach((q, k) => { g[D[k]] = q; });
  });
  const val = (q: Spot[], d: number) => order(q, d, o).c + Math.max(0, load(q, o, d) - caps[d]) * 4 + (q.length && caps[d] < 60 ? 600 : 0), v = g.map(val);
  const pen = (g: Spot[][]) => fuss(g, o, caps);
  for (let r = 0; r < 4; r++) {
    let hit = false;
    for (const s of sp) {
      const a = g.findIndex((q) => q.includes(s)), rest = g[a].filter((x) => x !== s), rv = val(rest, a), p0 = pen(g); let bd = -1, bg = 8, bv = 0;
      g.forEach((q, d) => { if (d === a) return; const x = val([...q, s], d), gain = v[a] + v[d] - rv - x + p0 - pen(g.map((y, k) => (k === a ? rest : k === d ? [...q, s] : y))); if (gain > bg) { bg = gain; bd = d; bv = x; } });
      if (bd >= 0) { g[a] = rest; g[bd] = [...g[bd], s]; v[a] = rv; v[bd] = bv; hit = true; }
    }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { if (!g[i].length && !g[j].length) continue; const x = val(g[j], i), y = val(g[i], j); if (v[i] + v[j] - x - y + pen(g) - pen(g.map((z, k) => (k === i ? g[j] : k === j ? g[i] : z))) > 8) { [g[i], g[j]] = [g[j], g[i]]; v[i] = x; v[j] = y; hit = true; } }
    if (!hit) break;
  }
  const r = g.map((q, d) => order(q, d, o).l); r[n - 1].push(...air); return r;
}
/** 一組住法實際排起來有多順，越小越好 */
function score(all: Spot[], o0: Opt) { const o = { ...o0, n: o0.homes!.length + 1 }, f = fit(makeStay(all, o0), [], o, false); return { g: f.g, c: f.c + f.x.filter((s) => o0.homes!.some((h) => km(h, s) < 15)).length * 400 + f.g.reduce((n, q, d) => n + (isIn(o, d) || isOut(o, d) ? 0 : q.length ? Math.max(0, 900 - run(q, d, o).stops.at(-1)!.end) * 0.6 : 150), f.g.length * 170) + o0.homes!.slice(1).filter((p, i) => p.k !== o0.homes![i].k).length * 130 }; }
/** 幫忙挑每晚住哪一區：先粗估要住哪幾區、照什麼順序，再用真的排程微調晚數。days＝0 代表天數也一起決定 */
export function pick(all: Spot[], days: number, o0: Opt): Pt[] {
  CAR = !!o0.car; const sp = all.filter((s) => !isAir(s)), o: Opt = { ...o0, home: undefined, homes: undefined }; if (!sp.length || days === 1) return [];
  const near = (S: Pt[], s: Spot) => S.reduce((a, b) => (km(a, s) <= km(b, s) ? a : b)), plain = AREAS.filter((x) => !['usj', 'maihama'].includes(x.k)), hop = (p: Pt | undefined, q: Pt | undefined) => (p && q ? leg(p, q).t : 0);
  const memo = new Map<string, { c: number; r: Pt[]; w: number[] }>();
  const est = (S: Pt[]) => {
    const key = S.map((x) => x.k).sort().join(), hit = memo.get(key); if (hit) return hit;
    const own = S.map(() => [] as Spot[]); sp.forEach((s) => own[S.indexOf(near(S, s))].push(s)); let c = 0;
    const w = own.map((l, i) => { let t = 0; const seen: Spot[][] = []; l.forEach((s) => { t += s.m + 25; if (km(S[i], s) < 20) { c += km(S[i], s); return; } const z = seen.find((q) => q.some((x) => km(x, s) < 25)); if (z) z.push(s); else seen.push([s]); }); seen.forEach((q) => { const x = travel(Math.min(...q.map((y) => km(S[i], y)))) * 2; t += x; c += x * 1.5 + Math.max(0, x - 120) * 3; }); return t / 540; });
    c += S.length * 160 + S.filter((x) => (x as { on?: 1 }).on).length * 25 + S.filter((x) => ['nara', 'yokohama', 'otaru'].includes(x.k)).length * 60 + +S.some((x) => x.k === 'tennoji') * 160; // 奈良這幾個當天來回也可以
    let br: Pt[] = S, bl = 1e18;
    const go = (r: Pt[], rest: Pt[], len: number) => { if (len >= bl) return; if (!rest.length) { const z = len + hop(r[r.length - 1], o.out); if (z < bl) { bl = z; br = r; } return; } rest.forEach((x) => go([...r, x], rest.filter((y) => y !== x), len + hop(r.length ? r[r.length - 1] : o.inn, x))); };
    if (S.length <= 7) go([], S, 0); else { const left = [...S], r: Pt[] = []; let p = o.inn; bl = 0; while (left.length) { left.sort((a, b) => hop(p, a) - hop(p, b)); p = left.shift()!; r.push(p); } br = r; r.forEach((x, i) => { bl += i ? hop(r[i - 1], x) : hop(o.inn, x); }); bl += hop(p, o.out); }
    const v = { c: c + bl * 1.3, r: br, w: br.map((x) => w[S.indexOf(x)]) }; memo.set(key, v); return v;
  };
  let S = [...new Set(sp.map((s) => near(plain, s)))]; const N = days ? days - 1 : 13;
  for (let k = 0; k < 40; k++) {
    let bs = S, bc = S.length > N ? 1e17 : est(S).c; const tryS = (x: Pt[]) => { const c = est(x).c; if (c < bc - 1) { bc = c; bs = x; } };
    if (S.length > 1) S.forEach((x) => tryS(S.filter((y) => y !== x)));
    if (S.length <= N) S.forEach((x) => plain.forEach((y) => { if (!S.includes(y) && km(x, y) < 90) tryS(S.map((z) => (z === x ? y : z))); }));
    if (bs === S) break; S = bs;
  }
  const { r, w } = est(S); let nt = w.map((x) => Math.max(1, Math.round(x)));
  while (nt.reduce((a, b) => a + b) > N) { const i = nt.indexOf(Math.max(...nt)); if (nt[i] < 2) break; nt[i]--; }
  while (days && nt.reduce((a, b) => a + b) < N) { const i = w.map((x, k) => x / nt[k]).reduce((b, x, k, l) => (x > l[b] ? k : b), 0); nt[i]++; }
  // 再用真的排程比較：多住一晚、少住一晚、換一區、少住一區
  type Z = [Pt, number][]; const mk = (x: Z) => x.flatMap(([p, k]) => Array.from({ length: k }, () => p)), sum = (x: Z) => x.reduce((a, b) => a + b[1], 0), t0 = Date.now(), sc = new Map<string, number>();
  const val = (x: Z) => { const k = mk(x).map((p) => p.k).join(); let v = sc.get(k); if (v === undefined) { v = score(all, { ...o, homes: mk(x) }).c; sc.set(k, v); } return v; };
  const neat = (x: Z) => x.filter((y) => y[1] > 0).reduce((a: Z, [p, k]) => { const z = a[a.length - 1]; if (z?.[0] === p) z[1] += k; else a.push([p, k]); return a; }, []);
  let z: Z = r.map((p, i) => [p, nt[i]]); if (sp.length > 40) return mk(z);
  for (let k = 0, c = val(z); k < 10 && Date.now() - t0 < 4000; k++) {
    const T: Z[] = [], cp = () => z.map(([p, n]) => [p, n] as [Pt, number]);
    z.forEach((_, i) => {
      if (!days) { if (sum(z) < 13) { const x = cp(); x[i][1]++; T.push(x); } if (sum(z) > 1) { const x = cp(); x[i][1]--; T.push(x); } }
      z.forEach((_, j) => { if (i !== j) { const x = cp(); x[i][1]--; x[j][1]++; T.push(x); if (z[i][1] > 1 && z.length > 2) { const y = cp(); y[j][1] += y[i][1]; y[i][1] = 0; T.push(y); } } });
      if (i) { const x = cp(); [x[i], x[i - 1]] = [x[i - 1], x[i]]; T.push(x); }
      plain.filter((p) => !z.some((y) => y[0] === p) && km(p, z[i][0]) < 60 && sp.some((s) => km(s, p) < 12)).forEach((p) => { const x = cp(); x[i][0] = p; T.push(x); });
    });
    let b = z; for (const x of T) { if (Date.now() - t0 > 4000) break; const y = neat(x), v = val(y); if (v < c - 5) { c = v; b = y; } } if (b === z) break; z = b;
  }
  return mk(z);
}
export const hm = (t: number) => `${Math.floor(t / 60) % 24}:${String(Math.round(t % 60)).padStart(2, '0')}`;
export const dur = (m: number) => (m < 60 ? `${m} 分` : m % 60 ? `${Math.floor(m / 60)} 小時 ${m % 60} 分` : `${m / 60} 小時`);
