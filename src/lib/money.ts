const fmt = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const peso = (n: number | string | null | undefined) => fmt.format(Number(n ?? 0));
/** Sum in centavos so 0.1 + 0.2 stays 0.30 */
export const sum = (values: (number | string)[]) => values.reduce<number>((a, v) => a + Math.round(Number(v) * 100), 0) / 100;
export const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);
