/** 花費估算。金額都是日圓，除非另外寫 */
export const RATE = 0.208, RATE_DAY = '2026/12/24', PRICE_DAY = '2026 年 12 月 24 到 25 日'; // 臺灣銀行日圓現金賣出 0.2082
/** 預設值：機票一個人來回（台幣）；包車一天、接送機一趟（日圓），大豆 2026-12-25 給的參考價，其他機場沒有參考價 */
export const FLY = 12000, CAR = 70000, PICK: Record<string, number> = { nrt: 30000, hnd: 20000 };
/** 大眾運輸一個大人單程大約多少。d 直線公里；fast 新幹線或特急；air 機場那一段（機場特急、巴士比較貴） */
export function fare(d: number, o: { walk?: boolean; fast?: boolean; air?: boolean } = {}): number {
  if (o.walk) return 0;
  let y = d < 3 ? 190 : d < 8 ? 220 : d < 60 ? 150 + d * 19 : d < 120 ? 150 + d * 20 : d < 350 ? 800 + d * 21 : Math.min(22000, 1500 + d * 36);
  if (o.fast) y = Math.min(22000, 1500 + d * 36); if (o.air) y *= 1.4;
  return Math.round(y / 10) * 10;
}
export const money = (n: number) => Math.round(n).toLocaleString('en-US');
/** 台幣取到十位，看起來才不會太精確 */
export const twd = (y: number, r = RATE) => money(Math.round((y * r) / 10) * 10);
