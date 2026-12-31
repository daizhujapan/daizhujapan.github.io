import raw from '../data/map.json';
/** x,y：小分區圖上的位置；u,v：大分區圖上的位置；a：講到這裡的文章 [slug, 短名, 第幾段] */
export interface Place { id: string; m: number; lat: number; lng: number; name: string; s: string; i: string; ja?: string; x: number; y: number; u: number; v: number; t?: number; adult?: string; d3?: string; a?: [string, string, number?][]; q?: [string, string][] }
/** 隔壁的縣或小分區：d 外形、n 名字、u 網址（/map/ 後面）、p 可以放名字的位置 [x, y, 離邊界多遠]、j 緊鄰 */
export interface Near { d: string; n: string; u: string; p: [number, number, number][]; j?: 1 }
export interface Extra { name: string; id: string; title: string; a: [string, string] | null }
export interface Area { id: string; name: string; icon: string; d: string; c: [number, number]; n: number; h: number; map: string; near: Near[]; focus: [number, number, number, number] | null; extra: Extra[]; places: Place[] }
export interface Region { id: string; name: string; icon: string; color: string; say: string; h: number; ctx: Near[]; extra: Extra[]; areas: Area[]; n: number; tokyo: { d: string; c: [number, number] } | null }
export const map = raw as unknown as { regions: Region[]; japan: { w: number; h: number; shapes: Record<string, string> }; icons: Record<string, string> };
/** 分區顏色：米白、靛藍、朱紅這一組低彩度的和風色 */
const WA: Record<string, string> = { hokkaido: '#9fb0c2', tohoku: '#d9c39a', tokyo: '#e3b3a6', kanto: '#cdb487', chubu: '#8fa4b9', kansai: '#d3a48c', chushikoku: '#aab6a2', kyushu: '#c9b79f', okinawa: '#a3b8c0' };
map.regions.forEach((r) => { r.color = WA[r.id] ?? r.color; });
/** 小圖案：拿掉笑臉和腮紅（動物留眼睛），顏色調成跟地圖一樣淡，線用靛藍 */
const EYES = new Set('penguin bear akita akabeko dino monkey tanuki fox deer fugu fish whaleshark turtle cat shisa squid snowman buddha bird'.split(' '));
const FACE = /(<circle [^>]*\/>)<ellipse [^>]*fill="#ff7f7f"[^>]*\/>(<circle [^>]*\/>)<ellipse [^>]*fill="#ff7f7f"[^>]*\/>(<path [^>]*fill="none"[^>]*\/>)?/g;
function calm(hex: string) {
  if (hex === '#14223f') return '#22385c';
  const c = [1, 3, 5].map((p) => parseInt(hex.length === 4 ? hex[(p + 1) / 2].repeat(2) : hex.slice(p, p + 2), 16)), g = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  return '#' + c.map((v, i) => Math.round((g + (v - g) * 0.55) * 0.88 + [245, 240, 228][i] * 0.12).toString(16).padStart(2, '0')).join('');
}
for (const k in map.icons) map.icons[k] = map.icons[k].replace(FACE, (_, a, b) => (EYES.has(k) ? a + b : '')).replace(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/g, calm);
export const { regions, icons, japan } = map;
export const total = regions.reduce((n, r) => n + r.n, 0);
/** 同一區的小地圖用深淺不同的顏色，相鄰的地方才分得開 */
export function tint(hex: string, i: number) {
  const k = [0, 0.3, 0.14, 0.42][i % 4];
  return '#' + [1, 3, 5].map((p) => { const v = parseInt(hex.slice(p, p + 2), 16); return Math.round(v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('');
}
/** 圖案只放一份，地圖上每個景點用 <use> 引用 */
export const sprite = (ids: string[]) => [...new Set(ids)].map((i) => `<symbol id="i-${i}" viewBox="-3 -3 106 106">${icons[i]}</symbol>`).join('');
