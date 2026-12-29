/* The guided cardio session as a clock. No screen and no storage in here, so it can be tested,
   and so it can catch up after the phone was locked: everything follows from the time now.
   run.i     the step being done        run.end   when it ends; null while paused or waiting
   run.left  what is left when stopped  run.wait  at a new machine: starts when the person is ready
   run.spent time really done so far    run.over  when the last step ended */
export const machine = (x) => (x.lv ? 'stairs' : 'walk');
const ms = (x) => x.min * 6e4;
export const segments = (st, warm, cool) => [{ ...warm, as: 'w' }, ...Array.from({ length: st.reps }, () => st.steps).flat(), { ...cool, as: 'c' }];
export function begin(k, st, warm, cool) {
  const segs = segments(st, warm, cool);
  return { k, segs, reps: st.reps, n: st.steps.length, i: 0, end: null, left: ms(segs[0]), wait: true, spent: 0, over: null };
}
export const left = (r, now) => (r.over != null ? 0 : r.end != null ? Math.max(0, r.end - now) : r.left);
export const leftAll = (r, now) => left(r, now) + r.segs.slice(r.i + 1).reduce((a, x) => a + ms(x), 0);
export const spent = (r, now) => r.spent + (r.over != null ? 0 : ms(r.segs[r.i]) - left(r, now));
/* Which round of the repeated steps this is, or 0 where nothing repeats. */
export const round = (r) => (r.reps > 1 && r.i > 0 && r.i < r.segs.length - 1 ? Math.floor((r.i - 1) / r.n) + 1 : 0);
export function pause(r, now) { if (r.end != null) { r.left = left(r, now); r.end = null; } }
export function resume(r, now) { if (r.end == null && r.over == null) { r.end = now + r.left; r.wait = false; } }
export function next(r, now) {
  if (r.over != null) return;
  r.spent = spent(r, now);
  const a = r.segs[r.i], b = r.segs[r.i + 1], going = r.end != null;
  if (!b) { r.over = now; r.end = null; r.left = 0; r.wait = false; return; }
  r.i++; r.left = ms(b); r.end = null; r.wait = machine(a) !== machine(b) || r.wait;
  if (going && !r.wait) r.end = now + r.left;
}
/* Moves on over every step that has ended by now. Gives the time of the last change, or null. */
export function advance(r, now) {
  let at = null;
  while (r.end != null && now >= r.end) { at = r.end; next(r, r.end); }
  return at;
}
/* What a stored session must look like to be used again. */
export function valid(r) {
  return !!r && /^\d{4}-\d\d-\d\d$/.test(r.k) && Array.isArray(r.segs) && r.segs.length > 2 && r.segs.length < 60 && r.segs.every((x) => x && x.min > 0 && (x.lv > 0 || x.kmh > 0))
    && Number.isInteger(r.i) && r.i >= 0 && r.i < r.segs.length && [r.left, r.spent].every((x) => Number.isFinite(x) && x >= 0) && [r.end, r.over].every((x) => x === null || Number.isFinite(x));
}
