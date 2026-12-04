import articles from '../data/articles.json';
import site from '../data/site.json';

export type Article = (typeof articles)[number];

/** 站內路徑前綴（GitHub Pages 子路徑時會是 /repo） */
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export const href = (p: string) => `${BASE}${p}`;

/** 分類固定順序（影片頁篩選、首頁入口用） */
export const CATEGORIES = ['景點與歷史', '機票與機場', '錢與規定', '行程規劃', '樂園與體驗', '台灣與日本'];

export const thumb = (id: string, q: 'maxresdefault' | 'mqdefault' = 'maxresdefault') =>
  `https://i.ytimg.com/vi/${id}/${q}.jpg`;
export const thumbSrcset = (id: string) => `${thumb(id, 'mqdefault')} 320w, ${thumb(id)} 1280w`;
export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const articleUrl = (a: Article) => href(`/videos/${a.slug}/`);

export const fmtDate = (d: string) => d.replace(/-/g, '/');
const WEEK = '日一二三四五六';
export const weekday = (d: string) => `週${WEEK[new Date(`${d}T00:00:00Z`).getUTCDay()]}`;

/** "8:55" / "1:02:03" → ISO 8601 期間 */
export function isoDuration(t: string) {
  const p = t.split(':').map(Number);
  while (p.length < 3) p.unshift(0);
  const [h, m, s] = p;
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${s || (!h && !m) ? `${s}S` : ''}`;
}
export const toSeconds = (t: string) => t.split(':').map(Number).reduce((a, b) => a * 60 + b, 0);

/** 題號 → 文章 */
export const articleByQ: Record<string, Article> = Object.fromEntries(
  articles.filter((a) => a.q).map((a) => [a.q, a]),
);

export const categoryCounts = () =>
  CATEGORIES.map((c) => ({ name: c, items: articles.filter((a) => a.category === c) }))
    .filter((c) => c.items.length)
    .sort((a, b) => b.items.length - a.items.length || CATEGORIES.indexOf(a.name) - CATEGORIES.indexOf(b.name));

/** 建置當天（台灣時間）YYYY-MM-DD */
export const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' });

export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

export { articles, site };
