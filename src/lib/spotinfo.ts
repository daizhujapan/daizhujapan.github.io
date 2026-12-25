/** 門票、營業時間的寫法，地圖頁和東京 100 頁共用 */
export interface Info { id: number; adult: string; child: string; group: string; h: string[]; note: string; park: string; fee: string; tel: string }
const D = '一二三四五六日';
export const tidy = (x: string) => x.replace(/円/g, '日圓').replace(/金額待查/g, '金額還沒查到').replace(/待查/g, '還沒查到');
/** 大人小孩同價只寫一個價錢；不同價就分開寫；有團體價再加團體 */
export function ticket(s: Pick<Info, 'adult' | 'child' | 'group'>, all = false): [string, string][] {
  const a = tidy(s.adult), c = tidy(s.child), rows: [string, string][] = [];
  if (a === c) rows.push(['', a]);
  else if (c.endsWith(' ' + a)) rows.push(['', `${a}（${c.slice(0, -a.length - 1)}）`]);
  else rows.push(['大人', a], ['小孩', c]);
  if (/\d|九折|團體方案|沒有團體|只受理/.test(s.group) || (all && s.group !== '—')) rows.push(['團體', tidy(s.group)]);
  return rows;
}
/** 備註裡給我們自己看的話（座標、街區型）不顯示 */
export const clean = (x: string) => x.split(/(?<=[；。])/).filter((y) => !/座標|街區型景點|地址為|^電話是/.test(y)).join('').replace(/[；。]$/, '');
export const isOff = (x: string) => /公休|店休/.test(x);
/** 哪幾天沒開（0＝週一） */
export const offDays = (h: string[]) => h.flatMap((x, i) => (isOff(x) ? [i] : []));
function days(ds: number[]) {
  if (ds.length === 7) return '每天';
  const o: string[] = [];
  for (let i = 0; i < ds.length; i++) {
    let j = i; while (ds[j + 1] === ds[j] + 1) j++;
    if (j - i >= 2) { o.push(`週${D[ds[i]]}到週${D[ds[j]]}`); i = j; } else o.push(`週${D[ds[i]]}`);
  }
  return o.join('、');
}
/** 同樣時間的日子併成一行，公休放最後 */
export function hours(h: string[]): { d: string; t: string; off: boolean }[] {
  const g = new Map<string, number[]>();
  h.forEach((x, i) => g.set(x, [...(g.get(x) ?? []), i]));
  return [...g].map(([x, ds]) => ({ d: x === '還沒查到' ? '' : days(ds), t: tidy(x), off: isOff(x) })).sort((a, b) => +a.off - +b.off);
}
/** 不是每週都休，但那天要小心的 */
export const MAYBE: Record<number, Record<number, string>> = { 41: { 0: '北展望室第 2、4 個週一休', 1: '南展望室第 1、3 個週二休' }, 21: { 2: '部分週三多數店休' }, 250: { 1: '12–3 月的週二休' }, 246: { 1: '1–2 月的週二休', 2: '1–2 月、6 月的週三休' },
  384: { 1: '第 2、4 個週二休' }, 504: { 2: '第 1、3 個週三休' }, 516: { 2: '第 2、4 個週三休，暑假不休' }, 643: { 0: '第 4 個週一休' }, 741: { 6: '第 4 個週日休' }, 595: { 2: '第 3 個週三休' }, 511: { 3: '總湯第 4 個週四休' }, 572: { 0: '3、6、9、12 月第 2 個週一休' }, 422: { 3: '冬天週四休' }, 562: { 1: '週二大多休館' }, 901: { 1: '週二常休館', 2: '週三常休館' }, 1115: { 2: '12–3 月多半週三休' }, 1117: { 1: '南館第 4 個週二休' }, 1118: { 1: '12/1–3/15 的週二休' }, 570: { 2: '2、6、9、12 月第 2 個週三休' } };
/** 停車：有沒有＋多少錢，一句話 */
export function parking(s: Pick<Info, 'park' | 'fee'>) {
  const p = s.park === '—' ? '' : tidy(s.park), f = ['—', '待查', '依各停車場', ''].includes(s.fee) || s.fee === s.park ? '' : tidy(s.fee);
  return [p, f].filter(Boolean).join('，') || '還沒查到';
}
