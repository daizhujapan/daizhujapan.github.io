/** 行程存成 PDF：每一頁先畫在 canvas 上（用裝置自己的中文字型），再包成 PDF，連結可以點。不用外掛。 */
export interface Row { c?: string; time?: string; dot?: boolean; big?: string; small?: string[]; move?: string; link?: [string, string]; warn?: string; img?: HTMLImageElement; right?: string }
export interface Sheet { title: string; sub: string[]; color?: string; rows: Row[] }
const W = 595, H = 842, S = 2.4, M = 42, INK = '#14223f', SOFT = '#4a5670', FONT = `-apple-system,BlinkMacSystemFont,'PingFang TC','Noto Sans TC','Noto Sans CJK TC','Microsoft JhengHei',sans-serif`;
interface Page { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; links: [number, number, number, number, string][] }
export async function toPdf(title: string, lines: string[], sheets: Sheet[], notes: string[], url: string): Promise<Blob> {
  const pages: Page[] = []; let p!: Page, y = 0;
  const font = (z: number, b = false) => { p.g.font = `${b ? 700 : 400} ${z}px ${FONT}`; };
  const page = () => { const cv = document.createElement('canvas'); cv.width = Math.round(W * S); cv.height = Math.round(H * S); const g = cv.getContext('2d')!; g.scale(S, S); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.textBaseline = 'alphabetic'; p = { cv, g, links: [] }; pages.push(p); y = M; };
  const wrap = (t: string, w: number) => { const o: string[] = []; let l = ''; for (const x of t.match(/[A-Za-z0-9:.,\-–/%]+|[\s\S]/g) ?? []) { if (l && p.g.measureText(l + x).width > w && !/^[，。、；：）」！？]$/.test(x)) { o.push(l); l = x.trimStart(); } else l += x; } if (l) o.push(l); return o; };
  const text = (t: string, x: number, z: number, o: { b?: boolean; c?: string; w?: number; lh?: number } = {}) => { font(z, o.b); p.g.fillStyle = o.c ?? INK; for (const l of wrap(t, o.w ?? W - M - x)) { y += (o.lh ?? 1.45) * z; p.g.fillText(l, x, y - z * 0.32); } };
  const need = (h: number) => { if (y + h > H - M - 14) { page(); return true; } return false; };
  const link = (t: string, u: string, x: number, z: number, yy = y) => { font(z); p.g.fillStyle = '#1c62c4'; p.g.fillText(t, x, yy); const w = p.g.measureText(t).width; p.g.fillRect(x, yy + 2, w, 0.7); p.links.push([x - 2, yy - z - 2, x + w + 2, yy + 5, u]); return w; };
  page(); p.g.fillStyle = '#ffcd2e'; p.g.fillRect(0, 0, W, 12); y = 34; text(title, M, 22, { b: true, lh: 1.35 }); y += 4; lines.forEach((l) => text(l, M, 11, { c: SOFT }));
  for (const s of sheets) {
    y += 16; need(130); const c = s.color ?? INK; text(s.title, M, 16, { b: true, lh: 1.3 }); s.sub.forEach((t) => text(t, M, 11, { c: SOFT })); y += 4; p.g.fillStyle = c; p.g.fillRect(M, y, W - M * 2, 2.6); y += 6;
    for (const r of s.rows) {
      if (r.move !== undefined) { need(24); p.g.fillStyle = c; for (let i = 0; i < 3; i++) { p.g.beginPath(); p.g.arc(M + 74, y + 4 + i * 6, 1.1, 0, 7); p.g.fill(); } font(10.5); p.g.fillStyle = SOFT; p.g.fillText(r.move, M + 88, y + 13.5); const w = p.g.measureText(r.move).width; if (r.link) link(r.link[0], r.link[1], M + 88 + w + 10, 10.5, y + 13.5); y += 21; continue; }
      font(10.5); const tw = W - M * 2 - 88 - (r.img ? 118 : r.right ? 110 : 0), sm = (r.small ?? []).filter(Boolean), n = sm.reduce((a, t) => a + wrap(t, tw).length, 0) + (r.warn ? 1 : 0); need(Math.max(24 + n * 15.5, r.img ? 78 : 0)); const y0 = y;
      if (r.img) p.g.drawImage(r.img, W - M - 105, y0 + 4, 105, 70); if (r.right) { font(12, true); p.g.fillStyle = INK; p.g.fillText(r.right, W - M - p.g.measureText(r.right).width, y0 + 15); font(10.5); }
      if (r.time) { font(11.5, true); p.g.fillStyle = INK; p.g.fillText(r.time, M, y0 + 15); }
      p.g.beginPath(); p.g.arc(M + 74, y0 + 11, 4.2, 0, 7); if (r.dot) { p.g.strokeStyle = c; p.g.lineWidth = 1.8; p.g.stroke(); } else { p.g.fillStyle = c; p.g.fill(); }
      if (r.big) text(r.big, M + 88, 13, { b: true, lh: 1.5, w: tw }); sm.forEach((t) => text(t, M + 88, 10.5, { c: SOFT, lh: 1.48, w: tw })); if (r.warn) text(r.warn, M + 88, 10.5, { c: '#b3261e', b: true, lh: 1.48, w: tw }); y = Math.max(y + 3, r.img ? y0 + 78 : 0);
    }
  }
  y += 16; need(80); notes.forEach((t) => { need(34); text(t, M, 10, { c: SOFT }); }); y += 20; need(10); link('在網頁上打開這份行程，可以繼續改', url, M, 11);
  pages.forEach((q, i) => { q.g.font = `400 9.5px ${FONT}`; q.g.fillStyle = SOFT; q.g.fillText('大豆的1000個日本問題  japan1000.com', M, H - 22); const t = `${i + 1} / ${pages.length}`; q.g.fillText(t, W - M - q.g.measureText(t).width, H - 22); });
  // 包成 PDF
  const enc = new TextEncoder(), parts: Uint8Array[] = [], at: number[] = []; let len = 0;
  const put = (x: string | Uint8Array) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n: number, body: string, bin?: Uint8Array) => { at[n] = len; put(`${n} 0 obj\n${body}`); if (bin) { put('\nstream\n'); put(bin); put('\nendstream'); } put('\nendobj\n'); };
  put('%PDF-1.5\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10])); const hex = `<FEFF${[...title].flatMap((c) => c.length > 1 ? [c.charCodeAt(0), c.charCodeAt(1)] : [c.charCodeAt(0)]).map((c) => c.toString(16).padStart(4, '0')).join('')}>`;
  obj(1, '<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</DisplayDocTitle true>>/Lang(zh-TW)>>'); obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}]>>`); obj(3, `<</Title ${hex}/Producer(japan1000.com)>>`);
  for (let i = 0; i < pages.length; i++) {
    const q = pages[i], k = 4 + i * 3, b = await new Promise<Blob>((ok, no) => q.cv.toBlob((z) => (z ? ok(z) : no(new Error('canvas'))), 'image/jpeg', 0.86)), img = new Uint8Array(await b.arrayBuffer()), cs = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`;
    const an = q.links.map(([a, t, c, d, u]) => `<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${[a, H - d, c, H - t].map((n) => n.toFixed(1)).join(' ')}]/A<</S/URI/URI(${encodeURI(decodeURI(u)).replace(/[()\\]/g, '\\$&')})>>>>`).join('');
    obj(k, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${k + 1} 0 R>>>>/Contents ${k + 2} 0 R/Annots[${an}]>>`);
    obj(k + 1, `<</Type/XObject/Subtype/Image/Width ${q.cv.width}/Height ${q.cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.length}>>`, img); obj(k + 2, `<</Length ${cs.length}>>`, enc.encode(cs)); q.cv.width = q.cv.height = 0;
  }
  const n = 4 + pages.length * 3, x0 = len; put(`xref\n0 ${n}\n0000000000 65535 f \n${Array.from({ length: n - 1 }, (_, i) => `${String(at[i + 1]).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${n}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x0}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}
