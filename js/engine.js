/* Progressive overload, following the plan's double-progression rule.
   Pure functions. A set is { w, r }; a session is { date, sets, rir }, oldest first.
   Weights here are in the unit shown on screen, so steps match real plates. */
const EPS = 1e-6;
export const round = (n, d = 2) => Math.round((n + Number.EPSILON) * 10 ** d) / 10 ** d;

/* Estimated one-rep max (Epley). */
export const e1rm = (w, r) => (r === 1 ? w : w * (1 + r / 30));

/* The load the session was built on: the one used for most sets, the heavier on a tie. */
export function workingLoad(sets) {
  const n = new Map();
  for (const s of sets) n.set(s.w, (n.get(s.w) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
}

/* Add at least 2% in whole steps. One step when a step is already more than that. */
export const loadUp = (w, step) => round(w + Math.max(1, Math.ceil((Math.abs(w) * 0.02) / step - EPS)) * step);
/* Take off about 5% in whole steps. */
export const loadDown = (w, step) => round(w - Math.max(1, Math.round((Math.abs(w) * 0.05) / step)) * step);

const total = (s) => s.sets.reduce((a, x) => a + x.r, 0);

/* What to lift next, given everything lifted so far.
   ex: { sets, lo, hi, rir:[min,max], eq }, own: bodyweight to add for bodyweight lifts. */
export function suggest(ex, sessions, step, { own = 0 } = {}) {
  const last = sessions.at(-1);
  if (!last || !last.sets.length) return { kind: 'first', w: null, reps: Array(ex.sets).fill(null) };
  const W = workingLoad(last.sets);
  const at = last.sets.filter((s) => s.w >= W - EPS);
  const top = last.sets.length >= ex.sets && at.length === last.sets.length && last.sets.every((s) => s.r >= ex.hi);
  const reps = last.sets.map((s) => s.r);

  if (top && (last.rir == null || last.rir >= ex.rir[0])) {
    const w = loadUp(W, step);
    const best = Math.max(...last.sets.map((s) => e1rm(s.w + own, s.r)));
    const guess = w + own > 0 ? Math.floor(30 * (best / (w + own) - 1) + EPS) : ex.lo;
    const r = Math.min(ex.hi, Math.max(ex.lo, guess));
    return { kind: 'up', w, from: W, d: round(w - W), last: reps, reps: Array(ex.sets).fill(r) };
  }
  const plan = Array.from({ length: ex.sets }, (_, i) => Math.min(ex.hi, Math.max(ex.lo, (reps[i] ?? reps.at(-1)) + 1)));
  if (top) return { kind: 'rir', w: W, from: W, last: reps, reps: Array(ex.sets).fill(ex.hi) };
  if (last.sets.filter((s) => s.r < ex.lo).length * 2 > last.sets.length) {
    const w = loadDown(W, step);
    if (w > 0 || ex.eq === 'bw') return { kind: 'down', w, from: W, d: round(w - W), last: reps, reps: Array(ex.sets).fill(ex.lo) };
  }
  const three = sessions.slice(-3);
  const stuck = three.length === 3 && three.every((s) => Math.abs(workingLoad(s.sets) - W) < EPS) && total(three[2]) <= total(three[0]) && total(three[2]) <= total(three[1]);
  return { kind: stuck ? 'stall' : 'hold', w: W, from: W, last: reps, reps: plan };
}

/* Fewer sets in a deload week: 30-50% off. */
export const deloadSets = (n) => Math.max(1, Math.round(n * 0.6));

/* Plates for one side, heaviest first. rest is what the plates cannot make up. */
export function plates(w, bar, sizes) {
  let side = round((w - bar) / 2, 3);
  if (side < 0) return null;
  const out = [];
  for (const p of sizes) while (side >= p - EPS) { out.push(p); side = round(side - p, 3); }
  return { out, rest: round(side * 2) };
}

/* Ramp-up sets before the first lift. */
export const warmup = (w, step, bar = 0) => [[0.5, 8], [0.7, 5], [0.85, 2]].map(([k, r]) => ({ w: Math.max(bar, round(Math.round((w * k) / step) * step)), r }));

/* Kilos per week from weigh-ins [{ t: days, v }], by least squares. */
export function slope(points) {
  const n = points.length;
  if (n < 2) return null;
  const mt = points.reduce((a, p) => a + p.t, 0) / n, mv = points.reduce((a, p) => a + p.v, 0) / n;
  const den = points.reduce((a, p) => a + (p.t - mt) ** 2, 0);
  return den ? (points.reduce((a, p) => a + (p.t - mt) * (p.v - mv), 0) / den) * 7 : null;
}
