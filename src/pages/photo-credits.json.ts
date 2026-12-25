/** 景點照片出處，排行程用：編號 →［作者, 授權, 原始頁面］ */
import photos from '../data/photos.json';
export const GET = () => new Response(JSON.stringify(Object.fromEntries(Object.entries(photos as unknown as Record<string, { a: string; l: string; p: string }>).map(([k, v]) => [k, [v.a, v.l, v.p]]))), { headers: { 'content-type': 'application/json' } });
