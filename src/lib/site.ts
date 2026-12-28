import articles from '../data/articles.json';
import site from '../data/site.json';

export type Article = (typeof articles)[number];

/** soon：影片還沒公開，文字先上線（值是文字上線時間）。影片公開後把 soon 拿掉 */
export const isSoon = (a: Article) => !!(a as any).soon;
export const soonText = (a: Article) => { const [, m, d] = a.date.split('-').map(Number); return `影片 ${m}/${d} 上線`; };
export const live = articles.filter((a) => !isSoon(a));
export const soon = articles.filter(isSoon).reverse();

/** 站內路徑前綴（GitHub Pages 子路徑時會是 /repo） */
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export const href = (p: string) => `${BASE}${p}`;

/** 八條路線（分類），照一趟旅行會遇到的順序排；k＝站號字母、c＝路線顏色（白字對比 ≥ 4.5） */
export const LINES = [
  { k: 'A', name: '機票與機場', c: '#1c62c4', d: '飛哪裡、怎麼進市區' },
  { k: 'B', name: '入境與規定', c: '#c8321f', d: '入境卡、免稅、防騙' },
  { k: 'C', name: '交通與住宿', c: '#0a7a5c', d: '住哪一區、開車、住宿稅' },
  { k: 'D', name: '行程規劃', c: '#a85d00', d: '一天怎麼排、跟誰去' },
  { k: 'E', name: '美食與餐廳', c: '#b72e78', d: '吃什麼、怎麼開口' },
  { k: 'F', name: '景點與樂園', c: '#5f45b5', d: '去之前先看懂' },
  { k: 'G', name: '文化與歷史', c: '#7a5a2b', d: '日本人為什麼這樣' },
  { k: 'H', name: '台灣與日本', c: '#07748a', d: '兩邊的人和事' },
];
export const lineOf = (a: Article) => LINES.find((l) => l.name === a.category)!;
export const byLine = () => LINES.map((l) => ({ ...l, items: articles.filter((a) => a.category === l.name) })).filter((l) => l.items.length);

export const thumb = (id: string, q: 'maxresdefault' | 'mqdefault' = 'maxresdefault') =>
  `https://i.ytimg.com/vi/${id}/${q}.jpg`;
export const thumbSrcset = (id: string) => `${thumb(id, 'mqdefault')} 320w, ${thumb(id)} 1280w`;
export const watchUrl = (id: string, s = 0) => `https://www.youtube.com/watch?v=${id}${s ? `&t=${s}` : ''}`;
export const articleUrl = (a: Article) => href(`/videos/${a.slug}/`);
export const sectionId = (i: number) => `s${i + 1}`;
export const bySlug = Object.fromEntries(articles.map((a) => [a.slug, a])) as Record<string, Article>;
export const questionCount = articles.reduce((n, a) => n + a.sections.length, 0);

export const fmtDate = (d: string) => d.replace(/-/g, '/');

/** 標題照標點切段，讓換行落在標點後面 */
export const phrases = (t: string) => t.match(/[^，。？！：；｜、\s]+[，。？！：；｜、\s]*/g) ?? [t];

/** "8:55" / "1:02:03" → ISO 8601 期間 */
export function isoDuration(t: string) {
  const p = t.split(':').map(Number);
  while (p.length < 3) p.unshift(0);
  const [h, m, s] = p;
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${s || (!h && !m) ? `${s}S` : ''}`;
}
export const toSeconds = (t: string) => t.split(':').map(Number).reduce((a, b) => a * 60 + b, 0);

export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

export { articles, site };
