/** `a` counted round in steps of `n`, never negative. */
export function mod(a: number, n: number) {
  'worklet';
  return ((a % n) + n) % n;
}

/** Milliseconds, for speeds. */
export function clock() {
  'worklet';
  return performance.now();
}
