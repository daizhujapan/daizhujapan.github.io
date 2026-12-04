// 首頁「3D 日本地圖」導流區塊用的平面剪影：建置時把 public/japan-prefectures.json 轉成 SVG path
import fs from 'node:fs';
import path from 'node:path';

const LNG0 = 137.5, LAT0 = 36, KX = Math.cos((LAT0 * Math.PI) / 180), S = 22;
const X = (lng: number) => Math.round((lng - LNG0) * KX * S);
const Y = (lat: number) => Math.round(-(lat - LAT0) * S);
// 只畫本州周邊（沖繩、小笠原太遠，裁掉）
const inView = (lng: number, lat: number) => lng > 128.6 && lng < 146 && lat > 30.8 && lat < 45.7;

export function japanSvg(spots: { lat?: number; lng?: number; video?: string }[]) {
  const geo = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/japan-prefectures.json'), 'utf8'));
  let d = '';
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of geo.features) {
    for (const poly of f.geometry.coordinates) {
      for (const ring of poly) {
        if (!ring.some(([lng, lat]: number[]) => inView(lng, lat))) continue;
        const pts: [number, number][] = [];
        for (const [lng, lat] of ring) {
          const p: [number, number] = [X(lng), Y(lat)];
          const last = pts[pts.length - 1];
          if (!last || last[0] !== p[0] || last[1] !== p[1]) pts.push(p);
        }
        if (pts.length < 4) continue;
        for (const [x, y] of pts) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
        d += 'M' + pts.map(([x, y]) => `${x} ${y}`).join('L') + 'Z';
      }
    }
  }
  const pad = 12;
  const pins = spots
    .filter((s) => typeof s.lat === 'number' && typeof s.lng === 'number' && inView(s.lng!, s.lat!))
    .map((s) => ({ x: X(s.lng!), y: Y(s.lat!), hot: !!s.video }))
    .sort((a, b) => Number(a.hot) - Number(b.hot));
  return {
    viewBox: `${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2}`,
    d,
    pins,
  };
}
