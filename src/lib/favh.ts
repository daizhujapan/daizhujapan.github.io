/** 收藏的飯店，存在瀏覽器裡。i 編號 n 店名 r 參考價 a 緯度 o 經度 P 縣 */
export interface Fav { i: string; n: string; r?: number; a?: number; o?: number; P: string }
const K = 'jp-hotels';
export function getFav(): Fav[] { try { const v = JSON.parse(localStorage.getItem(K) ?? '[]'); return Array.isArray(v) ? v.filter((x) => x && typeof x.i === 'string') : []; } catch { return []; } }
export function setFav(v: Fav[]) { try { localStorage.setItem(K, JSON.stringify(v)); } catch {} document.dispatchEvent(new Event('want')); }
export function toggleFav(f: Fav): boolean { const v = getFav(), on = v.some((x) => x.i === f.i); setFav(on ? v.filter((x) => x.i !== f.i) : [...v, f]); return !on; }
