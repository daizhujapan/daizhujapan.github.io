/** 日本飯店（src/data/hotels.json，2026-12-25 從「飯店資料庫」表格轉出）。
 * id 網頁錨點 n 店名 j 日文名 c 連鎖 k 類型（c 連鎖 o 溫泉旅館 s 獨立或小型品牌）P 都道府縣代號 g 分區（東京是代號，其他是市區町村）s 東京住宿地區或溫泉地
 * p 停車（y 有 c 合作 n 沒有 d 只有身障車位 空＝沒寫）f 停車費 q 車位 d 說明 t 電話 tn 電話備註 u 官網 b Jalan 頁 a 地址 x 營業狀況 y 稱號 i 介紹 v 住客評價重點 r 參考價格（兩人一晚最低，日圓） */
import raw from '../data/hotels.json';
import { AREAS } from './stay';
export interface Hotel { id: string; n: string; j: string; c?: string; k: 'c' | 'o' | 's'; P: string; g: string; s?: string; p?: 'y' | 'c' | 'n' | 'd'; f?: string; q?: string; d?: string; t: string; tn?: string; u?: string; b?: string; a: string; la?: number; lo?: number; x?: string; y?: string[]; i?: string; v?: string; r?: number }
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

/** 卡片用：從介紹拆出車站、步行分鐘、設備、評價。i 裡面只剩別的地方沒寫到的句子 */
export interface Info { st?: string; min?: number; in5?: boolean; pl?: string; rm?: string; am: string[]; up?: string; down?: string; even?: string; i: string; f: string }
const AM: [string, RegExp][] = [['溫泉', /有溫泉|天然溫泉/], ['大浴場', /大浴場/], ['露天風呂', /露天/], ['包場風呂', /包場風呂/], ['早餐免費', /早餐免費/], ['室內泳池', /室內泳池/], ['有接送', /有接送/]];
const PLAIN = /^(離.+站走路.+分鐘內?|最近的車站是.+站|車站走路.+內|.{1,14}溫泉的(旅館|飯店)|\d+ 間房|停車免費|早餐免費|(也)?有(收費停車場|合作停車場|停車場|溫泉|天然溫泉|大浴場|溫泉大浴場|露天風呂|包場風呂|室內泳池|接送)|沒有停車場|住客最稱讚.+|.+(相對弱|稍低)一點|住客對每一項的評價.+|都不錯)$/;
export function info(h: Hotel): Info {
  const t = h.i ?? '', a = t.match(/離([^，。]+?站)走路(?:約 )?(\d+) 分鐘(內)?/), b = t.match(/最近的車站是([^，。]+?站)/), c = /車站走路 5 分鐘內/.test(t), v = h.v ?? '';
  const am = AM.filter(([n, r]) => r.test(t) || (n === '溫泉' && h.k === 'o')).map(([n]) => n), min = a ? +a[2] : c ? 5 : undefined, free = h.f === '免費' || /停車免費/.test(t);
  return {
    st: a?.[1] ?? b?.[1], min, in5: !!a?.[3] || (!a && c) || undefined, pl: t.match(/^([^，。]{1,12}溫泉)的(?:旅館|飯店)/)?.[1], rm: t.match(/(\d+) 間房/)?.[1], am,
    up: v.match(/最受好評：([^；]+)/)?.[1], down: v.match(/(?:相對較弱|稍低一點)：([^；]+)/)?.[1], even: /平均/.test(v) ? v : undefined,
    i: t.split('。').filter((x) => x && x.split('，').some((y) => !PLAIN.test(y.trim()))).join('。').replace(/([^。])$/, '$1。'),
    f: [min !== undefined && min <= 5 && 'w', am.includes('溫泉') && 'o', am.includes('大浴場') && 'b', am.includes('早餐免費') && 'm', free && 'f', (h.p === 'y' || h.p === 'c') && 'p', am.includes('有接送') && 's'].filter(Boolean).join(''),
  };
}
/** 條件［代號, 名稱, 圖案］，網址用 #f=代號 */
export const WANT: [string, string, string][] = [['w', '車站走 5 分鐘內', 'train'], ['o', '有溫泉', 'onsen'], ['b', '有大浴場', 'wave'], ['m', '早餐免費', 'onigiri'], ['f', '停車免費', 'P'], ['s', '有接送', 'bus']];
/** 縣的代表照片（public/photos/ 的編號） */
export const PIC: Record<string, number> = { tokyo: 24, kanagawa: 75, chiba: 231, saitama: 238, tochigi: 90, gunma: 260, ibaraki: 895, osaka: 341, kyoto: 303, hyogo: 389, nara: 373, wakayama: 413, shiga: 406, mie: 420, aichi: 460, shizuoka: 902, yamanashi: 82, nagano: 480, gifu: 471, niigata: 498, toyama: 499, ishikawa: 508, fukui: 515, hokkaido: 722, aomori: 638, iwate: 661, miyagi: 680, akita: 651, yamagata: 667, fukushima: 684, fukuoka: 582, oita: 616, kumamoto: 609, nagasaki: 600, saga: 1055, miyazaki: 624, kagoshima: 630, okinawa: 1108, hiroshima: 523, okayama: 531, yamaguchi: 551, shimane: 544, tottori: 536, kagawa: 557, ehime: 564, tokushima: 572, kochi: 576 };
/** 接送的小巴士，地圖圖案裡沒有 */
export const BUS = '<symbol id="i-bus" viewBox="-3 -3 106 106"><g stroke="#14223f" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><rect x="8" y="20" width="84" height="56" rx="12" fill="#ffcd2e"/><path d="M18 32h64v18H18z" fill="#cfe8f5"/><path d="M50 32v18" fill="none"/><circle cx="28" cy="78" r="9" fill="#fff"/><circle cx="72" cy="78" r="9" fill="#fff"/></g><g fill="#14223f"><circle cx="40" cy="59" r="3"/><circle cx="60" cy="59" r="3"/></g><path d="M46 63q4 4 8 0" fill="none" stroke="#14223f" stroke-width="3" stroke-linecap="round"/></symbol>';
export const TPIC: Record<string, number> = { ueno: 7, asakusa: 1, akihabara: 14, ginza: 18, shinjuku: 866, shibuya: 30, roppongi: 438, odaiba: 46, shinagawa: 440, east: 858, west: 872 };
