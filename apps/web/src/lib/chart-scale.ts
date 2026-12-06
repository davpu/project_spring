/** A "nice" step (1, 2, 5 x 10^n) so axis labels land on round numbers. */
function niceStep(range: number, ticks: number): number {
  const raw = range / ticks;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / magnitude;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return nice * magnitude;
}

export function axisBounds(
  values: number[],
  fixed?: { min: number; max: number },
): { min: number; max: number; step: number } {
  if (fixed) return { ...fixed, step: niceStep(fixed.max - fixed.min, 4) };
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || Math.max(1, Math.abs(hi) * 0.1);
  const step = niceStep(span, 4);
  return {
    min: Math.floor((lo - span * 0.1) / step) * step,
    max: Math.ceil((hi + span * 0.1) / step) * step,
    step,
  };
}
