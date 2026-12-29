import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { suggest, loadUp, loadDown, workingLoad, plates, deloadSets, e1rm, slope, warmup } from '../js/engine.js';
import * as coach from '../js/coach.js';
import { PLAN, MUSCLES, CUES, CARDIO, WEEKS, TIPS, WARM, COOL, CLIMB, stairPace, minutes } from '../js/program.js';
import { clean, blank } from '../js/store.js';
import { words, has, make, count } from '../js/i18n.js';

const bench = PLAN[1].ex[0];
const S = (w, ...r) => ({ sets: r.map((x) => ({ w, r: x })) });

test('no history: asks for a first weight', () => assert.equal(suggest(bench, [], 2.5).kind, 'first'));
test('top of the range on every set adds weight', () => {
  const s = suggest(bench, [S(80, 8, 8, 8)], 2.5);
  assert.equal(s.kind, 'up'); assert.equal(s.w, 82.5); assert.ok(s.reps.every((r) => r >= 5 && r <= 8));
});
test('one set short keeps the weight and asks for one more rep', () => {
  const s = suggest(bench, [S(80, 8, 8, 7)], 2.5);
  assert.equal(s.kind, 'hold'); assert.equal(s.w, 80); assert.deepEqual(s.reps, [8, 8, 8]);
});
test('a missing set does not count as finished', () => assert.equal(suggest(bench, [S(80, 8, 8)], 2.5).kind, 'hold'));
test('one lighter set does not count as finished', () => assert.equal(suggest(bench, [{ sets: [{ w: 80, r: 8 }, { w: 80, r: 8 }, { w: 75, r: 8 }] }], 2.5).kind, 'hold'));
test('too few reps in reserve holds the weight', () => {
  assert.equal(suggest(bench, [{ ...S(80, 8, 8, 8), rir: 0 }], 2.5).kind, 'rir');
  assert.equal(suggest(bench, [{ ...S(80, 8, 8, 8), rir: 1 }], 2.5).kind, 'up');
});
test('mostly under the range drops about 5%', () => { const s = suggest(bench, [S(100, 4, 4, 5)], 2.5); assert.equal(s.kind, 'down'); assert.equal(s.w, 95); });
test('three flat sessions count as a stall, progress in reps does not', () => {
  assert.equal(suggest(bench, [S(80, 7, 6, 6), S(80, 7, 6, 6), S(80, 7, 6, 6)], 2.5).kind, 'stall');
  assert.equal(suggest(bench, [S(80, 6, 6, 6), S(80, 7, 6, 6), S(80, 7, 7, 6)], 2.5).kind, 'hold');
});
test('increases stay at 2-5% once the steps allow it', () => {
  for (let w = 50; w <= 300; w += 2.5) { const p = (loadUp(w, 2.5) - w) / w; assert.ok(p >= 0.0199 && p <= 0.0501, `${w}: ${p}`); }
  assert.equal(loadUp(10, 2.5), 12.5); assert.equal(loadUp(61, 5), 66); assert.equal(loadDown(20, 2.5), 17.5);
});
test('assisted pull-ups move toward zero, then add weight', () => {
  const pull = PLAN[5].ex[0];
  assert.equal(suggest(pull, [S(-20, 10, 10, 10)], 2.5, { own: 80 }).w, -17.5);
  assert.equal(suggest(pull, [S(-2.5, 10, 10, 10)], 2.5, { own: 80 }).w, 0);
  assert.equal(suggest(pull, [S(0, 10, 10, 10)], 2.5, { own: 80 }).w, 2.5);
  assert.equal(suggest(pull, [S(0, 10, 10, 10)], 2.5, { own: 0 }).w, 2.5);
  assert.equal(suggest(pull, [S(0, 4, 4, 4)], 2.5, { own: 80 }).w, -2.5);
});
test('helpers', () => {
  assert.equal(workingLoad([{ w: 80, r: 8 }, { w: 75, r: 8 }, { w: 75, r: 8 }]), 75);
  assert.deepEqual(plates(82.5, 20, [25, 20, 15, 10, 5, 2.5, 1.25]), { out: [25, 5, 1.25], rest: 0 });
  assert.deepEqual(plates(21, 20, [25, 1.25]), { out: [], rest: 1 }); assert.equal(plates(15, 20, [5]), null);
  assert.deepEqual([4, 3, 2, 1].map(deloadSets), [2, 2, 1, 1]);
  assert.equal(e1rm(100, 1), 100); assert.equal(Math.round(e1rm(80, 8)), 101);
  assert.equal(slope([{ t: 0, v: 80 }, { t: 7, v: 80.5 }, { t: 14, v: 81 }]).toFixed(2), '0.50'); assert.equal(slope([{ t: 0, v: 80 }]), null);
  assert.ok(warmup(30, 2.5, 20).every((s) => s.w >= 20));
});

