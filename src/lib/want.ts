const K = 'jp-want';
export function getWant(): string[] { try { const v = JSON.parse(localStorage.getItem(K) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } }
export function setWant(v: string[]) { try { localStorage.setItem(K, JSON.stringify([...new Set(v)])); } catch {} }
