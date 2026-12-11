const MINUS = "\u2212";

/** Fixed decimals with a true minus sign. */
export function fmt(v: number, digits = 3): string {
  const s = Math.abs(v).toFixed(digits);
  const isZero = Number(s) === 0;
  return v < 0 && !isZero ? `${MINUS}${s}` : s;
}

/** Fixed decimals with an explicit sign (+ or −). */
export function fmtSigned(v: number, digits = 3): string {
  const s = fmt(v, digits);
  return v > 0 && Number(Math.abs(v).toFixed(digits)) !== 0 ? `+${s}` : s;
}

export function fmtInterval(low: number, high: number, digits = 3): string {
  return `[${fmt(low, digits)}, ${fmt(high, digits)}]`;
}

export function fmtPercent(fraction: number, digits = 0): string {
  return `${(fraction * 100).toFixed(digits)}%`;
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function fmtInt(n: number): string {
  return n.toLocaleString("en-US");
}