test('weekly sets match the volume table in the PDF', () => {
  const v = {};
  for (const d of Object.values(PLAN)) for (const e of d.ex) v[e.m] = (v[e.m] || 0) + e.sets;
  const pdf = { back: 22, chest: 18, sidedelt: 10, reardelt: 8, traps: 3, frontdelt: 3, biceps: 10, quads: 5, hamstrings: 6, calves: 3, lowerback: 3, core: 6 };
  for (const [m, n] of Object.entries(pdf)) assert.equal(v[m], n, m);
  assert.equal(v.triceps, 11 + 3, 'PDF 11, plus the handwritten overhead single'); assert.equal(v.forearms, 4, 'both handwritten');
});
test('every lift is complete and has its own id', () => {
  const all = Object.values(PLAN).flatMap((d) => d.ex);
  assert.equal(new Set(all.map((e) => e.id)).size, all.length); assert.equal(all.length, 5 + 8 + 5 + 6 + 8 + 9);
  for (const e of all) { assert.ok(e.en && e.ar && MUSCLES[e.m] && e.lo <= e.hi && e.rir[0] <= e.rir[1]); if (e.cue) assert.ok(CUES[e.cue]); }
});

test('cardio: three days on the two machines at hand, building up over eight weeks', () => {
  assert.deepEqual(Object.keys(CARDIO), Object.keys(PLAN).filter((d) => PLAN[d].cardio));
  assert.deepEqual(Object.values(CARDIO).map((c) => c.map(minutes)), [[20, 25, 30, 30], [20, 25, 28, 31], [20, 25, 30, 35]]);
  for (const [d, c] of Object.entries(CARDIO)) { assert.equal(c.length, WEEKS.length); for (const x of c.flatMap((s) => s.steps)) assert.ok(x.kmh >= 5 && x.kmh <= 6 && x.up >= 2 && x.up <= 8); }
  assert.equal(stairPace(4.6), 40); assert.deepEqual(CLIMB.map(minutes), CARDIO[1].map(minutes)); assert.ok([...CLIMB, ...CARDIO[1], ...CARDIO[5]].every((s) => s.reps === 1 && s.steps.length === 1), 'one steady speed');
  assert.deepEqual([true, 1, undefined].map((climb) => clean({ climb }).climb), [true, false, false]);
  assert.deepEqual([{ stairs: 1.5, walk: -1 }, { stairs: 99, walk: 'x' }, null].map((pace) => clean({ pace }).pace), [{ stairs: 1.5, walk: -1 }, { stairs: 0, walk: 0 }, { stairs: 0, walk: 0 }]);
  assert.equal(TIPS.en.length, TIPS.ar.length);
  const c = clean({ cardioFrom: { k: '2026-12-28', w: 3 } }); assert.deepEqual(c.cardioFrom, { k: '2026-12-28', w: 3 }); assert.equal(clean({ cardioFrom: { k: 'x', w: 99 } }).cardioFrom, null);
});
test('guided cardio: waits at each machine, counts only what was done, and catches up after a locked phone', () => {
  const M = 6e4, mix = { reps: 5, steps: [{ min: 1, lv: 3, as: 'h' }, { min: 1, lv: 1, as: 'e' }] }, on = (d, i = 0) => coach.begin('2026-12-28', d === 1 ? mix : CARDIO[d][i], WARM, COOL);
  for (const [d, c] of Object.entries(CARDIO)) c.forEach((st) => assert.equal(coach.leftAll(coach.begin('2026-12-28', st, WARM, COOL), 0), minutes(st) * M));
  const r = on(1); assert.equal(r.segs.length, 12); assert.equal(coach.advance(r, 9e9), null, 'nothing runs before Ready');
  coach.resume(r, 0); assert.equal(coach.left(r, 2 * M), 3 * M); assert.equal(coach.advance(r, 60 * M), 5 * M); assert.deepEqual([r.i, r.wait, r.end, r.left], [1, true, null, M], 'the stairs do not start by themselves');
  coach.resume(r, 60 * M); assert.equal(coach.advance(r, 63.5 * M), 63 * M); assert.deepEqual([r.i, coach.round(r), r.segs[r.i].lv, coach.left(r, 63.5 * M)], [4, 2, 1, M / 2]);
  coach.pause(r, 63.5 * M); assert.equal(coach.advance(r, 500 * M), null); assert.equal(coach.spent(r, 500 * M), 8.5 * M); coach.resume(r, 500 * M); assert.equal(coach.left(r, 500 * M), M / 2);
  coach.next(r, 500.25 * M); assert.equal(coach.spent(r, 500.25 * M), 8.75 * M, 'a skipped step counts only for the time it ran'); assert.equal(r.end, 501.25 * M);
  coach.advance(r, 999 * M); assert.equal(r.segs[r.i].as, 'c'); assert.equal(r.wait, true); coach.resume(r, 999 * M); coach.advance(r, 2000 * M); assert.equal(r.over, 1004 * M); assert.equal(coach.spent(r, 3000 * M), 19.75 * M); assert.equal(coach.leftAll(r, 3000 * M), 0);
  const w = on(3, 2); coach.resume(w, 0); coach.advance(w, 99 * M); assert.equal(w.over, 28 * M, 'one machine, no waiting'); assert.equal(coach.spent(w, 99 * M), 28 * M);
  assert.ok(coach.valid(JSON.parse(JSON.stringify(on(1))))); for (const bad of [null, {}, { ...on(1), i: 99 }, { ...on(1), segs: [1, 2, 3] }, { ...on(1), left: 'x' }]) assert.equal(coach.valid(bad), false);
});
test('a damaged or hostile backup is cleaned, a good one survives', () => {
  assert.deepEqual(clean(null), blank());
  const c = clean({ lang: 'xx', body: { '2026-01-01': 80, bad: 5, '2026-01-02': 'x' }, logs: { '2026-01-01': { day: 1, ex: { 'm-bench': { sets: [{ w: 80, r: 8, ok: true }, { w: 'a', r: 8, ok: true }] } } }, x: {}, '2026-01-03': { day: 9 } }, plan: { 1: 'no' } });
  assert.equal(c.lang, 'ar'); assert.deepEqual(c.body, { '2026-01-01': 80 }); assert.deepEqual(Object.keys(c.logs), ['2026-01-01']); assert.equal(c.plan, null);
  assert.deepEqual(c.logs['2026-01-01'].ex['m-bench'].sets.map((s) => s.ok), [true, false]);
  assert.deepEqual(clean(JSON.parse(JSON.stringify(c))), c);
});

test('every word used on screen exists in both languages', () => {
  for (const k of words) assert.ok(has(k, 0) && has(k, 1), k);
  const src = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  for (const [, k] of src.matchAll(/\bt\('(\w+)'/g)) if (!k.endsWith('_')) assert.ok(words.includes(k), k);
  const vars = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
  for (const k of words) assert.equal(vars(make('en')(k)), vars(make('ar')(k)), k);
  assert.deepEqual([1, 2, 3, 11, 100, 103].map((n) => count('ar', n, 'set').replace(/[\u2066\u2069]/g, '')), ['جولة واحدة', 'جولتين', '3 جولات', '11 جولة', '100 جولة', '103 جولات']);
});

test('the offline list holds every file of the app and nothing else', () => {
  const root = new URL('../', import.meta.url), sw = readFileSync(new URL('sw.js', root), 'utf8');
  const listed = [...sw.match(/SHELL = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((f) => f !== './').sort();
  const real = ['css', 'js', 'fonts', 'icons'].flatMap((d) => readdirSync(new URL(d, root)).map((f) => `${d}/${f}`)).filter((f) => !f.endsWith('.txt')).concat('index.html', 'manifest.webmanifest').sort();
  assert.deepEqual(listed, real);
});
