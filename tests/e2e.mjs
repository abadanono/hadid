/* Drives the real app at iPhone size: npm run e2e (needs Playwright). */
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import { serve } from './serve.mjs';
const { chromium, devices } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');

const PORT = 8155, URL0 = `http://localhost:${PORT}/hadid/`;
const server = await serve(PORT);
const browser = await chromium.launch();
const errors = [], tests = [], mine = new AsyncLocalStorage();
let passed = 0, failed = 0;
const strip = (s) => s.replace(/[\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();

async function open({ at = new Date(2026, 11, 28, 18), state, device = 'iPhone 14', hash = '', sw = 'block', base = URL0, keyboard = false } = {}) {
  const ctx = await browser.newContext({ ...devices[device], deviceScaleFactor: 1, serviceWorkers: sw, acceptDownloads: true });
  mine.getStore().push(ctx);
  const page = await ctx.newPage();
  if (at) await page.clock.install({ time: at });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  if (state) await page.addInitScript((s) => { if (!localStorage.hadid) localStorage.hadid = s; }, JSON.stringify(state));
  /* iPhone: tapping a button does not take focus from the field being typed in. */
  if (keyboard) await page.addInitScript(() => document.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); }, true));
  await page.goto(base + hash);
  /* Time passes: a jump, as with a sleeping phone, then two seconds of normal ticking. */
  const pass = async (s) => { if (s > 2) await page.clock.fastForward((s - 2) * 1000); await page.clock.runFor(Math.min(s, 2) * 1000); };
  const h = {
    pass,
    ctx, page, text: async (q) => strip(await page.locator(q).first().innerText()), S: () => page.evaluate(() => JSON.parse(localStorage.hadid ?? 'null')),
    tap: (q) => page.locator(q).first().click(), sees: (q, re) => page.waitForFunction(([q, s]) => new RegExp(s).test((document.querySelector(q)?.innerText ?? '').replace(/[\u2066-\u2069]/g, '').replace(/\s+/g, ' ')), [q, re.source], { timeout: 4000, polling: 50 }),
    fill: async (q, v) => { await page.locator(q).first().fill(v); await page.locator(q).first().blur(); await page.waitForTimeout(20); },
    to: async (d) => { await page.clock.setSystemTime(d); await page.reload(); },
    fits: async (n) => { const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); assert.ok(w[0] <= w[1], `${n} is wider than the screen: ${w}`); },
  };
  return h;
}
const test = (name, fn) => tests.push([name, fn]);
async function run([name, fn]) {
  const ctxs = [];
  try { await mine.run(ctxs, fn); passed++; console.log('ok   ' + name); } catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + e.message.split('\n').slice(0, 6).join('\n     ')); }
  for (const c of ctxs) await c.close().catch(() => {});
}
const set = (j) => `#sets [data-j="${j}"]`;
async function doSets(a, w, reps) { await a.fill(`${set(0)} input[data-f=w]`, String(w)); for (let j = 0; j < reps.length; j++) { await a.fill(`${set(j)} input[data-f=r]`, String(reps[j])); await a.tap(`${set(j)} .ck`); } }

