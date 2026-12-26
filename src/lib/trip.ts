/** Trip.com 聯盟連結。規定：連結要由聯盟平台產生，產生後不能改（日期也不能自己加），所以每一條的編號都存在 src/data/trip.json */
import ids from '../data/trip.json';
import { AREAS } from './stay';
const D = ids as Record<string, string>, tag = (k: string) => `&Allianceid=5591209&SID=128077874&trip_sub1=${k}&trip_sub3=${D[k]}`, e = encodeURIComponent;
const CITY: Record<string, string> = { hnd: 'tyo', nrt: 'tyo', kix: 'osa', ukb: 'osa', cts: 'spk', tsa: 'tpe' };
/** 住宿區以外、只給飯店頁用的東京分區 */
const MORE = [['akihabara', '秋葉原', 35.6984, 139.7731], ['roppongi', '六本木', 35.6628, 139.7314], ['ariake', '台場・有明', 35.6327, 139.7885], ['kinshicho', '錦糸町', 35.6968, 139.8144], ['akabane', '赤羽', 35.7776, 139.7209], ['kamata', '蒲田', 35.5625, 139.716], ['tachikawa', '立川', 35.698, 139.4137]].map(([k, n, a, o]) => ({ k, n, a, o }) as { k: string; n: string; a: number; o: number });
export const hotel = (k: string) => { const x = [...AREAS, ...MORE].find((a) => a.k === k)!, n = e(x.n.replace(/（.*/, '')), id = `hotel_${k}`; return D[id] ? `https://tw.trip.com/hotels/list?countryId=78&destName=${n}&searchWord=${n}&searchType=LM&searchValue=${e(`13|0*13*${x.a}|${x.o}|`)}${n}${e('|0|1*1')}&crn=1&adult=2&curr=TWD&locale=zh-TW${tag(id)}` : undefined; };
/** 飯店附近的住宿區連結：8 公里內最近的一區 */
export const nearHotel = (a?: number, o?: number) => { if (!a || !o) return; const d = (x: { a: number; o: number }) => Math.hypot((x.a - a) * 111, (x.o - o) * 91), z = [...AREAS, ...MORE].reduce((p, q) => (d(p) <= d(q) ? p : q)), u = d(z) < 8 ? hotel(z.k) : undefined; return u ? { u, n: z.n.replace(/（.*/, '') } : undefined; };
/** 帶日期的機票搜尋頁：推廣連結規定不能自己加日期，所以這一條沒有分潤編號。back 留空＝單程 */
export const airOn = (t: string, j: string, go: string, back: string, n = 1) => { const a = t.toLowerCase(), b = j.toLowerCase(); return `https://tw.trip.com/flights/showfarefirst?dcity=${CITY[a] ?? a}&acity=${CITY[b] ?? b}&dairport=${a}&aairport=${b}&ddate=${go}${back ? `&rdate=${back}&triptype=rt` : '&triptype=ow'}&class=y&quantity=${n}&locale=zh-TW&curr=TWD`; };
/** 來回機票：t 台灣機場、j 日本機場（三碼） */
export const air = (t: string, j: string) => { const a = t.toLowerCase(), b = j.toLowerCase(), id = `air_${a}_${b}`; return D[id] ? `https://tw.trip.com/flights/showfarefirst?dcity=${CITY[a] ?? a}&acity=${CITY[b] ?? b}&dairport=${a}&aairport=${b}&triptype=rt&class=y&quantity=1&locale=zh-TW&curr=TWD${tag(id)}` : undefined; };
