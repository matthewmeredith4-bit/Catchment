// Seeded randomness: the same seed always gives the same run.
(function (C) {
'use strict';
C.makeRng = function (seed) {
  let a = (seed >>> 0) || 1;
  const next = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; // mulberry32
  const normal = () => { let u = 0; while (u === 0) u = next(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * next()); };
  // Number of events in a period when the average is `mean` (exact for small means, normal approximation above 30).
  const poisson = mean => {
    if (!(mean > 0)) return 0;
    if (mean > 30) return Math.max(0, Math.round(mean + Math.sqrt(mean) * normal()));
    const L = Math.exp(-mean); let k = 0, p = 1; do { k++; p *= next(); } while (p > L); return k - 1;
  };
  // How many of n independent cases happen, each with chance p.
  const binomial = (n, p) => {
    if (n <= 0 || p <= 0) return 0; if (p >= 1) return n;
    if (n > 40) { const m = n * p, sd = Math.sqrt(m * (1 - p)); return m < 12 || n - m < 12 ? Math.min(n, m < 12 ? poisson(m) : n - poisson(n - m)) : Math.max(0, Math.min(n, Math.round(m + sd * normal()))); }
    let k = 0; for (let i = 0; i < n; i++) if (next() < p) k++; return k;
  };
  return { next, normal, poisson, binomial };
};
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);
