/** 日本飯店（src/data/hotels.json，2026-12-25 從「飯店資料庫」表格轉出）。
 * id 網頁錨點 n 店名 j 日文名 c 連鎖 k 類型（c 連鎖 o 溫泉旅館 s 獨立或小型品牌）P 都道府縣代號 g 分區（東京是代號，其他是市區町村）s 東京住宿地區或溫泉地
 * p 停車（y 有 c 合作 n 沒有 d 只有身障車位 空＝沒寫）f 停車費 q 車位 d 說明 t 電話 tn 電話備註 u 官網 b Jalan 頁 a 地址 x 營業狀況 y 稱號 i 介紹 v 住客評價重點 */
import raw from '../data/hotels.json';
import { AREAS } from './stay';
export interface Hotel { id: string; n: string; j: string; c?: string; k: 'c' | 'o' | 's'; P: string; g: string; s?: string; p?: 'y' | 'c' | 'n' | 'd'; f?: string; q?: string; d?: string; t: string; tn?: string; u?: string; b?: string; a: string; la?: number; lo?: number; x?: string; y?: string[]; i?: string; v?: string }
export const hotels = raw as Hotel[];
/** 都道府縣［代號, 名稱］，順序跟 public/hotels.json 的編號一樣，不要改 */
export const PREFS: [string, string][] = '北海道 青森縣 岩手縣 宮城縣 秋田縣 山形縣 福島縣 茨城縣 栃木縣 群馬縣 埼玉縣 千葉縣 神奈川縣 新潟縣 富山縣 石川縣 福井縣 山梨縣 長野縣 岐阜縣 靜岡縣 愛知縣 三重縣 滋賀縣 京都府 大阪府 兵庫縣 奈良縣 和歌山縣 鳥取縣 島根縣 岡山縣 廣島縣 山口縣 德島縣 香川縣 愛媛縣 高知縣 福岡縣 佐賀縣 長崎縣 熊本縣 大分縣 宮崎縣 鹿兒島縣 沖繩縣 東京都'.split(' ').map((n, i) => ['hokkaido aomori iwate miyagi akita yamagata fukushima ibaraki tochigi gunma saitama chiba kanagawa niigata toyama ishikawa fukui yamanashi nagano gifu shizuoka aichi mie shiga kyoto osaka hyogo nara wakayama tottori shimane okayama hiroshima yamaguchi tokushima kagawa ehime kochi fukuoka saga nagasaki kumamoto oita miyazaki kagoshima okinawa tokyo'.split(' ')[i], n]);
export const prefName = Object.fromEntries(PREFS) as Record<string, string>;
/** 首頁的大區，照觀眾常去的順序 */
export const BIG: [string, string][] = [['東京和關東', 'tokyo kanagawa chiba saitama tochigi gunma ibaraki'], ['近畿（大阪、京都）', 'osaka kyoto hyogo nara wakayama shiga mie'], ['中部・北陸', 'aichi shizuoka yamanashi nagano gifu niigata toyama ishikawa fukui'], ['北海道・東北', 'hokkaido aomori iwate miyagi akita yamagata fukushima'], ['九州・沖繩', 'fukuoka oita kumamoto nagasaki saga miyazaki kagoshima okinawa'], ['中國・四國', 'hiroshima okayama yamaguchi shimane tottori kagawa ehime tokushima kochi']];
/** 東京分區［代號（跟東京地圖一樣）, 名稱, Trip.com 連結用的地名］ */
export const HG: [string, string, [string, string][]][] = [
  ['ueno', '上野・谷根千', [['ueno', '上野']]], ['asakusa', '淺草・晴空塔', [['asakusa', '淺草']]], ['akihabara', '秋葉原・神田', [['akihabara', '秋葉原']]], ['ginza', '東京車站・銀座', [['tokyo', '東京車站・銀座']]],
  ['shinjuku', '新宿・池袋', [['shinjuku', '新宿'], ['ikebukuro', '池袋']]], ['shibuya', '澀谷・原宿', [['shibuya', '澀谷']]], ['roppongi', '六本木・麻布', [['roppongi', '六本木']]], ['odaiba', '台場・豐洲', [['ariake', '台場・有明']]],
  ['shinagawa', '品川・蒲田・羽田', [['shinagawa', '品川'], ['kamata', '蒲田']]], ['east', '東京東側（錦糸町・葛西）', [['kinshicho', '錦糸町']]], ['north', '東京北側（赤羽・王子）', [['akabane', '赤羽']]], ['west', '東京西部', [['tachikawa', '立川']]],
];
export const inPref = (P: string) => hotels.filter((h) => h.P === P);
export const inArea = (g: string) => hotels.filter((h) => h.P === 'tokyo' && h.g === g).length;
export interface Group { id: string; n: string; l: Hotel[]; trip?: [string, string][] }
/** 一個縣分組：東京照地圖分區，其他照市區町村，飯店多的排前面 */
export function groups(P: string): Group[] {
  const l = inPref(P);
  if (P === 'tokyo') return HG.map(([id, n, trip]) => { const x = l.filter((h) => h.g === id), s = [...new Set(x.map((h) => h.s))].map((a) => x.filter((h) => h.s === a)).sort((a, b) => b.length - a.length); return { id, n, trip, l: s.flat() }; });
  return [...new Set(l.map((h) => h.g))].map((n) => l.filter((h) => h.g === n)).sort((a, b) => b.length - a.length).map((x, i) => ({ id: `c${i + 1}`, n: x[0].g, l: x }));
}
/** 住宿區附近的飯店：先找 2 公里內，沒有就 5、10 公里；只算同一個縣 */
const km = (a: { a: number; o: number }, h: Hotel) => Math.hypot((a.a - h.la!) * 111, (a.o - h.lo!) * 111 * Math.cos((a.a * Math.PI) / 180));
export const NEAR = Object.fromEntries(AREAS.map((a) => {
  const d = hotels.filter((h) => h.la).map((h) => [km(a, h), h] as const).sort((x, y) => x[0] - y[0]), P = d[0][1].P, own = a.k === 'koyasan' ? 'wakayama' : a.k === 'maihama' ? 'chiba' : P;
  const r = [2, 5, 10].find((R) => d.some(([x, h]) => x <= R && h.P === P)), ids = r ? d.filter(([x, h]) => x <= r && h.P === P).map(([, h]) => h.id) : [];
  return [a.k, { n: a.n, own, P, r, ids }];
})) as Record<string, { n: string; own: string; P: string; r?: number; ids: string[] }>;
export const PARK = { y: '有', c: '有，合作停車場', n: '沒有', d: '只有身障車位' };
/** 停車說明一句話 */
export const parking = (h: Hotel) => (h.p ? [PARK[h.p], h.q && h.p !== 'd' && `${h.q} 個車位`, h.f, h.d].filter(Boolean).join('，') : '網頁沒寫，開車去要先打電話問');
/** 篩選用的標籤 */
export const marks = (h: Hotel) => [h.k === 'o' && '溫泉旅館', h.k === 's' && '獨立飯店', h.c, ...(h.y ?? []).map((t) => (t.startsWith('百選') ? '百選旅館' : t.startsWith('五星') ? '五星之宿' : '')), h.y?.includes('五星之宿白金') && '五星之宿白金'].filter(Boolean) as string[];
