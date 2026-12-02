// Angular's `number` and `percent:'1.1-1'` pipes in the en-US locale.
const INTEGER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });
const PERCENT_1 = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** 3309 -> "3,309" (Angular's `number`). */
export const formatNumber = (value: number): string => INTEGER.format(value);

/** 0.9656 -> "96.6%" (Angular's `percent:'1.1-1'`). */
export const formatPercent1 = (ratio: number): string => PERCENT_1.format(ratio);

const PERCENT_0 = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 0 });

/** 0.2857 -> "29%" (Angular's `percent:'1.0-0'`). */
export const formatPercent0 = (ratio: number): string => PERCENT_0.format(ratio);
