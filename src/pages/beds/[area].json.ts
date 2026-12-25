/** 住宿區附近的飯店，排行程挑飯店用：［編號, 店名, 參考價, 緯度, 經度, 走幾分鐘, 車站, 類型, 縣］ */
import { NEAR, hotels, info } from '../../lib/hotels';
const M = new Map(hotels.map((h) => [h.id, h]));
export function getStaticPaths() { return Object.keys(NEAR).map((area) => ({ params: { area } })); }
export function GET({ params }: { params: { area: string } }) {
  const l = NEAR[params.area].ids.map((id) => M.get(id)!).filter((h) => !/停業中|休館中|尚未營業/.test(h.x ?? '')).map((h) => { const x = info(h); return [h.id, h.n.replace(/ 源泉名：.*/, ''), h.r ?? 0, h.la, h.lo, x.min ?? 0, x.st ?? x.pl ?? '', h.k, h.P]; });
  return new Response(JSON.stringify(l), { headers: { 'content-type': 'application/json' } });
}
