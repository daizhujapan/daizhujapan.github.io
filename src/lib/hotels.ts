/** 東京連鎖商務飯店（src/data/hotels.json，2026-12-24 從各家官網整理）。n 店名 j 日文名 c 連鎖 g 分區 s 地區 p 停車（y 有 c 合作 n 沒有 d 只有身障車位 空＝官網沒寫）f 停車費 q 車位 d 說明 t 電話 u 官網 x 停業說明 */
import raw from '../data/hotels.json';
export interface Hotel { n: string; j: string; c: string; g: string; s: string; p?: 'y' | 'c' | 'n' | 'd'; f?: string; q?: string; d?: string; t: string; u: string; z: string; a: string; la: number; lo: number; x?: string }
export const hotels = raw as Hotel[];
/** 分區［代號（跟東京地圖一樣）, 名稱, Trip.com 連結用的地名］ */
export const HG: [string, string, [string, string][]][] = [
  ['ueno', '上野・谷根千', [['ueno', '上野']]], ['asakusa', '淺草・晴空塔', [['asakusa', '淺草']]], ['akihabara', '秋葉原・神田', [['akihabara', '秋葉原']]], ['ginza', '東京車站・銀座', [['tokyo', '東京車站・銀座']]],
  ['shinjuku', '新宿・池袋', [['shinjuku', '新宿'], ['ikebukuro', '池袋']]], ['shibuya', '澀谷・原宿', [['shibuya', '澀谷']]], ['roppongi', '六本木・麻布', [['roppongi', '六本木']]], ['odaiba', '台場・豐洲', [['ariake', '台場・有明']]],
  ['shinagawa', '品川・蒲田・羽田', [['shinagawa', '品川'], ['kamata', '蒲田']]], ['east', '東京東側（錦糸町・葛西）', [['kinshicho', '錦糸町']]], ['north', '東京北側（赤羽・王子）', [['akabane', '赤羽']]], ['west', '東京西部', [['tachikawa', '立川']]],
];
export const inArea = (g: string) => hotels.filter((h) => h.g === g).length;
export const PARK = { y: '有', c: '有，合作停車場', n: '沒有', d: '只有身障車位' };
/** 停車說明一句話 */
export const parking = (h: Hotel) => (h.p ? [PARK[h.p], h.q && /^\d/.test(h.q) ? `${h.q} 個車位` : h.q ? `${h.q} 個車位` : '', h.f, h.d].filter(Boolean).join('，') : '官網沒寫，開車去要先打電話問');
