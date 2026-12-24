/** 台灣和日本之間的直飛航班（public/flights.json，交通部 TDX）。一筆＝班號 起 訖 起飛 抵達 哪幾天飛（十六進位，一位元一天） */
export interface Table { d: string; n: number; f: string[] }
export interface Flight { no: string; from: string; to: string; dep: string; arr: string; next: boolean; air: string; prev?: boolean }
export const TW: [string, string][] = [['TPE', '桃園'], ['TSA', '台北松山'], ['KHH', '高雄'], ['RMQ', '台中'], ['TNN', '台南']];
export const AIRLINE: Record<string, string> = { '7G': '星悅航空', AK: '亞洲航空', BR: '長榮', CI: '華航', CX: '國泰', FD: '泰國亞航', GK: '捷星日本', IT: '台灣虎航', JL: '日本航空', JX: '星宇', MM: '樂桃', NH: '全日空', NU: '日本越洋', SL: '泰國獅航', TR: '酷航', UA: '聯合航空', VZ: '泰國越捷', ZG: 'ZIPAIR' };
const DAY = 864e5, utc = (s: string) => Date.parse(`${s}T00:00:00Z`);
const c = (t: string) => `${+t.slice(0, 2)}:${t.slice(2, 4)}`;
const on = (hex: string, i: number) => i >= 0 && i < hex.length * 4 && !!((parseInt(hex[i >> 2], 16) >> (3 - (i & 3))) & 1);
export const shift = (d: string, n: number) => new Date(utc(d) + n * DAY).toISOString().slice(0, 10);
/** 那一天有飛的班次，照起飛時間排。land＝那天抵達的（前一晚起飛、半夜到的也算） */
export function fly(t: Table, from: string, to: string, date: string, land = false): Flight[] {
  const i = Math.round((utc(date) - utc(t.d)) / DAY), o: Flight[] = [];
  for (const x of t.f) {
    const [no, a, b, dep, arr, m] = x.split(' '); if (a !== from || b !== to) continue; const next = arr.includes('+');
    if (on(m, land && next ? i - 1 : i)) o.push({ no, from: a, to: b, dep: c(dep), arr: c(arr), next, air: AIRLINE[no.slice(0, 2)] ?? no.slice(0, 2), prev: land && next });
  }
  return o.sort((x, y) => +y.prev! - +x.prev! || x.dep.padStart(5, '0').localeCompare(y.dep.padStart(5, '0')));
}
/** 這條航線最近哪一天有飛；last＝班表公布到哪一天 */
export function near(t: Table, from: string, to: string, date: string): { day?: string; last?: string } {
  const i = Math.round((utc(date) - utc(t.d)) / DAY), days = new Set<number>(); t.f.forEach((x) => { const [, a, b, , , m] = x.split(' '); if (a === from && b === to) for (let k = 0; k < t.n; k++) if (on(m, k)) days.add(k); });
  if (!days.size) return {}; const l = [...days], z = l.reduce((p, q) => (Math.abs(q - i) < Math.abs(p - i) || (Math.abs(q - i) === Math.abs(p - i) && q > p) ? q : p)); return { day: shift(t.d, z), last: shift(t.d, Math.max(...l)) };
}
export const wd = (d: string) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}（${'日一二三四五六'[new Date(utc(d)).getUTCDay()]}）`;
export const say = (f: Flight) => `${f.no} ${f.air}　${f.prev ? '前一晚 ' : ''}${f.dep} 飛，${f.next && !f.prev ? '隔天 ' : ''}${f.arr} 到`;
