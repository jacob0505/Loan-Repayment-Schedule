export const CURRENCY = "RM"; // 想換貨幣符號改這裡

const nf = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const money = (n) => `${CURRENCY} ${nf.format(n)}`;
export const num = (n) => nf.format(n);