test('opens in Arabic, right to left, on Monday’s workout', async () => {
  const a = await open();
  assert.equal(await a.page.evaluate(() => document.documentElement.dir + document.documentElement.lang), 'rtlar');
  assert.match(await a.text('.field h1'), /صدر وترايسبس A/);
  assert.equal(await a.page.locator('.lifts li').count(), 5);
  assert.equal(await a.page.locator('.cardio').count(), 1);
});
test('language button switches everything and is remembered', async () => {
  const a = await open();
  await a.tap('.lang');
  assert.match(await a.text('.field h1'), /Chest & Triceps A/);
  for (const v of ['progress', 'body', 'plan', 'today']) { await a.tap(`#tabs [data-v=${v}]`); assert.doesNotMatch((await a.text('#view')).replace('عربي', ''), /[\u0600-\u06FF]/, v); }
  await a.page.reload();
  assert.equal(await a.page.evaluate(() => document.documentElement.dir), 'ltr');
  await a.tap('.lang');
  assert.match(await a.text('.field h1'), /صدر/);
});
test('every day shows its lifts from the PDF', async () => {
  const a = await open();
  for (const [i, n] of [5, 8, 5, 6, 8, 9].entries()) { await a.page.locator('.days button').nth(i).click(); assert.equal(await a.page.locator('.lifts li').count(), n); }
  await a.page.locator('.days button').nth(6).click();
  assert.match(await a.text('.field h1'), /يوم راحة/);
});
test('full double progression: log, hit the top, weight goes up a week later', async () => {
  const a = await open();
  await a.tap('.field .btn');
  assert.match(await a.text('.why'), /أول مرة/);
  await a.tap(`${set(0)} .ck`);
  assert.match(await a.text('#toast'), /الوزن/);
  await doSets(a, 80, [8, 8, 7]);
  assert.match(await a.text('.verdict'), /نفس الوزن 80 كجم/);
  await a.fill(`${set(2)} input[data-f=r]`, '8'); await a.page.reload();
  assert.match(await a.text('.verdict b'), /المرة الجاية: 82.5 كجم/);
  await a.tap('.chips [data-v="0"]');
  assert.match(await a.text('.verdict'), /نفس الوزن 80/);
  await a.tap('.chips [data-v="1"]');
  assert.match(await a.text('.verdict b'), /82.5/);
  await a.to(new Date(2027, 0, 4, 18));
  await a.page.goto(URL0 + '#today'); await a.page.reload();
  assert.match(await a.text('.lifts li'), /82.5 كجم \+2.5/);
  await a.tap('.lifts li button');
  assert.match(await a.text('.why'), /زيادة 2.5/);
  assert.equal(await a.page.locator(`${set(0)} input[data-f=w]`).inputValue(), '82.5');
  assert.match(await a.text('#plates p'), /25، 5، 1.25/);
  await a.tap(`${set(0)} .ck`);
  assert.match(await a.text('#toast'), /رقم قياسي/);
  assert.equal(await a.page.locator('.pr').count(), 1);
});
test('steppers, weight carry-down, add and remove a set', async () => {
  const a = await open({ hash: '#lift/m-incline' });
  await a.fill(`${set(0)} input[data-f=w]`, '50');
  assert.equal(await a.page.locator(`${set(2)} input[data-f=w]`).inputValue(), '50');
  await a.tap(`${set(1)} [data-f=w][data-n="1"]`);
  assert.deepEqual(await a.page.locator('#sets input[data-f=w]').evaluateAll((x) => x.map((i) => i.value)), ['50', '52.5', '52.5']);
  await a.tap(`${set(0)} [data-f=r][data-n="1"]`); await a.tap(`${set(0)} [data-f=r][data-n="1"]`);
  assert.equal(await a.page.locator(`${set(0)} input[data-f=r]`).inputValue(), '9');
  await a.tap('[data-a=addSet]'); assert.equal(await a.page.locator('#sets > li').count(), 4);
  await a.tap('[data-a=dropSet]'); assert.equal(await a.page.locator('#sets > li').count(), 3);
});
test('Arabic digits and comma decimals are understood', async () => {
  const a = await open({ hash: '#lift/m-bench' });
  await a.fill(`${set(0)} input[data-f=w]`, '٨٢٫٥'); await a.fill(`${set(0)} input[data-f=r]`, '٧'); await a.tap(`${set(0)} .ck`);
  assert.deepEqual((await a.S()).logs['2026-12-28'].ex['m-bench'].sets[0], { w: 82.5, r: 7, ok: true });
  await a.fill(`${set(1)} input[data-f=w]`, '77,5');
  assert.equal((await a.S()).logs['2026-12-28'].ex['m-bench'].sets[1].w, 77.5);
});
test('rest timer runs, adjusts, survives a restart and ends', async () => {
  const a = await open({ hash: '#lift/m-fly' });
  await doSets(a, 30, [12]);
  assert.match(await a.text('#rest .tm'), /1:(30|29)/);
  await a.page.clock.runFor(10_000); assert.match(await a.text('#rest .tm'), /1:(19|20|21)/);
  await a.tap('#rest [data-n="15"]'); assert.match(await a.text('#rest .tm'), /1:3\d/);
  await a.page.reload(); assert.match(await a.text('#rest .tm'), /1:3\d/);
  await a.page.clock.runFor(100_000); assert.ok(await a.page.locator('#rest.go').count()); assert.match(await a.text('#rest .tm'), /0:00/);
  await a.tap('#rest [data-n="0"]'); assert.ok(await a.page.locator('#rest.idle').count());
});
test('a workout that runs past midnight stays on its own day', async () => {
  const a = await open({ at: new Date(2026, 11, 28, 23, 50), hash: '#lift/m-bench' }); await doSets(a, 80, [8]); await a.tap('#rest [data-n="0"]');
  await a.page.clock.setSystemTime(new Date(2026, 11, 29, 0, 10)); await a.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await a.fill(`${set(1)} input[data-f=r]`, '7'); await a.tap(`${set(1)} .ck`); assert.ok(await a.page.locator('#rest').isVisible());
  const l = (await a.S()).logs; assert.deepEqual(Object.keys(l), ['2026-12-28']); assert.equal(l['2026-12-28'].ex['m-bench'].sets.filter((s) => s.ok).length, 2);
});
test('typing and ticking with the iPhone keyboard still open logs the set and starts the timer', async () => {
  const a = await open({ keyboard: true, hash: '#lift/m-bench' });
  await a.page.click(`${set(0)} input[data-f=w]`); await a.page.keyboard.type('82.5'); await a.page.click(`${set(0)} input[data-f=r]`); await a.page.keyboard.type('8'); await a.tap(`${set(0)} .ck`);
  assert.deepEqual((await a.S()).logs['2026-12-28'].ex['m-bench'].sets.map((s) => [s.w, s.r, s.ok]), [[82.5, 8, true], [82.5, null, false], [82.5, null, false]]);
  assert.ok(await a.page.locator('body.resting').count()); assert.match(await a.text('#rest .tm'), /3:00|2:59/); assert.equal(await a.page.evaluate(() => document.activeElement.tagName === 'INPUT'), false);
  await a.page.click(`${set(1)} input[data-f=r]`); await a.page.keyboard.type('7'); await a.tap(`${set(1)} .ck`); assert.equal((await a.S()).logs['2026-12-28'].ex['m-bench'].sets[1].ok, true);
  await a.page.click(`${set(0)} input[data-f=w]`); await a.page.keyboard.type('85'); await a.tap('[data-a=addSet]'); const s = (await a.S()).logs['2026-12-28'].ex['m-bench'].sets; assert.deepEqual([s[0].w, s[0].ok, s[1].w, s.length], [85, true, 82.5, 4]);
});
test('ticking a set with grey reps logs the number shown and starts the timer', async () => {
  const a = await open({ keyboard: true, hash: '#lift/m-bench' });
  await a.page.click(`${set(0)} input[data-f=w]`); await a.page.keyboard.type('80'); await a.tap(`${set(0)} .ck`); assert.ok(await a.page.locator('body.resting').count());
  await a.page.click(`${set(1)} input[data-f=r]`); await a.page.keyboard.type('7'); await a.tap(`${set(1)} .ck`); assert.equal(await a.page.locator(`${set(2)} input[data-f=r]`).getAttribute('placeholder'), '7'); await a.tap(`${set(2)} .ck`);
  assert.deepEqual((await a.S()).logs['2026-12-28'].ex['m-bench'].sets.map((s) => [s.w, s.r, s.ok]), [[80, 5, true], [80, 7, true], [80, 7, true]]);
});
test('the timer waits in sight on every lift, starts by hand, and remembers a new rest time', async () => {
  const a = await open({ hash: '#lift/m-fly' }); assert.match(await a.text('#rest.idle'), /1:30 الراحة تبدأ لما تأشر ✓/);
  await a.tap('#rest [data-n="15"]'); assert.match(await a.text('#rest .tm'), /1:45/); await a.page.reload(); assert.match(await a.text('#rest .tm'), /1:45/);
  await a.tap('[data-a=restStart]'); assert.ok(await a.page.locator('body.resting').count()); await a.page.evaluate(() => { location.hash = '#today'; }); await a.sees('.field h1', /صدر/); assert.ok(await a.page.locator('#rest').isVisible());
  await a.tap('#rest [data-n="0"]'); assert.ok(await a.page.locator('#rest').isHidden());
});
test('the timer starts on any day, also when an old day is being edited, and that day survives a restart', async () => {
  const a = await open({ at: new Date(2026, 11, 29, 14, 33), state: { v: 1, lang: 'en', hint: false } }); await a.page.locator('.days button').nth(0).click(); await a.page.click('[data-a=open][data-id=m-incline]');
  assert.match(await a.text('.xtop'), /Editing 28 Dec/); assert.match(await a.text('#rest.idle'), /2:00/);
  await a.fill(`${set(0)} input[data-f=w]`, '7.5'); await a.fill(`${set(0)} input[data-f=r]`, '8'); await a.tap(`${set(0)} .ck`); assert.ok(await a.page.locator('body.resting').count()); assert.match(await a.text('#rest .tm'), /2:00|1:59/);
  await a.page.reload(); assert.match(await a.text('.xtop'), /Editing 28 Dec/); assert.ok(await a.page.locator('body.resting').count());
  await a.tap('#rest [data-n="0"]'); await a.to(new Date(2027, 0, 20, 18)); await a.page.evaluate(() => { location.hash = '#stats/m-incline'; }); await a.page.click('[data-a=editLog]'); await a.tap(`${set(1)} .ck`); assert.ok(await a.page.locator('body.resting').count());
  const l = (await a.S()).logs; assert.deepEqual(Object.keys(l), ['2026-12-28']); assert.equal(l['2026-12-28'].ex['m-incline'].sets.filter((s) => s.ok).length, 2);
});
test('assisted pull-ups are stored as help and move toward bodyweight', async () => {
  const a = await open({ at: new Date(2027, 0, 1, 18), hash: '#lift/f-pullup' });
  await a.tap('[data-a=neg][data-v="1"]');
  await doSets(a, 20, [10, 10, 10]);
  assert.equal((await a.S()).logs['2027-01-01'].ex['f-pullup'].sets[0].w, -20);
  assert.match(await a.text('.verdict b'), /بمساعدة 17.5 كجم/);
});
test('whole workout: plates fill, summary shows, day is marked', async () => {
  const a = await open();
  for (const id of ['m-bench', 'm-incline', 'm-fly', 'm-pressdown', 'm-overhead']) { await a.page.evaluate((i) => { location.hash = '#lift/' + i; }, id); await a.page.waitForSelector('#sets'); const hi = { 'm-bench': 8, 'm-incline': 10 }[id] ?? 15; await doSets(a, 40, [hi, hi, hi]); await a.page.clock.runFor(60_000); }
  await a.tap('.acts [data-a=back]'); await a.tap('.cardio .ck');
  assert.equal(await a.page.locator('.li.ok').count(), 5);
  assert.deepEqual(await a.page.locator('.load .pl').evaluateAll((p) => p.map((x) => x.style.getPropertyValue('--f'))), Array(6).fill('100%'));
  assert.ok(await a.page.locator('.days .did').count());
  await a.tap('.field .btn');
  const s = await a.text('#sheet'); assert.match(s, /الجولات 15/); assert.match(s, /42.5 كجم/);
});
const STAIRS_ON = { v: 1, lang: 'ar', hint: false, climb: true };
test('cardio shows today’s machine, steps, speed and incline, and moves on by the week', async () => {
  const a = await open();
  const part = (n) => `.steps > li:nth-child(${n})`; assert.match(await a.text('.cardio'), /صعود بسرعة ثابتة على جهاز المشي الأسبوع 1–2، 20 دقيقة/);
  assert.match(await a.text(part(1)), /^1 إحماء على جهاز المشي 5 دقائق السرعة 4.5 كم\/س، الارتفاع 0%$/); assert.match(await a.text(part(3)), /^3 تهدئة على جهاز المشي 5 دقائق السرعة 4 كم\/س، الارتفاع 0%$/);
  assert.match(await a.text(part(2)), /^2 جهاز المشي 10 دقائق نفس السرعة طول الوقت: 10 د ثابت 5 السرعة كم\/س 5% الارتفاع$/);
  await a.tap('.cardio .ck'); assert.deepEqual((await a.S()).logs['2026-12-28'].cardio, { min: 20, ok: true });
  await a.page.locator('.days button').nth(2).click(); assert.match(await a.text(part(2)), /^2 جهاز المشي 10 دقائق نفس السرعة طول الوقت: 10 د ثابت 5 السرعة كم\/س 4% الارتفاع$/); assert.equal(await a.page.locator('.cardio .seg').count(), 0);
  await a.page.locator('.days button').nth(4).click(); assert.match(await a.text('.cardio'), /مشي خفيف على جهاز المشي/); assert.match(await a.text(part(2)), /2% الارتفاع/);
  await a.to(new Date(2027, 0, 27, 18)); assert.match(await a.text('.cardio'), /الأسبوع 5–6، 28 دقيقة/); assert.match(await a.text(part(2)), /6 مرات.* 1 د قوي 6 السرعة كم\/س 6% الارتفاع 2 د خفيف 5/); assert.equal(await a.page.locator('.prof i').count(), 14);
  await a.to(new Date(2027, 5, 2, 18)); assert.match(await a.text('.cardio'), /الأسبوع 7–8، 31 دقيقة/);
});
test('Monday can be moved to the stairs, at one steady speed, and back', async () => {
  const a = await open(); assert.equal(await a.page.locator('.cardio .seg [aria-pressed=true]').innerText(), 'جهاز المشي'); await a.tap('[data-a=climb][data-v="1"]');
  assert.match(await a.text('.cardio'), /^الدرج المتحرك الأسبوع 1–2، 20 دقيقة/); assert.match(await a.text('.steps > li:nth-child(2)'), /^2 الدرج المتحرك 10 دقائق الدرج ما له ارتفاع\. .*SPEED\. نفس السرعة طول الوقت: 10 د ثابت 6 السرعة ≈52 درجة بالدقيقة$/);
  await a.page.reload(); assert.match(await a.text('.cardio'), /^الدرج المتحرك/); await a.tap('#tabs [data-v=plan]'); await a.sees('#view', /الاثنين، الدرج المتحرك .* 20 دقيقة على سرعة 6 /); await a.tap('#tabs [data-v=today]'); await a.sees('.cardio', /^الدرج/);
  await a.tap('[data-a=climb][data-v="0"]'); assert.match(await a.text('.cardio'), /^صعود بسرعة ثابتة على جهاز المشي/); assert.equal((await a.S()).climb, false);
});
test('guided cardio leads through the stairs session, waits at each machine, and saves it', async () => {
  const a = await open({ state: STAIRS_ON }), go = a.pass; await a.tap('[data-a=cStart]'); await a.sees('.now', /اطلع على جهاز المشي اضبطه على هذا، وبعدها اضغط الزر\. 4\.5 السرعة كم\/س 0% الارتفاع/);
  await go(30); assert.match(await a.text('#ctm'), /5:00/); assert.match(await a.text('.ctl'), /شيل الجوال من الصامت/); await a.tap('[data-a=cPause]'); await go(60); assert.match(await a.text('#ctm'), /^(4:0[01]|3:5\d)$/); assert.match(await a.text('.ctl'), /باقي 1(9:0[01]|8:5\d) على النهاية/); assert.match(await a.text('#cnext'), /التالي: الدرج المتحرك/);
  await go(245); assert.match(await a.text('.now'), /اطلع على الدرج المتحرك .* 6 السرعة/); await go(100); assert.match(await a.text('#ctm'), /10:00/); assert.equal(await a.page.locator('.coach.hot').count(), 0);
  await a.tap('[data-a=cPause]'); assert.match(await a.text('.now'), /^ثابت 6 السرعة/); assert.equal(await a.page.locator('.coach.hot').count(), 1); assert.match(await a.text('#cnext'), /التالي: جهاز المشي/);
  await go(592); assert.equal(await a.page.locator('.coach.soon').count(), 1); await go(10); assert.match(await a.text('.now'), /اطلع على جهاز المشي .* 4 السرعة/); assert.equal((await a.S()).logs?.['2026-12-28']?.cardio, undefined);
  await a.tap('[data-a=cPause]'); await go(301); await a.sees('.now', /خلصت الكارديو انحفظ لك 20 دقيقة/);
  assert.deepEqual((await a.S()).logs['2026-12-28'].cardio, { min: 20, ok: true }); await a.tap('.ctl .btn'); await a.sees('.cardio', /الدرج المتحرك/); assert.equal(await a.page.locator('.cardio .ck').getAttribute('aria-pressed'), 'true'); assert.equal(await a.page.locator('.cardio .btn').count(), 0); assert.equal(await a.page.evaluate(() => localStorage['hadid-cardio']), undefined);
});
test('guided cardio changes speed by itself in the interval weeks, and survives pause, restart and leaving the screen', async () => {
  const a = await open({ at: new Date(2027, 0, 27, 18), state: { v: 1, lang: 'ar', hint: false, start: '2026-12-28' } }), go = a.pass; await a.tap('[data-a=cStart]'); await a.tap('[data-a=cPause]'); await go(303);
  assert.match(await a.text('.now'), /^قوي الجولة 1 من 6 6 السرعة كم\/س 6% الارتفاع/); assert.equal(await a.page.locator('.coach.hot').count(), 1); assert.match(await a.text('#cnext'), /التالي: دقيقتين سرعة 5 ارتفاع 2%/);
  await go(60); assert.match(await a.text('.now'), /^خفيف الجولة 1 من 6 5 السرعة/); assert.equal(await a.page.locator('.coach.hot').count(), 0);
  await a.tap('[data-a=cPause]'); await go(300); assert.match(await a.text('.now'), /خفيف موقوف/); await a.page.reload(); assert.match(await a.text('.now'), /خفيف موقوف/); assert.match(await a.text('#ctm'), /1:5\d/); await a.tap('[data-a=cPause]'); await go(122); assert.match(await a.text('.now'), /قوي الجولة 2 من 6/);
  await a.tap('.xtop [data-a=back]'); await a.sees('.cardio .btn', /رجوع للمؤقت/); await go(60); assert.match(await a.text('#toast'), /دقيقتين سرعة 5/); await a.tap('[data-a=cOpen]'); await a.sees('.now', /خفيف الجولة 2 من 6/);
});
test('cardio speed can be moved during the session and from the card, for each machine, and stays', async () => {
  const a = await open({ state: STAIRS_ON }); await a.tap('[data-a=cStart]'); await a.tap('[data-a=cSkip]'); await a.tap('[data-a=cPause]'); await a.sees('.now', /6 السرعة/); await a.tap('.adj [data-n="0.5"]'); await a.tap('.adj [data-n="0.5"]'); await a.tap('.adj [data-n="0.5"]');
  assert.match(await a.text('.now'), /ثابت 7\.5 السرعة/); assert.match(await a.text('#ctm'), /10:00|9:5\d/); assert.deepEqual((await a.S()).pace, { stairs: 1.5, walk: 0 });
  await a.page.reload(); assert.match(await a.text('.now'), /7\.5 السرعة/); await a.tap('.xtop [data-a=back]'); await a.sees('.cardio', /7\.5 السرعة ≈65 درجة بالدقيقة/); assert.match(await a.text('.steps > li'), /السرعة 4\.5 كم/, 'the treadmill keeps its own');
  await a.tap('[data-a=cHelp]'); await a.tap('#sheet .adj [data-n="-0.5"]'); assert.match(await a.text('.paced'), /سرعة الدرج 10 دقائق على سرعة 7 /); for (let i = 0; i < 8; i++) await a.tap('#sheet .adj [data-n="0.5"]'); assert.equal((await a.S()).pace.stairs, 5); assert.ok(await a.page.locator('#sheet .adj [data-n="0.5"]').isDisabled());
  await a.page.keyboard.press('Escape'); await a.page.locator('.days button').nth(2).click(); await a.tap('[data-a=cHelp]'); await a.tap('#sheet .adj [data-n="0.5"]'); await a.page.keyboard.press('Escape'); assert.match(await a.text('.steps'), /السرعة 5 كم\/س، الارتفاع 0% .* 10 د ثابت 5\.5 السرعة كم\/س 4% الارتفاع/);
});
test('guided cardio ended early saves the minutes done, on the day it was started from', async () => {
  const a = await open({ at: new Date(2026, 11, 29, 14, 33), state: { v: 1, lang: 'en', hint: false } }), go = a.pass; await a.page.locator('.days button').nth(2).click(); assert.equal(await a.page.locator('[data-a=cStart]').count(), 0, 'not for a day to come');
  await a.page.locator('.days button').nth(0).click(); await a.tap('[data-a=cStart]'); await a.sees('.now', /Get on the treadmill/); assert.doesNotMatch(await a.page.innerText('#view'), /[\u0600-\u06ff]/);
  await a.tap('[data-a=cEnd]'); assert.match(await a.text('#sheet'), /Nothing to save yet/); await a.page.keyboard.press('Escape'); await a.tap('[data-a=cPause]'); await go(120); await a.tap('[data-a=cSkip]'); await a.sees('.now', /Steady 5 Speed, km\/h 5% Incline/); await go(60 * 4 + 5);
  await a.tap('[data-a=cEnd]'); assert.match(await a.text('#sheet'), /6 min will be saved/); await a.page.locator('#sheet .btn', { hasText: 'End and save' }).click(); await a.sees('.cardio', /Treadmill, steady climb/); assert.deepEqual((await a.S()).logs, { '2026-12-28': { day: 1, ex: {}, cardio: { min: 6, ok: true } } });
});
test('guided cardio that ran out while the app was closed asks before saving', async () => {
  const a = await open({ at: new Date(2026, 11, 30, 18) }); await a.tap('[data-a=cStart]'); await a.tap('[data-a=cPause]'); await a.to(new Date(2026, 11, 30, 20)); await a.page.evaluate(() => { location.hash = '#cardio'; }); await a.sees('.now', /الوقت خلص والتطبيق مسكّر/); assert.equal(await a.S().then((s) => s?.logs?.['2026-12-30']?.cardio), undefined);
  await a.tap('[data-a=cSave]'); await a.sees('.cardio', /جهاز المشي/); assert.deepEqual((await a.S()).logs['2026-12-30'].cardio, { min: 20, ok: true });
  await a.page.evaluate(() => { location.hash = '#cardio'; }); await a.sees('.field h1', /./); assert.match(a.page.url(), /#today$/);
});
test('guided cardio fits the smallest iPhone without scrolling', async () => {
  for (const lang of ['ar', 'en']) { const a = await open({ device: 'iPhone SE', state: { ...STAIRS_ON, lang } }); await a.fits('card'); await a.tap('[data-a=cStart]'); await a.sees('.now', /4.5/); const h = () => a.page.evaluate(() => [document.documentElement.scrollHeight, innerHeight]); await a.fits('cardio'); let [x, y] = await h(); assert.ok(x <= y, `${lang} waiting: ${x} > ${y}`); await a.tap('[data-a=cSkip]'); await a.tap('[data-a=cPause]'); await a.fits('stairs'); [x, y] = await h(); assert.ok(x <= y, `${lang} stairs: ${x} > ${y}`); }
});
test('cardio level can be picked, goes on from there, and leaves old days alone', async () => {
  const a = await open(); await a.tap('.cardio .ck'); await a.tap('[data-a=cHelp]'); assert.match(await a.text('#sheet'), /مراجعة طبيب/); await a.tap('[data-a=cStage][data-i="1"]');
  assert.match(await a.text('.cardio'), /الأسبوع 3–4، 25 دقيقة/);
  await a.to(new Date(2027, 0, 11, 18)); assert.match(await a.text('.cardio'), /الأسبوع 5–6/); await a.tap('[data-a=cHelp]'); await a.tap('[data-a=cStage][data-i="0"]'); assert.match(await a.text('.cardio'), /الأسبوع 1–2/);
  await a.tap('#tabs [data-v=plan]'); await a.sees('#view', /الأربعاء، مشي بارتفاع على جهاز المشي/); assert.equal(await a.page.locator('.ladder mark').count(), 3); assert.match(await a.text('.ladder p'), /10 دقائق سرعة 5 ارتفاع 5%/);
});
test('finishing early records the time', async () => {
  const a = await open({ hash: '#lift/m-bench' }); await doSets(a, 60, [8]); await a.pass(1800);
  await a.page.evaluate(() => { location.hash = '#today'; }); await a.tap('[data-a=finish]'); assert.match(await a.text('#sheet'), /30 دقيقة/);
});
test('past days can be filled in, future days are only a preview', async () => {
  const a = await open({ at: new Date(2026, 11, 30, 18) });
  await a.page.locator('.days button').nth(0).click(); await a.tap('.lifts li button'); await doSets(a, 70, [6]);
  assert.ok((await a.S()).logs['2026-12-28']); assert.ok(await a.page.locator('body.resting').count(), 'a set logged for this week starts the timer');
  await a.tap('[data-a=back]'); await a.page.locator('.days button').nth(5).click(); await a.tap('.field [data-a=doToday]');
  assert.match(await a.text('.field h1'), /أرجل/); await a.tap('.lifts li button'); await doSets(a, 100, [8]);
  assert.equal((await a.S()).logs['2026-12-30'].day, 6);
});
test('body weight: type, drag the ruler, trend, goal, delete and undo', async () => {
  const a = await open({ hash: '#body' });
  await a.fill('[data-f=bval]', '78.4'); await a.tap('[data-a=bsave]');
  assert.equal((await a.S()).body['2026-12-28'], 78.4);
  await a.page.clock.runFor(1000);
  await a.page.locator('.ruler').evaluate((r) => { r.scrollLeft += 40; }); await a.page.waitForTimeout(150); await a.page.clock.runFor(300);
  assert.equal(await a.page.locator('[data-f=bval]').inputValue(), '78.9');
  await a.fill('[data-f=bdate]', '2026-12-20'); await a.fill('[data-f=bval]', '٧٧٫٥'); await a.tap('[data-a=bsave]');
  assert.equal((await a.S()).body['2026-12-20'], 77.5);
  assert.equal(await a.page.locator('[data-c=body] circle').count(), 2);
  await a.tap('[data-a=goal]'); await a.fill('#g', '82'); await a.tap('#gok'); assert.match(await a.text('.facts'), /82 كجم/);
  await a.tap('[data-a=bdel]'); assert.equal(Object.keys((await a.S()).body).length, 1);
  await a.tap('#toast button'); assert.equal(Object.keys((await a.S()).body).length, 2);
});
test('pounds: shown in lb, kept in kilos, steps of 5', async () => {
  const a = await open(); await a.tap('[data-a=settings]'); await a.tap('[data-k=unit][data-v=lb]'); await a.tap('[data-a=close]');
  await a.tap('.lifts li button'); await doSets(a, 135, [8, 8, 8]);
  assert.match(await a.text('.verdict b'), /140 رطل/); assert.ok(Math.abs((await a.S()).logs['2026-12-28'].ex['m-bench'].sets[0].w - 61.235) < 0.001);
  await a.page.reload(); assert.equal(await a.page.locator(`${set(0)} input[data-f=w]`).inputValue(), '135');
});
test('plan: edit, add, reorder, remove, undo, restore the original', async () => {
  const a = await open({ hash: '#plan' });
  await a.tap('.pday summary'); await a.tap('.pday li button'); await a.fill('#e-sets', '4'); await a.fill('#e-name', 'بنش <b>جديد</b>'); await a.tap('#e-ok');
  assert.match(await a.text('.pday li'), /بنش <b>جديد<\/b> 4 × 5–8/);
  await a.tap('.pday[open] [data-a=addEx]'); await a.fill('#e-name', 'Cable Crossover'); await a.tap('#e-ok'); assert.equal(await a.page.locator('.pday[open] li').count(), 6);
  await a.tap('.pday[open] li button'); await a.tap('[data-a=move][data-n="1"]'); await a.tap('[data-a=close]'); assert.match(await a.text('.pday[open] li:nth-child(2)'), /بنش/);
  await a.tap('.pday[open] li button'); await a.tap('[data-a=removeEx]'); assert.equal(await a.page.locator('.pday[open] li').count(), 5);
  await a.tap('#toast button'); assert.equal(await a.page.locator('.pday[open] li').count(), 6);
  await a.tap('[data-a=resetPlan]'); await a.tap('#yes'); assert.equal((await a.S()).plan, null);
});
test('deload week: fewer sets, targets kept for after', async () => {
  const a = await open({ hash: '#lift/m-bench' }); await doSets(a, 80, [8, 8, 8]);
  await a.page.clock.setSystemTime(new Date(2027, 0, 4, 18)); await a.page.goto(URL0 + '#plan'); await a.page.reload(); await a.tap('[data-a=deload]');
  await a.page.goto(URL0 + '#lift/m-bench'); assert.equal(await a.page.locator('#sets > li').count(), 2); assert.equal(await a.page.locator(`${set(0)} input[data-f=w]`).inputValue(), '80');
  await a.tap(`${set(0)} .ck`); await a.tap(`${set(1)} .ck`);
  await a.page.clock.setSystemTime(new Date(2027, 0, 11, 18)); await a.page.goto(URL0 + '#today'); await a.page.reload(); assert.match(await a.text('.lifts li'), /82.5/);
});
test('backup out and back in, bad files refused', async () => {
  const a = await open({ hash: '#lift/m-bench' }); await doSets(a, 80, [8, 8, 8]);
  await a.page.evaluate(() => { location.hash = '#today'; navigator.canShare = undefined; }); await a.tap('[data-a=settings]');
  const [d] = await Promise.all([a.page.waitForEvent('download'), a.tap('[data-a=export]')]); const file = await d.path();
  await a.tap('[data-a=erase]'); await a.tap('#yes'); assert.deepEqual((await a.S()).logs, {});
  await a.tap('[data-a=settings]'); await a.tap('[data-a=import]'); await a.page.setInputFiles('#file', file); await a.tap('#yes');
  assert.equal((await a.S()).logs['2026-12-28'].ex['m-bench'].sets.length, 3);
  await a.tap('[data-a=settings]'); await a.tap('[data-a=import]'); await a.page.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await a.sees('#toast', /مو نسخة/);
});
test('progress and lift history, and editing an old session', async () => {
  const a = await open(); const S = { v: 1, lang: 'en', logs: {}, body: { '2026-12-01': 78 } };
  for (const [i, w] of [70, 72.5, 75].entries()) S.logs[`2026-12-${String(7 + i * 7).padStart(2, '0')}`] = { day: 1, ex: { 'm-bench': { sets: [8, 8, 8].map((r) => ({ w, r, ok: true })) } } };
  await a.ctx.close(); const b = await open({ state: S, hash: '#progress' });
  assert.match(await b.text('.ph h1'), /Stronger by 7.1%/); assert.match(await b.text('.lifts li'), /75 kg \+5/);
  assert.equal(await b.page.locator('[data-c] svg').count(), 2);
  await b.tap('.lifts li button'); await b.tap('[data-a=metric][data-v=m]'); assert.match(await b.text('.facts'), /95 kg/);
  await b.tap('.hist li:last-child button'); await b.sees('.xtop', /Editing 7 Dec/); await b.fill(`${set(0)} input[data-f=w]`, '65'); assert.equal((await b.S()).logs['2026-12-07'].ex['m-bench'].sets[0].w, 65);
  await b.tap('[data-a=back]'); await b.sees('.hist li:last-child', /65/);
});
test('no screen is wider than the phone, on small and large iPhones', async () => {
  for (const d of ['iPhone SE', 'iPhone 14', 'iPhone 14 Pro Max']) for (const lang of ['ar', 'en']) {
    const a = await open({ device: d, state: { v: 1, lang, logs: { '2026-12-21': { day: 1, ex: { 'm-bench': { sets: [{ w: 102.5, r: 8, ok: true }, { w: 102.5, r: 8, ok: true }, { w: 100, r: 8, ok: true }] } } } }, body: { '2026-12-20': 102.5, '2026-12-27': 103.4 } } });
    for (const h of ['today', 'lift/m-bench', 'progress', 'stats/m-bench', 'body', 'plan']) { await a.page.goto(URL0 + '#' + h); await a.fits(`${d} ${lang} ${h}`); }
    await a.page.goto(URL0 + '#today'); await a.tap('[data-a=settings]'); await a.page.waitForTimeout(50); const w = await a.page.locator('#sheet').evaluate((s) => [s.scrollWidth, s.clientWidth]); assert.ok(w[0] <= w[1], `settings ${w}`);
    await a.ctx.close();
  }
});
test('works with no internet: server off, app closed and reopened, sets still saved', async () => {
  const own = await serve(PORT + 1), base = `http://localhost:${PORT + 1}/hadid/`, a = await open({ sw: 'allow', at: null, base }); await a.page.evaluate(() => navigator.serviceWorker.ready); await a.page.waitForFunction(() => navigator.serviceWorker.controller);
  await new Promise((r) => { own.close(r); own.closeAllConnections(); }); await a.ctx.setOffline(true); await a.page.close();
  const p = await a.ctx.newPage(); const bad = []; p.on('requestfailed', (r) => bad.push(r.url())); p.on('pageerror', (e) => bad.push(e.message));
  await p.goto(base); await p.waitForSelector('#view .brand');
  assert.ok(await p.evaluate(async () => { await document.fonts.ready; return document.fonts.check('800 20px Archivo') && document.fonts.check('800 20px Alexandria', 'حديد') && [...document.fonts].every((f) => f.status !== 'error'); }));
  await p.evaluate(() => { location.hash = '#lift/m-bench'; }); await p.waitForSelector('#sets');
  await p.locator(`${set(0)} input[data-f=w]`).fill('80'); await p.locator(`${set(0)} input[data-f=r]`).fill('8'); await p.locator(`${set(0)} .ck`).click(); await p.reload(); await p.waitForSelector('#sets');
  assert.equal(await p.locator(`${set(0)} .ck`).getAttribute('aria-pressed'), 'true');
  await p.goto(base + '#today'); await p.locator('[data-a=settings]').click(); await p.waitForFunction(() => /جاهز/.test(document.querySelector('#off')?.textContent));
  assert.deepEqual(bad, []);
});
/* Independent tests, four at a time. */
await Promise.all([0, 1, 2, 3].map(async () => { while (tests.length) await run(tests.shift()); }));
await run(['no errors in the console', async () => assert.deepEqual(errors, [])]);

console.log(`\n${passed} passed, ${failed} failed`);
await browser.close(); server.close(); process.exit(failed ? 1 : 0);
