import { PLAN, MUSCLES, CUES, CARDIO, WEEKS, WARM, COOL, TIPS, RULES, CLIMB, STAIR, stairPace, minutes } from './program.js';
import { round, e1rm, workingLoad, suggest, deloadSets, plates, warmup, slope } from './engine.js';
import { load, save, clean, blank, PACE } from './store.js';
import { make, L, count } from './i18n.js';
import { stairs, columns, trend, spark } from './charts.js';
import * as coach from './coach.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let S = load(), t = make(S.lang);
const ui = { date: '', week: '', pick: {}, slid: null, day: null, metric: 'w', range: 90, bodyAll: false, bodyVal: null, bodyDate: '' };

/* ---------- dates, numbers, words ---------- */
const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const plus = (k, n) => { const d = at(k); d.setDate(d.getDate() + n); return key(d); };
const dayNo = (k) => Math.round(at(k).getTime() / 864e5);
const today = () => key(new Date());
const monday = (k) => plus(k, -((at(k).getDay() + 6) % 7));
const dateFmt = {};
const fmtDate = (k, o) => { const id = S.lang + JSON.stringify(o); dateFmt[id] ??= new Intl.DateTimeFormat(S.lang === 'ar' ? 'ar-u-ca-gregory-nu-latn' : 'en-GB', o); return dateFmt[id].format(at(k)); };
const dShort = (k) => fmtDate(k, { day: 'numeric', month: 'short' });
const dFull = (k) => fmtDate(k, { weekday: 'long', day: 'numeric', month: 'long' });

const LB = 2.2046226218;
const toDisp = (kg) => (S.unit === 'lb' ? round(kg * LB, 1) : round(kg, 2));
const toKg = (v) => (S.unit === 'lb' ? round(v / LB, 4) : v);
const n1 = (v, d = 2) => { const r = round(v, d); return (r < 0 ? '−' : '') + Math.abs(r).toLocaleString('en-US', { maximumFractionDigits: d }); };
const signed = (v, d = 2) => (round(v, d) > 0 ? '+' : '') + n1(v, d);
const unit = () => t(S.unit);
const wt = (v, d) => `${L(n1(v, d))} ${unit()}`;
const swt = (v, d) => `${L(signed(v, d))} ${unit()}`;
const range = (a, b) => L(a === b ? a : `${a}–${b}`);
const sep = () => (S.lang === 'ar' ? '، ' : ', ');
/* Lists read in the direction of the language, each number kept whole. */
const list = (a) => a.map(L).join(sep());
/* Arabic text inside the left-to-right charts. */
const R = (s) => (S.lang === 'ar' ? '\u2067' + s + '\u2069' : s);
const volTxt = (kg) => (kg >= 1000 ? `${L(n1(S.unit === 'lb' ? (kg * LB) / 2000 : kg / 1000, 1))} ${t('ton')}` : wt(toDisp(kg), 0));
const parse = (s) => { const v = parseFloat(String(s).replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 0x6f0).replace(/[٫,،]/g, '.').replace(/[^\d.\-]/g, '')); return Number.isFinite(v) ? v : null; };
const secs = (r) => (r[1] >= 120 && r[0] % 60 === 0 && r[1] % 60 === 0 ? `${range(r[0] / 60, r[1] / 60)} ${t('min')}` : `${range(r[0], r[1])} ${t('sec')}`);
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function commit() { if (!save(S)) toast(t('saveFail')); }

/* ---------- plan and history ---------- */
const planOf = (d) => S.plan?.[d] ?? PLAN[d].ex;
const nameOf = (e) => (S.lang === 'ar' ? e.ar : e.en);
const dayName = (d) => (S.lang === 'ar' ? PLAN[d].ar : PLAN[d].en);
const allEx = () => [1, 2, 3, 4, 5, 6].flatMap((d) => planOf(d).map((e) => ({ ...e, day: d })));
const findEx = (id) => allEx().find((e) => e.id === id);
const editPlan = () => (S.plan ??= Object.fromEntries([1, 2, 3, 4, 5, 6].map((d) => [d, structuredClone(PLAN[d].ex)])));
const stepOf = (e) => e.step?.[S.unit] ?? (S.unit === 'lb' ? 5 : 2.5);
const barOf = (e) => (S.unit === 'lb' ? ({ 20: 45, 15: 35, 10: 25 }[e.bar ?? 20] ?? toDisp(e.bar ?? 20)) : e.bar ?? 20);
const PLATES = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [45, 35, 25, 10, 5, 2.5] };
const inDeload = (k) => !!S.deload && k >= S.deload && k < plus(S.deload, 7);
const bodyAt = (k) => { const ks = Object.keys(S.body).sort(); return S.body[ks.filter((d) => d <= k).at(-1) ?? ks[0]] ?? null; };
const logDates = () => Object.keys(S.logs).filter((k) => trained(S.logs[k])).sort();
const okSets = (e) => (e?.sets || []).filter((s) => s.ok);
const trained = (l) => Object.values(l.ex).some((e) => okSets(e).length);
const dayFor = (k) => S.logs[k]?.day ?? ui.pick[k] ?? at(k).getDay();
const setGoal = (e, k) => ((S.logs[k]?.deload ?? inDeload(k)) ? deloadSets(e.sets) : e.sets);

/* Every session of one lift, oldest first, loads as shown on screen. */
function sessions(id, { before, deload = true } = {}) {
  return logDates().filter((k) => (!before || k < before) && (deload || !S.logs[k].deload)).map((k) => {
    const e = S.logs[k].ex[id];
    return { date: k, deload: S.logs[k].deload, rir: e?.rir, sets: okSets(e).map((s) => ({ w: toDisp(s.w), r: s.r, kg: s.w })) };
  }).filter((s) => s.sets.length);
}
const own = (e, k) => (e.eq === 'bw' ? bodyAt(k) : 0);
/* Estimated max of one set in kilos; null when a bodyweight lift has no body weight to go with it. */
const strength = (e, s, k) => { const o = own(e, k); return o == null || s.w + o <= 0 ? null : e1rm(s.w + o, s.r); };
const bestOf = (e, sess) => sess.sets.reduce((m, s) => Math.max(m, strength(e, { w: s.kg, r: s.r }, sess.date) ?? 0), 0);
const volume = (e, sets, k) => sets.reduce((a, s) => a + Math.max(0, s.w + (own(e, k) ?? 0)) * s.r, 0);
function logVolume(k) { let v = 0; for (const [id, e] of Object.entries(S.logs[k].ex)) v += volume(findEx(id) ?? { eq: 'load' }, okSets(e), k); return v; }
const aim = (e, k) => {
  const s = suggest(e, sessions(e.id, { before: k, deload: false }), stepOf(e), { own: e.eq === 'bw' ? toDisp(bodyAt(k) ?? 0) : 0 });
  if ((S.logs[k]?.deload ?? inDeload(k)) && s.kind !== 'first') return { ...s, kind: 'deload', w: s.from, reps: Array(setGoal(e, k)).fill(e.lo) };
  return s;
};
/* What today's sets mean for next time. */
const verdict = (e, k) => {
  if (S.logs[k]?.deload) return { kind: 'deload' };
  return suggest(e, sessions(e.id, { deload: false }).filter((s) => s.date <= k), stepOf(e), { own: e.eq === 'bw' ? toDisp(bodyAt(k) ?? 0) : 0 });
};
/* Which sets of a session beat everything before them. */
function records(e, k) {
  const past = sessions(e.id, { before: k });
  if (!past.length) return [];
  let w = Math.max(...past.flatMap((s) => s.sets.map((x) => x.kg))), m = Math.max(...past.map((s) => bestOf(e, s)));
  return (S.logs[k]?.ex[e.id]?.sets || []).map((s) => {
    if (!s.ok) return false;
    const x = strength(e, s, k) ?? 0, hit = s.w > w + 0.01 || x > m + 0.05;
    w = Math.max(w, s.w); m = Math.max(m, x);
    return hit;
  });
}
/* Sets on screen: what is logged, or the plan with suggested numbers. */
function rows(e, k) {
  const g = S.logs[k]?.ex[e.id];
  if (g?.sets.length) return g.sets;
  const a = aim(e, k), w = a.w == null ? (e.eq === 'bw' ? 0 : null) : toKg(a.w);
  return Array.from({ length: setGoal(e, k) }, (_, i) => ({ w, r: a.reps[i] ?? a.reps.at(-1) ?? null, ok: false }));
}
function entry(e, k) {
  const l = (S.logs[k] ??= { day: dayFor(k) || e.day, ex: {}, ...(inDeload(k) ? { deload: true } : {}) });
  if (k === today()) l.start ??= Date.now();
  if (!S.start) S.start = monday(k);
  const g = (l.ex[e.id] ??= { sets: [] });
  if (!g.sets.length) g.sets = rows(e, k).map((s) => ({ ...s }));
  return g;
}
/* The workout going on now, also when it runs past midnight. */
const live = (k) => k === today() || (S.logs[k]?.start > 0 && !S.logs[k].end && Date.now() - S.logs[k].start < 4 * 36e5);
/* Cardio week: counted from the program's start, or from the weeks picked by hand. The last stage stays on. */
const weekNo = (k) => { const c = S.cardioFrom, by = c && monday(k) >= c.k ? c : { k: S.start ?? k, w: 1 }; return Math.max(1, Math.floor((dayNo(monday(k)) - dayNo(monday(by.k))) / 7) + by.w); };
const stageNo = (k) => { const i = WEEKS.findIndex((w) => weekNo(k) <= w[1]); return i < 0 ? WEEKS.length - 1 : i; };
/* Monday's session is on the treadmill or, if so chosen, on the stairs. */
const stagesOf = (d) => (+d === 1 && S.climb ? CLIMB : CARDIO[d]);
const cardioName = (d) => (stagesOf(d) === CLIMB ? t('onStairs') : S.lang === 'ar' ? PLAN[d].cardio.ar : PLAN[d].cardio.en);
const cardioFor = (k) => stagesOf(dayFor(k))[stageNo(k)];
const cardioMin = (k) => S.logs[k]?.cardio?.min ?? (CARDIO[dayFor(k)] ? minutes(cardioFor(k)) : 20);
const weeksTxt = (i) => t('weeks', { a: L(WEEKS[i][0]), b: L(WEEKS[i][1]) });
/* The speed to set: the plan's, moved by what the person chose with Slower and Faster. */
const speedOf = (x) => round(x.lv ? STAIR + S.pace.stairs : x.kmh + S.pace.walk, 1);
const stepTxt = (x) => { const m = count(S.lang, x.min, 'minute'); return x.lv ? t('tClimb', { m, l: L(speedOf(x)) }) : t('tWalk', { m, v: L(speedOf(x)), u: L(x.up + '%') }); };
const stageTxt = (st) => (st.reps > 1 ? count(S.lang, st.reps, 'time') + ': ' : '') + st.steps.map(stepTxt).join(t('then'));
const exDone = (e, k) => okSets(S.logs[k]?.ex[e.id]).length >= setGoal(e, k);
/* Lifts for a date: the plan, plus removed ones that were logged that day. */
const dayEx = (k) => { const d = dayFor(k); return d ? planOf(d).filter((e) => !e.off || okSets(S.logs[k]?.ex[e.id]).length).map((e) => ({ ...e, day: d })) : []; };
const loadTxt = (e, v) => (e.eq !== 'bw' ? wt(v) : v === 0 ? t('bw') : v < 0 ? `${t('assisted')} ${wt(-v)}` : `${L('+' + n1(v))} ${unit()}`);
const setsTxt = (e, sets) => {
  const ws = [...new Set(sets.map((s) => s.w))];
  const w = (v) => (e.eq === 'bw' ? (v === 0 ? t('bw') : signed(v)) : n1(v));
  return ws.length === 1 ? `${ws[0] === 0 && e.eq === 'bw' ? t('bw') : L(w(ws[0]))} × ${list(sets.map((s) => s.r))}` : list(sets.map((s) => `${w(s.w)}×${s.r}`));
};

/* ---------- icons ---------- */
const ico = (d, s = 24, w = 2.2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  today: ico('<path d="M1.5 12h21"/><rect x="5" y="4" width="3.6" height="16" rx="1" fill="currentColor"/><rect x="11" y="7" width="3.2" height="10" rx="1" fill="currentColor"/>'),
  progress: ico('<path d="M2.5 20.5v-5h5.3v-5h5.4v-4h5.3v-3h3v17z" stroke-linejoin="miter"/>'),
  body: ico('<path d="M3 5v6M7.5 5v4M12 5v10M16.5 5v4M21 5v6"/><path d="M9 20.5l3-3 3 3z" fill="currentColor"/>'),
  plan: ico('<path d="M9 6h12M9 12h12M9 18h12"/><path d="M3 6h1.5M3 12h1.5M3 18h1.5" stroke-width="3"/>'),
  prev: ico('<path d="M15 5l-7 7 7 7"/>'), next: ico('<path d="M9 5l7 7-7 7"/>'), down: ico('<path d="M5 9l7 7 7-7"/>', 22),
  tick: ico('<path d="M4.5 12.5l5 5L19.5 7"/>', 26, 3.4), minus: ico('<path d="M6 12h12"/>', 20, 2.6), plus: ico('<path d="M6 12h12M12 6v12"/>', 20, 2.6), x: ico('<path d="M6 6l12 12M18 6L6 18"/>'),
  gear: ico('<path d="M3 7h9M18 7h3M3 17h3M12 17h9"/><circle cx="15" cy="7" r="2.8"/><circle cx="9" cy="17" r="2.8"/>'),
  edit: ico('<path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z"/>'),
};

/* ---------- today ---------- */
function weekStrip() {
  const wk = ui.week, now = today(), cur = wk === monday(now);
  return `<div class="wk"><b>${cur ? t('thisWeek') : `${dShort(wk)} – ${dShort(plus(wk, 6))}`}</b>
    <button class="flip" data-a="week" data-n="-7" aria-label="${t('prevWeek')}">${I.prev}</button><button class="flip" data-a="week" data-n="7" aria-label="${t('nextWeek')}"${cur ? ' disabled' : ''}>${I.next}</button></div>
  <div class="days">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const k = plus(wk, i), did = S.logs[k] && trained(S.logs[k]);
    return `<button data-a="day" data-k="${k}" class="${did ? 'did' : ''}" aria-pressed="${k === ui.date}"${k === now ? ' aria-current="date"' : ''} aria-label="${dFull(k)}${did ? '. ' + t('done') : ''}">${fmtDate(k, { weekday: S.lang === 'ar' ? 'narrow' : 'short' }).slice(0, 3)}<b>${at(k).getDate()}</b></button>`; }).join('')}</div>`;
}
/* The bar fills up as the workout goes: one plate per lift, bigger for the heavier rep ranges. */
function barbell(ex, k, cardio) {
  const size = (e) => (e.hi <= 8 ? 118 : e.hi <= 10 ? 104 : e.hi <= 12 ? 90 : e.hi <= 15 ? 74 : 60);
  return `<div class="load" aria-hidden="true"><span class="collar"></span>${ex.map((e) => { const f = Math.min(1, okSets(S.logs[k]?.ex[e.id]).length / setGoal(e, k));
    return `<span class="pl${ui.slid === e.id ? ' new' : ''}" style="height:${size(e)}px;--f:${Math.round(f * 100)}%"></span>`; }).join('')}${cardio ? `<span class="pl clip" style="--f:${S.logs[k]?.cardio?.ok ? 100 : 0}%"></span>` : ''}</div>`;
}
function viewToday() {
  const k = ui.date, d = dayFor(k), now = today(), future = k > now, l = S.logs[k], ex = dayEx(k), P = PLAN[d];
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent), alone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  let h = topbar() + (S.hint && ios && !alone ? `<div class="tip">${t('hint')} <button class="txt" data-a="hint">${t('hintOk')}</button></div>` : '') + weekStrip();
  if (!d) {
    const wk = monday(k), ds = logDates().filter((x) => x >= wk && x <= k), sets = ds.reduce((a, x) => a + Object.values(S.logs[x].ex).reduce((b, e) => b + okSets(e).length, 0), 0);
    return h + `<section class="field empty"><p>${dFull(k)}</p><h1>${t('rest')}</h1><p>${t('restText')}</p><div class="load" aria-hidden="true"><span class="collar"></span></div>
      ${ds.length ? `<p><b>${t('weekLine', { n: L(ds.length), s: count(S.lang, sets, 'set'), v: volTxt(ds.reduce((a, x) => a + logVolume(x), 0)) })}</b></p>` : ''}</section>
      <div class="acts"><button class="btn line" data-a="change">${t('trainAnyway')}</button></div>`;
  }
  const open = ex.find((e) => !exDone(e, k)), any = l && trained(l);
  const cta = future ? `<button class="btn" data-a="doToday" data-d="${d}">${t('doToday')}</button>`
    : !open || l?.end ? `<button class="btn" data-a="summary">${t('summary')}</button>`
    : `<button class="btn" data-a="open" data-id="${open.id}">${any ? t('resume') : t('start')}</button>`;
  h += `<section class="field"><p>${dFull(k)}</p><h1>${esc(dayName(d))}</h1><p>${esc(S.lang === 'ar' ? P.subAr : P.subEn)}</p>${barbell(ex, k, P.cardio)}${cta}</section>`;
  if (inDeload(k)) h += `<div class="tip" style="margin-top:14px"><b>${t('deload')}</b> ${t('deloadUntil', { d: dShort(plus(S.deload, 6)) })}</div>`;
  h += `<ul class="lifts">${ex.map((e) => liftRow(e, k, future)).join('')}</ul>`;
  if (P.cardio) {
    h += cardioCard(k, future);
  }
  h += `<div class="acts">${any && !future && !l.end && open ? `<button class="btn line" data-a="finish">${t('finish')}</button>` : ''}<button class="txt" data-a="change">${t('change')}</button></div>`;
  return h;
}
/* Effort of a step, for the height of its bar: walking by speed and incline, stairs by level. */
const effort = (x) => (x.lv ? 4.4 + x.lv : (((x.kmh * 1000) / 60) * (0.1 + 0.018 * x.up)) / 3.5 + 1);
function cardioCard(k, future) {
  const d = dayFor(k), st = cardioFor(k), g = S.logs[k]?.cardio, off = future ? ' disabled' : '';
  const cell = (v, l) => `<span><b class="num">${L(v)}</b><small>${l}</small></span>`;
  const row = (x) => `<li><span><b class="num">${L(x.min)} <small>${t('minS')}</small></b><small>${t('c_' + x.as)}</small></span>${x.lv ? cell(speedOf(x), t('level')) + cell('≈' + stairPace(speedOf(x)), t('pace')) : cell(speedOf(x), t('speed')) + cell(x.up + '%', t('incline'))}</li>`;
  const bar = (x, on) => `<i class="${on ? 'on' : ''}" style="flex-grow:${x.min};height:${Math.round(((effort(x) - 1.4) / 7) * 100)}%"></i>`;
  const part = (n, name, min, body) => `<li><h3><b class="num">${L(n)}</b><span>${name}</span><small>${count(S.lang, min, 'minute')}</small></h3>${body}</li>`;
  const walkTxt = (x) => `<p>${t('cAt', { v: L(speedOf(x)), u: L(x.up + '%') })}</p>`, stairs = !!st.steps[0].lv, going = run && !run.saved && run.k === k;
  const how = st.reps > 1 ? t('cRep', { n: `<mark>${count(S.lang, st.reps, 'time')}</mark>` }) : st.steps.length > 1 ? t('cSeq') : t('cSame');
  return `<section class="cardio"><div class="chead"><div><h2>${cardioName(d)}</h2><p class="mut small">${weeksTxt(stageNo(k))}${sep()}${count(S.lang, minutes(st), 'minute')}</p></div>
      <label><small>${t('minutes')}</small><input class="inp num" data-f="cardio" inputmode="numeric" value="${cardioMin(k)}"${off}></label><div><small aria-hidden="true">${t('done')}</small><button class="ck" data-a="cardio" aria-pressed="${!!g?.ok}" aria-label="${t('cardio')}"${off}>${I.tick}</button></div></div>
    ${d === 1 && !going ? `<div class="seg">${[[0, 'onWalk'], [1, 'onStairs']].map(([v, w]) => `<button data-a="climb" data-v="${v}" aria-pressed="${+S.climb === v}">${t(w)}</button>`).join('')}</div>` : ''}
    <div class="prof" dir="ltr" aria-hidden="true">${bar(WARM)}${Array.from({ length: st.reps }, () => st.steps.map((x) => bar(x, true)).join('')).join('')}${bar(COOL)}</div>
    ${future || (g?.ok && !going) ? '' : `<button class="btn${going ? '' : ' line'}" data-a="${going ? 'cOpen' : 'cStart'}">${t(going ? 'cBack' : 'cGo')}</button>`}
    <ol class="steps">${part(1, t('cWarm'), WARM.min, walkTxt(WARM))}
      ${part(2, t(stairs ? 'onStairs' : 'onWalk'), minutes(st) - WARM.min - COOL.min, `${stairs ? `<p>${t('stairHow')}</p>` : ''}<p class="how">${how}</p><ol>${st.steps.map(row).join('')}</ol>`)}
      ${part(3, t('cCool'), COOL.min, walkTxt(COOL))}</ol>
    <button class="txt" data-a="cHelp">${t('cHard')}</button></section>`;
}
const adjust = (m) => `<div class="adj">${[[-0.5, 'slower', '−'], [0.5, 'faster', '+']].map(([n, w, s]) => `<button data-a="pace" data-m="${m}" data-n="${n}"${S.pace[m] === PACE[m][n < 0 ? 0 : 1] ? ' disabled' : ''}><b>${s}</b> ${t(w)}</button>`).join('')}</div>`;
const tips = () => `<dl class="txts">${TIPS[S.lang].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
function liftRow(e, k, future) {
  const g = S.logs[k]?.ex[e.id], ok = okSets(g), a = aim(e, k), n = setGoal(e, k);
  let rt, sub = t('goal', { s: L(n), r: range(e.lo, e.hi) }), cls = '';
  if (ok.length >= n) { cls = 'ok'; sub = setsTxt(e, ok.map((s) => ({ w: toDisp(s.w), r: s.r }))); rt = `<span class="ck on">${I.tick}</span><span class="sr">${t('done')}</span>`; }
  else if (ok.length) rt = `<b>${t('ofSets', { a: L(ok.length), b: L(n) })}</b>`;
  else if (a.kind === 'first') rt = `<span class="mut">${t('firstTime')}</span>`;
  else {
    const v = e.eq === 'bw' ? (a.w === 0 ? `<b>${t('bw')}</b>` : `<span class="num">${L(signed(a.w))} <small>${unit()}</small></span>`) : `<span class="num">${L(n1(a.w))} <small>${unit()}</small></span>`;
    rt = v + (a.kind === 'up' ? `<mark>${L(signed(a.d))}</mark>` : `<span class="mut">${a.kind === 'down' ? L(signed(a.d)) : a.kind === 'deload' ? t('deloadTag') : t('sameLoad')}</span>`);
  }
  return `<li><button class="li ${cls}" data-a="open" data-id="${e.id}"${future ? ' data-peek="1"' : ''}><span><span class="nm">${esc(nameOf(e))}</span><span class="sub">${sub}</span></span><span class="rt">${rt}</span></button></li>`;
}

/* ---------- one lift ---------- */
function viewLift(id) {
  const k = ui.date, ex = dayEx(k), e = ex.find((x) => x.id === id) ?? findEx(id);
  if (!e) return null;
  const i = ex.findIndex((x) => x.id === id), a = aim(e, k), g = S.logs[k]?.ex[id], rs = rows(e, k), n = setGoal(e, k), done = okSets(g).length >= n, rec = records(e, k);
  const why = { first: 'kFirst', up: 'kUp', hold: 'kHold', rir: 'kRir', down: 'kDown', stall: 'kStall', deload: 'kDeload' }[a.kind];
  const big = a.w == null ? '' : e.eq === 'bw' && a.w === 0 ? `<div class="aim"><span class="txtnum">${t('bw')}</span></div>`
    : `<div class="aim"><span class="num" dir="ltr">${e.eq === 'bw' ? signed(a.w) : n1(a.w)}</span><span class="unit">${unit()}</span></div>`;
  const neg = e.eq === 'bw' && (g?.neg ?? rs.some((s) => s.w < 0)), past = sessions(id, { before: k }).slice(-4).reverse(), next = ex[i + 1];
  let h = `<div class="xtop"><button class="flip" data-a="back" aria-label="${t('back')}">${I.prev}</button><span>${k !== today() ? t('pastNote', { d: dShort(k) }) : i >= 0 ? L(`${i + 1} / ${ex.length}`) : ''}</span><button data-a="edit" data-id="${id}" aria-label="${t('plEdit')}">${I.edit}</button></div>
  <div class="xhead"><h1>${esc(nameOf(e))}</h1>${S.lang === 'ar' && e.en !== e.ar ? `<p dir="ltr" style="text-align:right">${esc(e.en)}</p>` : ''}<p>${[t('goal', { s: L(n), r: range(e.lo, e.hi) }), t('rir', { n: inDeload(k) ? range(3, 4) : range(...e.rir) }), t('restShort', { n: secs(e.rest) })].join(sep())}</p></div>
  <section class="field">${big}<p class="why">${t(why, { r: range(e.lo, e.hi), i: range(...e.rir), hi: L(e.hi), lo: L(e.lo), d: a.d ? wt(Math.abs(a.d)) : '', l: a.last ? list(a.last) : '' })}</p><div id="plates">${platesFor(e, rs)}</div></section>`;
  if (e.eq === 'bw') h += `<div style="padding:14px var(--pad) 0"><div class="seg"><button data-a="neg" data-v="0" aria-pressed="${!neg}">${t('weighted')}</button><button data-a="neg" data-v="1" aria-pressed="${neg}">${t('assisted')}</button></div></div>`;
  h += `<div class="hd"><span></span><span>${unit()}</span><span>${t('reps')}</span><span>${t('done')}</span></div><ul id="sets">${rs.map((s, j) => setRow(e, s, j, rec[j], ghost(e, rs, j))).join('')}</ul>
  <div class="setacts"><button class="txt" data-a="addSet">${t('addSet')}</button>${rs.length > 1 ? `<button class="txt" data-a="dropSet">${t('dropSet')}</button>` : ''}</div>`;
  if (done) {
    const v = verdict(e, k), W = v.w != null ? loadTxt(e, v.w) : '', head = { up: 'nUp', hold: 'nHold', rir: 'nHold', stall: 'nHold', down: 'nDown' }[v.kind];
    h += `<div class="verdict">${head ? `<b>${v.kind === 'up' ? `<mark>${t(head, { w: W })}</mark>` : t(head, { w: W })}</b>` : ''}<p>${t('why_' + v.kind, { hi: L(e.hi), lo: L(e.lo), i: L(e.rir[0]) })}</p>
      <div style="margin-top:14px"><span class="lab">${t('rirAsk')}</span><div class="chips">${[0, 1, 2, 3, 4].map((r) => `<button data-a="rir" data-v="${r}" aria-pressed="${g.rir === r}">${L(r === 4 ? '4+' : r)}</button>`).join('')}</div></div></div>`;
  }
  h += `<div class="acts">${next ? `<button class="btn${done ? '' : ' line'}" data-a="go" data-id="${next.id}">${t('nextEx', { n: esc(nameOf(next)) })}</button>` : `<button class="btn${done ? '' : ' line'}" data-a="back">${t('toList')}</button>`}</div><div style="height:14px"></div>`;
  if (i === 0 && a.w > 0 && e.eq !== 'bw') h += `<details class="fold"><summary>${t('warmup')}${I.down}</summary><div class="wu">${warmup(a.w, stepOf(e), e.eq === 'bar' ? barOf(e) : 0).map((s) => `<span><b>${wt(s.w)}</b> ${L('× ' + s.r)}</span>`).join('')}</div></details>`;
  if (e.cue && CUES[e.cue]) h += `<details class="fold"><summary>${t('cue')}${I.down}</summary><p>${CUES[e.cue][S.lang][1]}</p></details>`;
  h += `<details class="fold"${g?.note ? ' open' : ''}><summary>${t('note')}${I.down}</summary><div><textarea class="inp" rows="2" data-f="note" maxlength="500" placeholder="${t('notePh')}" aria-label="${t('note')}">${esc(g?.note ?? '')}</textarea></div></details>`;
  if (past.length) h += `<section class="sec"><h2>${t('before')}</h2><ul class="hist">${past.map((s) => `<li><span class="mut">${dShort(s.date)}</span><b>${setsTxt(e, s.sets)}</b></li>`).join('')}</ul><button class="txt" data-a="lift" data-id="${id}">${t('seeAll')}</button></section>`;
  return h;
}
/* The grey number in an empty reps box: the set before it, or the bottom of the range. Ticking the set logs it. */
const ghost = (e, rs, j) => rs.slice(0, j).reverse().find((s) => s.r)?.r ?? e.lo;
function setRow(e, s, j, rec, hint) {
  const p = s.r == null ? 0 : Math.max(0, Math.min(1, (s.r - e.lo + 1) / (e.hi - e.lo + 1))) * 100, w = s.w == null ? '' : n1(Math.abs(toDisp(s.w))).replace(/,/g, '');
  const cell = (f, v, cls, lab, ph, st) => `<div class="step ${cls}" dir="ltr"${st}><button data-a="nudge" data-f="${f}" data-n="-1" tabindex="-1" aria-label="${t('less')}">${I.minus}</button><input data-f="${f}" inputmode="${f === 'w' ? 'decimal' : 'numeric'}" value="${v}" placeholder="${ph}" aria-label="${t('set')} ${j + 1}, ${lab}" autocomplete="off" enterkeyhint="done"><button data-a="nudge" data-f="${f}" data-n="1" tabindex="-1" aria-label="${t('more')}">${I.plus}</button></div>`;
  return `<li data-j="${j}"><div class="st"><b class="num">${j + 1}</b>${cell('w', w, '', unit(), '–', '')}${cell('r', s.r ?? '', 'gauge' + (s.r >= e.hi ? ' top' : ''), t('reps'), hint, ` style="--p:${p}%"`)}<button class="ck" data-a="tick" aria-pressed="${!!s.ok}" aria-label="${t('tick', { n: j + 1 })}">${I.tick}</button></div>${rec ? `<div class="pr"><mark>${t('record')}</mark></div>` : ''}</li>`;
}
function platesFor(e, rs) {
  if (e.eq !== 'bar') return '';
  const s = rs.find((x) => !x.ok) ?? rs.at(-1);
  if (s?.w == null) return '';
  const bar = barOf(e), p = plates(toDisp(s.w), bar, PLATES[S.unit]);
  if (!p) return '';
  const big = PLATES[S.unit][0], txt = p.out.length ? t('perSide', { p: list(p.out.map((v) => n1(v))), b: wt(bar) }) : t('barOnly', { b: wt(bar) });
  return `<div class="plates" aria-hidden="true"><i></i>${p.out.map((v) => `<i style="height:${Math.round(34 + 50 * Math.sqrt(v / big))}px">${n1(v)}</i>`).join('')}</div><p style="margin-top:10px">${txt}${p.rest > 0 ? ' ' + t('plateRest', { w: wt(p.rest) }) : ''}</p>`;
}

/* ---------- progress ---------- */
/* Average change in estimated max against each lift's first session, after every training day. */
function strengthLine() {
  const ex = allEx(), hist = ex.map((e) => sessions(e.id, { deload: false }).map((s) => ({ d: s.date, v: bestOf(e, s) })).filter((s) => s.v > 0)).filter((h) => h.length);
  const pts = logDates().filter((k) => !S.logs[k].deload).map((k) => {
    const ch = hist.map((h) => h.filter((s) => s.d <= k)).filter((h) => h.length > 1).map((h) => (h.at(-1).v / h[0].v - 1) * 100);
    return { k, y: ch.length ? ch.reduce((a, b) => a + b, 0) / ch.length : 0, n: ch.length };
  });
  return pts;
}
function viewProgress() {
  const ds = logDates();
  if (!ds.length) return topbar() + `<section class="field" style="padding-block:34px"><h1>${t('pEmpty')}</h1><div style="height:20px"></div><button class="btn" data-a="tab" data-v="today">${t('pEmptyBtn')}</button></section>`;
  const line = strengthLine(), last = line.at(-1), n = last?.n ?? 0, p = last?.y ?? 0, pc = L(n1(Math.abs(p), 1) + '%');
  const head = !n ? t('pOne') : p >= 0.05 ? t('pUp', { p: pc }) : p <= -0.05 ? t('pDown', { p: pc }) : t('pSame');
  const now = today(), wk = monday(now), day = ui.day ?? S.logs[ds.at(-1)].day, inWk = ds.filter((k) => k >= wk && k <= plus(wk, 6));
  const got = {}, goal = {};
  for (const k of inWk) for (const [id, g] of Object.entries(S.logs[k].ex)) { const m = findEx(id)?.m; if (m) got[m] = (got[m] || 0) + okSets(g).length; }
  for (const e of allEx()) if (!e.off) goal[e.m] = (goal[e.m] || 0) + e.sets;
  const ms = Object.keys(MUSCLES).filter((m) => goal[m] || got[m]).sort((a, b) => (goal[b] || 0) - (goal[a] || 0)), mx = Math.max(...ms.map((m) => Math.max(goal[m] || 0, got[m] || 0)));
  return topbar() + `<div class="ph"><h1>${head}</h1><p>${n ? t('pSince', { d: dShort(ds[0]), n: count(S.lang, n, 'exercise') }) : t('pOneText')}</p></div>
  ${n && line.length > 1 ? '<div class="chart" data-c="strength"></div>' : ''}
  <section class="sec" style="padding-inline:0"><h2 style="padding:0 var(--pad)">${t('lifts')}</h2>
    <div class="pick">${[1, 2, 3, 4, 5, 6].map((d) => `<button data-a="pday" data-d="${d}" aria-pressed="${d === day}">${esc(dayName(d))}</button>`).join('')}</div>
    <ul class="lifts">${planOf(day).filter((e) => !e.off || sessions(e.id).length).map((e) => { const s = sessions(e.id, { deload: false }), a = s.length && workingLoad(s[0].sets), b = s.length && workingLoad(s.at(-1).sets);
      return `<li><button class="li sp" data-a="lift" data-id="${e.id}"><span><span class="nm">${esc(nameOf(e))}</span><span class="sub">${s.length ? count(S.lang, s.length, 'session') : t('notYet')}</span></span>${spark(s.map((x) => workingLoad(x.sets)))}<span class="rt">${s.length ? `${e.eq === 'bw' && b === 0 ? `<b>${t('bw')}</b>` : `<span class="num">${L(e.eq === 'bw' ? signed(b) : n1(b))} <small>${unit()}</small></span>`}${b > a ? `<mark>${L(signed(b - a))}</mark>` : b < a ? `<span class="mut">${L(signed(b - a))}</span>` : ''}` : ''}</span></button></li>`; }).join('')}</ul></section>
  <section class="sec"><h2>${t('volume')}</h2><div class="chart" data-c="volume"></div></section>
  <section class="sec"><h2>${t('muscles')}</h2><p class="mut small">${t('musclesNote')}</p><div class="mus">${ms.map((m) => { const g = goal[m] || 0, d = got[m] || 0; return `<span>${MUSCLES[m][S.lang === 'ar' ? 1 : 0]}</span><i style="width:${(Math.max(g, d) / mx) * 100}%">${d ? `<u style="width:${Math.min(1, d / Math.max(g, d)) * 100}%"></u>` : ''}</i><b>${L(`${d} / ${g}`)}</b>`; }).join('')}</div></section>`;
}
function viewProgressLift(id) {
  const e = findEx(id);
  if (!e) return null;
  const s = sessions(id), real = s.filter((x) => !x.deload), base = real.length ? real : s;
  const top = `<div class="xtop"><button class="flip" data-a="back" aria-label="${t('back')}">${I.prev}</button><span></span><button data-a="edit" data-id="${id}" aria-label="${t('plEdit')}">${I.edit}</button></div><div class="xhead"><h1>${esc(nameOf(e))}</h1>${S.lang === 'ar' && e.en !== e.ar ? `<p dir="ltr" style="text-align:right">${esc(e.en)}</p>` : ''}</div>`;
  if (!s.length) return top + `<div class="sec" style="padding-top:0"><p class="mut">${t('notYet')}</p></div>`;
  const cur = workingLoad(base.at(-1).sets), first = workingLoad(base[0].sets), all = s.flatMap((x) => x.sets), heavy = all.reduce((m, x) => (x.w > m.w || (x.w === m.w && x.r > m.r) ? x : m)), m1 = Math.max(...s.map((x) => bestOf(e, x)));
  return top + `<div class="sec" style="padding-top:0"><div class="aim">${e.eq === 'bw' && cur === 0 ? `<span class="txtnum">${t('bw')}</span>` : `<span class="num" dir="ltr">${e.eq === 'bw' ? signed(cur) : n1(cur)}</span><span class="unit">${unit()}</span>`}</div>${cur !== first ? `<p style="margin:8px 0 0;font-size:17px;font-weight:600">${cur > first ? `<mark>${swt(cur - first)}</mark>` : swt(cur - first)} ${t('since')}</p>` : ''}
    <div class="seg" style="margin-top:18px">${[['w', 'mWeight'], ['m', 'm1rm'], ['v', 'mVol']].map(([v, l]) => `<button data-a="metric" data-v="${v}" aria-pressed="${ui.metric === v}">${t(l)}</button>`).join('')}</div>
    ${ui.metric === 'm' ? `<p class="mut small" style="margin-top:10px">${t('m1rmNote')}</p>` : ''}<div class="chart" data-c="lift" data-id="${id}" style="margin-top:6px"></div>
    <dl class="facts" style="margin-top:22px"><div><dt>${t('best')}</dt><dd>${setsTxt(e, [heavy])}</dd></div><div><dt>${t('best1')}</dt><dd>${m1 ? wt(toDisp(m1), 1) : '–'}</dd></div></dl></div>
  <section class="sec"><h2>${t('history')}</h2><p class="mut small">${t('tapEdit')}</p><ul class="hist">${s.slice().reverse().map((x) => `<li><button data-a="editLog" data-k="${x.date}" data-id="${id}"><span>${fmtDate(x.date, { weekday: 'short', day: 'numeric', month: 'short' })}${x.deload ? ` <span class="mut">${t('deloadTag')}</span>` : ''}</span><b>${setsTxt(e, x.sets)}</b></button></li>`).join('')}</ul></section>`;
}
function drawCharts() {
  for (const c of $$('[data-c]')) {
    if (c.dataset.c === 'strength') {
      const pts = strengthLine().map((p) => ({ ...p, x: R(dShort(p.k)) }));
      stairs(c, { pts, h: 210, axis: false, label: t('progress'), fmt: (v) => n1(v, 1) + '%', tip: (i) => [L(signed(pts[i].y, 1) + '%'), R(dShort(pts[i].k))] });
    } else if (c.dataset.c === 'volume') {
      const wk = monday(today()), ds = logDates(), n = Math.min(8, Math.max(4, Math.round((dayNo(wk) - dayNo(monday(ds[0]))) / 7) + 1));
      const pts = Array.from({ length: n }, (_, i) => { const a = plus(wk, (i - n + 1) * 7), b = plus(a, 6); return { a, x: R(dShort(a)), y: ds.filter((k) => k >= a && k <= b).reduce((v, k) => v + logVolume(k), 0) }; });
      columns(c, { pts, label: t('volume'), fmt: (v) => R(volTxt(v)), tip: (i) => [R(volTxt(pts[i].y)), R(`${dShort(pts[i].a)} – ${dShort(plus(pts[i].a, 6))}`)] });
    } else if (c.dataset.c === 'lift') {
      const e = findEx(c.dataset.id), s = sessions(e.id, { deload: false }), use = s.length ? s : sessions(e.id);
      const f = { w: (x) => workingLoad(x.sets), m: (x) => toDisp(bestOf(e, x)), v: (x) => toDisp(volume(e, x.sets.map((q) => ({ w: q.kg, r: q.r })), x.date)) }[ui.metric], d = ui.metric === 'v' ? 0 : ui.metric === 'm' ? 1 : 2;
      const pts = use.map((x) => ({ x: R(dShort(x.date)), y: f(x), s: x }));
      stairs(c, { pts, label: nameOf(e), fmt: (v) => (e.eq === 'bw' && ui.metric === 'w' ? signed(v, d) : n1(v, d)), tip: (i) => [R(ui.metric === 'w' ? setsTxt(e, pts[i].s.sets) : wt(pts[i].y, d)), R(dShort(pts[i].s.date))] });
    } else if (c.dataset.c === 'body') {
      const ks = bodyKeys(), from = ui.range ? plus(ks.at(-1), -ui.range) : ks[0], vis = ks.filter((k) => k >= from), pts = vis.map((k) => ({ t: dayNo(k), y: toDisp(S.body[k]), k }));
      trend(c, { pts, avg: vis.map((k) => ({ t: dayNo(k), y: avg7(k) })), goal: S.goal ? toDisp(S.goal) : null, goalText: t('bGoal'), label: t('bTrend'), fmt: (v) => n1(v, 1), x0: R(dShort(vis[0])), x1: R(dShort(vis.at(-1))), tip: (i) => [R(wt(pts[i].y, 1)), R(dShort(pts[i].k))] });
    }
  }
}

/* ---------- body weight ---------- */
const bodyKeys = () => Object.keys(S.body).sort();
const avg7 = (k) => { const v = bodyKeys().filter((d) => d <= k && d > plus(k, -7)).map((d) => toDisp(S.body[d])); return v.reduce((a, b) => a + b, 0) / v.length; };
const wide = (s) => `${Math.max(1.4, String(s).replace(/\D/g, '').length * 0.78 + 0.45)}em`;
const RULER = () => (S.unit === 'lb' ? [60, 500] : [30, 230]);
function viewBody() {
  const ks = bodyKeys(), k = ui.bodyDate || today(), has = S.body[k] != null, base = S.body[k] ?? bodyAt(k) ?? 75;
  ui.bodyVal ??= round(toDisp(base), 1);
  const [lo, hi] = RULER();
  let h = topbar() + `<section class="field scale"><label><span>${k === today() ? t('bToday') : t('bOn', { d: dShort(k) })}</span><input type="date" data-f="bdate" value="${k}" max="${today()}" aria-label="${t('bDate')}"></label>
    <div class="aim"><input data-f="bval" inputmode="decimal" value="${ui.bodyVal.toFixed(1)}" style="width:${wide(ui.bodyVal.toFixed(1))}" aria-label="${t('bInput')}" autocomplete="off" enterkeyhint="done" dir="ltr"><span class="unit">${unit()}</span></div>
    <div style="position:relative"><div class="ruler" aria-hidden="true"><div style="width:${(hi - lo) * 80}px">${Array.from({ length: hi - lo + 1 }, (_, i) => `<span style="left:${i * 80}px">${lo + i}</span>`).join('')}</div></div><i class="needle"></i></div></section>
  <div class="acts" style="padding-top:14px"><button class="btn" data-a="bsave">${has ? t('bUpdate') : t('bSave')}</button><p class="mut small" style="text-align:center">${t('bHow')}</p></div>`;
  if (ks.length < 2) return h + (ks.length ? `<section class="sec"><p class="mut">${t('bEmpty')}</p></section>` : '') + bodyLog(ks);
  const last = ks.at(-1), first = ks[0], recent = ks.filter((d) => d > plus(last, -28)), rate = slope(recent.map((d) => ({ t: dayNo(d), v: toDisp(S.body[d]) }))), span = dayNo(recent.at(-1)) - dayNo(recent[0]);
  const a = avg7(last), goal = S.goal ? toDisp(S.goal) : null, left = goal != null ? goal - a : null, weeks = left != null && rate && span >= 6 && Math.sign(rate) === Math.sign(left) && Math.abs(rate) >= 0.05 ? Math.ceil(Math.abs(left / rate)) : null;
  const g0 = goal != null ? toDisp(S.body[first]) : null, hit = goal != null && (g0 <= goal ? a >= goal - 0.05 : a <= goal + 0.05);
  h += `<section class="sec"><h2>${t('bTrend')}</h2><div class="seg" style="margin:8px 0 4px">${[[30, 'r30'], [90, 'r90'], [0, 'rAll']].map(([v, l]) => `<button data-a="range" data-v="${v}" aria-pressed="${ui.range === v}">${t(l)}</button>`).join('')}</div>
    <div class="chart" data-c="body"></div>
    <p class="mut small" style="display:flex;gap:18px;margin-top:8px"><span style="display:flex;gap:7px;align-items:center"><svg width="13" height="13"><circle cx="6.5" cy="6.5" r="5" fill="var(--pop)" stroke="#000" stroke-width="1.5"/></svg>${t('bDaily')}</span><span style="display:flex;gap:7px;align-items:center"><svg width="20" height="4"><path d="M0 2h20" stroke="#000" stroke-width="3"/></svg>${t('bAvg')}</span></p>
    <dl class="facts" style="margin-top:22px"><div><dt>${t('bAvg')}</dt><dd>${wt(a, 1)}</dd></div><div><dt>${t('bRate')}</dt><dd>${rate == null || span < 6 ? '–' : swt(rate, 2)}</dd></div>
    <div><dt>${t('bChange', { d: dShort(first) })}</dt><dd>${swt(toDisp(S.body[last]) - toDisp(S.body[first]), 1)}</dd></div>
    <div><dt>${t('bGoal')}</dt><dd>${goal != null ? wt(goal, 1) : '–'}</dd><button class="txt" data-a="goal">${goal == null ? t('bSetGoal') : hit ? t('bGoalHit') : t('bLeft', { w: wt(Math.abs(left), 1) })}</button></div></dl>${weeks && !hit && weeks < 200 ? `<p class="mut">${t('bEta', { n: count(S.lang, weeks, 'week') })}</p>` : ''}</section>`;
  const wks = {};
  for (const d of ks) (wks[monday(d)] ??= []).push(toDisp(S.body[d]));
  const wl = Object.keys(wks).sort(), mean = (w) => wks[w].reduce((x, y) => x + y, 0) / wks[w].length;
  if (wl.length > 1) h += `<section class="sec"><h2>${t('bWeeks')}</h2><ul class="weeks">${wl.slice(-6).reverse().map((w) => { const p = wl[wl.indexOf(w) - 1]; return `<li><span class="mut">${dShort(w)} – ${dShort(plus(w, 6))}</span><b>${wt(mean(w), 1)}</b><span>${p ? L(signed(mean(w) - mean(p), 1)) : ''}</span></li>`; }).join('')}</ul></section>`;
  return h + bodyLog(ks);
}
function bodyLog(ks) {
  if (!ks.length) return '';
  const r = ks.slice().reverse(), vis = ui.bodyAll ? r : r.slice(0, 7);
  return `<section class="sec"><h2>${t('bLog')}</h2><ul class="wl">${vis.map((d) => `<li><button class="edit" data-a="bpick" data-k="${d}"><span>${fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' })}</span><span><b>${wt(toDisp(S.body[d]), 1)}</b></span></button><button class="del" data-a="bdel" data-k="${d}" aria-label="${t('bDel')} ${dShort(d)}">${t('bDel')}</button></li>`).join('')}</ul>${r.length > vis.length ? `<button class="txt" data-a="ball">${t('showAll')}</button>` : ''}</section>`;
}
function wireRuler() {
  const r = $('.ruler'), inp = $('[data-f=bval]');
  if (!r) return;
  const [lo, hi] = RULER();
  let quiet = 0, idle;
  const show = () => { inp.value = ui.bodyVal.toFixed(1); inp.style.width = wide(inp.value); };
  inp.addEventListener('input', () => { inp.style.width = wide(inp.value); });
  const put = (v, smooth) => { quiet = Date.now() + (smooth ? 500 : 120); r.scrollTo({ left: (Math.min(hi, Math.max(lo, v)) - lo) * 80, behavior: smooth ? 'smooth' : 'instant' }); };
  put(ui.bodyVal);
  r.addEventListener('scroll', () => {
    if (Date.now() < quiet) return;
    ui.bodyVal = round(Math.min(hi, Math.max(lo, lo + Math.round(r.scrollLeft / 8) / 10)), 1);
    show();
    clearTimeout(idle);
    idle = setTimeout(() => put(ui.bodyVal), 140);
  }, { passive: true });
  inp.addEventListener('change', () => { const v = parse(inp.value); if (v != null && v >= 20 && v <= 600) { ui.bodyVal = round(v, 1); put(ui.bodyVal, true); } show(); });
}

/* ---------- plan ---------- */
function viewPlan() {
  const now = weekNo(today()), dn = (d) => fmtDate(plus('2024-01-01', d - 1), { weekday: 'long' });
  return topbar() + `<div class="ph" style="padding-bottom:14px"><h1>${t('plTitle')}</h1><p>${t('plSub')}</p></div>
  <div style="border-top:1px solid var(--line)">${[1, 2, 3, 4, 5, 6].map((d) => { const ex = planOf(d), on = ex.filter((e) => !e.off);
    return `<details class="pday" data-d="${d}"${ui.openDay === d ? ' open' : ''}><summary><span><small>${dn(d)}</small>${esc(dayName(d))}</span>${I.down}</summary><ul>${on.map((e) => `<li><button data-a="edit" data-id="${e.id}"><b>${esc(nameOf(e))}</b><span class="mut small">${[t('goal', { s: L(e.sets), r: range(e.lo, e.hi) }), L('RIR ' + (e.rir[0] === e.rir[1] ? e.rir[0] : e.rir.join('–'))), secs(e.rest)].join(sep())}</span></button></li>`).join('')}</ul>
      <div class="foot"><button class="txt" data-a="addEx" data-d="${d}">${t('plAdd')}</button>${ex.filter((e) => e.off).map((e) => `<p class="small mut">${t('plRemoved')}: ${esc(nameOf(e))} <button class="txt" data-a="restore" data-id="${e.id}">${t('plRestore')}</button></p>`).join('')}</div></details>`; }).join('')}</div>
  <section class="sec"><h2>${t('plCardio')}</h2><p class="mut">${t('cEach', { a: stepTxt(WARM), b: stepTxt(COOL) })}${S.start ? ` ${t('plNow')}: ${t('weekN', { n: L(now) })}.` : ''}</p>${Object.keys(CARDIO).map((d) => `<h3>${dn(d)}${sep()}${cardioName(d)}</h3><ul class="ladder">${stagesOf(d).map((st, i) => `<li><b>${S.start && stageNo(today()) === i ? `<mark>${weeksTxt(i)}</mark>` : weeksTxt(i)}</b><b>${count(S.lang, minutes(st), 'minute')}</b><p>${stageTxt(st)}</p></li>`).join('')}</ul>`).join('')}<div style="height:10px"></div>${tips()}</section>
  <section class="sec"><h2>${t('deload')}</h2><p class="mut">${t('deloadText')}</p>${inDeload(today()) ? `<p style="margin-bottom:10px"><mark>${t('deloadUntil', { d: dShort(plus(S.deload, 6)) })}</mark></p><button class="btn line" data-a="deload" data-v="0">${t('deloadOff')}</button>` : `<button class="btn line" data-a="deload" data-v="1">${t('deloadOn')}</button>`}</section>
  <section class="sec"><h2>${t('plRules')}</h2><dl class="txts">${RULES[S.lang].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></section>
  <section class="sec"><h2>${t('plCues')}</h2><dl class="txts">${Object.values(CUES).map((c) => `<dt>${c[S.lang][0]}</dt><dd>${c[S.lang][1]}</dd>`).join('')}</dl></section>
  ${S.plan ? `<div class="acts"><button class="txt" data-a="resetPlan">${t('plReset')}</button></div>` : ''}`;
}

/* ---------- frame and routing ---------- */
const topbar = () => `<div class="bar"><span class="brand">${t('app')}</span><button class="lang" data-a="lang" lang="${S.lang === 'ar' ? 'en' : 'ar'}"><span>${t('other')}</span></button><button class="gear" data-a="settings" aria-label="${t('settings')}">${I.gear}</button></div>`;
const TABS = ['today', 'progress', 'body', 'plan'];
const route = () => { const [v, id] = location.hash.slice(1).split('/'); return { v: ['today', 'progress', 'body', 'plan', 'lift', 'stats', 'cardio'].includes(v) ? v : 'today', id: decodeURIComponent(id || '') }; };
let shown = '';
function render(keep) {
  t = make(S.lang);
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr'; document.title = t('app');
  const r = route(), main = $('#view'), y = scrollY;
  const html = { today: viewToday, progress: viewProgress, body: viewBody, plan: viewPlan, lift: () => viewLift(r.id), stats: () => viewProgressLift(r.id), cardio: viewCardio }[r.v]();
  if (html == null) { location.replace('#today'); return; }
  const open = keep ? $$('details', main).map((d) => d.open) : null;
  main.innerHTML = html;
  if (open) $$('details', main).forEach((d, i) => { if (open[i] != null) d.open = open[i]; });
  const solo = ['lift', 'stats', 'cardio'].includes(r.v), tab = r.v === 'lift' || r.v === 'cardio' ? 'today' : r.v === 'stats' ? 'progress' : r.v;
  document.body.classList.toggle('solo', solo);
  $('#tabs').innerHTML = TABS.map((v) => `<button data-a="tab" data-v="${v}"${v === tab ? ' aria-current="page"' : ''}><i>${I[v]}</i>${t(v)}</button>`).join('');
  drawCharts(); if (r.v === 'body') wireRuler();
  centre();
  if (r.v === 'today') ui.slid = null;
  const here = location.hash;
  scrollTo(0, keep || here === shown ? y : 0);
  if (here !== shown && shown) main.focus({ preventScroll: true });
  shown = here;
  try { localStorage.setItem('hadid-at', JSON.stringify({ h: here, d: ui.date, t: Date.now() })); } catch { /* storage is off */ }
  awake(); paintRest();
}
/* Bring the chosen day into view in the row of days. */
function centre() { const b = $('.pick [aria-pressed=true]'), p = b?.parentElement; if (p) p.scrollLeft += b.getBoundingClientRect().left + b.offsetWidth / 2 - p.getBoundingClientRect().left - p.clientWidth / 2; }
const go = (h) => { if (location.hash === h) render(); else location.hash = h; };

/* ---------- sheets and messages ---------- */
const sheet = $('#sheet');
function openSheet(title, body, wire) {
  sheet.innerHTML = `<div class="sh"><header><h2>${title}</h2><button data-a="close" aria-label="${t('close')}">${I.x}</button></header>${body}</div>`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  wire?.(sheet);
}
const closeSheet = () => sheet.open && sheet.close();
sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });
let toastT;
function toast(msg, { undo, hot, top } = {}) {
  const el = $('#toast');
  el.className = hot ? 'hot' : top ? 'top' : '';
  el.replaceChildren(Object.assign(document.createElement('span'), { textContent: msg }));
  if (undo) { const b = Object.assign(document.createElement('button'), { textContent: t('undo') }); b.onclick = () => { el.hidden = true; undo(); }; el.append(b); }
  el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, undo ? 6000 : 3200);
}
/* Keep a copy, change, and offer to put it back. */
function undoable(msg, change) { const old = structuredClone(S); change(); commit(); render(true); toast(msg, { undo: () => { S = old; commit(); render(true); } }); }
function ask(title, text, yes, fn, red) {
  openSheet(title, `<p>${text}</p><div class="btns"><button class="btn${red ? ' red' : ''}" id="yes">${yes}</button><button class="btn line" data-a="close">${t('cancel')}</button></div>`, (s) => { $('#yes', s).onclick = () => { closeSheet(); fn(); }; });
}
function summary() {
  const k = ui.date, l = S.logs[k], ex = dayEx(k), sets = Object.values(l?.ex || {}).reduce((a, e) => a + okSets(e).length, 0), time = l?.start && l.end ? Math.round((l.end - l.start) / 6e4) : 0;
  const pr = ex.reduce((a, e) => a + records(e, k).filter(Boolean).length, 0), ups = ex.filter((e) => okSets(l?.ex[e.id]).length).map((e) => [e, verdict(e, k)]).filter(([, v]) => v.kind === 'up');
  openSheet(t('sumTitle'), `<p class="mut">${esc(dayName(dayFor(k)))}${sep()}${dFull(k)}</p><dl class="facts" style="margin-top:16px"><div><dt>${t('sumVol')}</dt><dd>${volTxt(l ? logVolume(k) : 0)}</dd></div><div><dt>${t('sumSets')}</dt><dd>${L(sets)}</dd></div><div><dt>${t('sumPr')}</dt><dd>${L(pr)}</dd></div>${time > 0 && time < 360 ? `<div><dt>${t('sumTime')}</dt><dd>${L(time)} ${t('min')}</dd></div>` : ''}</dl>
    <div style="margin-top:24px">${ups.length ? `<h2 class="h2">${t('sumNext')}</h2><ul class="hist">${ups.map(([e, v]) => `<li><span>${esc(nameOf(e))}</span><b><mark>${loadTxt(e, v.w)}</mark></b></li>`).join('')}</ul>` : `<p>${t('sumNone')}</p>`}</div><div class="btns"><button class="btn" data-a="close">${t('done')}</button></div>`);
}
function settings() {
  const sw = (k, l) => `<button class="sw" role="switch" aria-checked="${S[k]}" data-a="toggle" data-k="${k}">${t(l)}<i></i></button>`;
  const seg = (k, o) => `<div class="seg">${o.map(([v, l]) => `<button data-a="opt" data-k="${k}" data-v="${v}" aria-pressed="${S[k] === v}">${l}</button>`).join('')}</div>`;
  openSheet(t('settings'), `<div class="f"><span class="lab">${t('sLang')}</span>${seg('lang', [['ar', 'عربي'], ['en', 'English']])}</div><div class="f"><span class="lab">${t('sUnit')}</span>${seg('unit', [['kg', t('kg')], ['lb', t('lb')]])}</div>
    <div class="f"><label class="lab" for="sstart">${t('sStart')}</label><input class="inp" type="date" id="sstart" value="${S.start ?? monday(today())}" max="${today()}"><span class="mut small">${t('sStartNote')}</span></div>
    <div style="margin-top:12px">${sw('sound', 'sSound')}${sw('awake', 'sAwake')}</div>
    <div class="f" style="margin-top:22px"><span class="lab">${t('sBackup')}</span><p class="mut small">${t('sBackupNote')} ${t('sLast', { d: S.backup ? dShort(S.backup) : t('never') })}</p><div class="two"><button class="btn" data-a="export">${t('sExport')}</button><button class="btn line" data-a="import">${t('sImport')}</button></div></div>
    <p class="small" id="off" style="margin-top:22px"></p><button class="txt" data-a="erase" style="color:var(--red)">${t('sErase')}</button>`, async (s) => {
    $('#sstart', s).onchange = (e) => { if (e.target.value) { S.start = e.target.value; S.cardioFrom = null; commit(); render(true); } };
    const ok = !!navigator.serviceWorker?.controller && (await caches.keys().catch(() => [])).find((k) => k.startsWith('hadid-'));
    const o = $('#off', s); if (o) { o.textContent = ok ? `${t('offYes')}${sep()}${t('ver', { n: L(ok.slice(6)) })}` : t('offNo'); o.className = 'small' + (ok ? '' : ' mut'); }
  });
}
function editSheet(id, day) {
  const e = id ? findEx(id) : { id: '', en: '', ar: '', sets: 3, lo: 8, hi: 12, rir: [1, 2], rest: [90, 90], eq: 'load', m: 'chest', day }, i = id ? planOf(e.day).filter((x) => !x.off).findIndex((x) => x.id === id) : -1, f = (k, l, v, m = 'numeric') => `<div class="f"><label class="lab" for="e-${k}">${t(l)}</label><input class="inp" id="e-${k}" inputmode="${m}" value="${v}" autocomplete="off"></div>`;
  openSheet(id ? t('plEdit') : t('plNew'), `<div class="f"><label class="lab" for="e-name">${t('fName')}</label><input class="inp" id="e-name" maxlength="80" value="${esc(id ? nameOf(e) : '')}" autocomplete="off"></div>
    <div class="f3">${f('sets', 'fSets', e.sets)}${f('lo', 'fLo', e.lo)}${f('hi', 'fHi', e.hi)}</div>
    <div class="f2">${f('rest', 'fRest', e.rest[0] === e.rest[1] ? e.rest[0] : e.rest.join('-'), 'text')}${f('step', 'fStep', stepOf(e), 'decimal')}</div>
    <div class="f"><label class="lab" for="e-eq">${t('fType')}</label><select class="inp" id="e-eq">${[['load', 'tyLoad'], ['bar', 'tyBar'], ['bw', 'tyBw']].map(([v, l]) => `<option value="${v}"${e.eq === v ? ' selected' : ''}>${t(l)}</option>`).join('')}</select></div>
    <div id="e-barw"${e.eq === 'bar' ? '' : ' hidden'}>${f('bar', 'fBar', barOf(e), 'decimal')}</div>
    <div class="f"><label class="lab" for="e-m">${t('fMuscle')}</label><select class="inp" id="e-m">${Object.entries(MUSCLES).map(([v, n]) => `<option value="${v}"${e.m === v ? ' selected' : ''}>${n[S.lang === 'ar' ? 1 : 0]}</option>`).join('')}</select></div>
    <div class="btns"><button class="btn" id="e-ok">${t('save')}</button>${id ? `<div class="pair"><button class="btn line" data-a="move" data-id="${id}" data-n="-1"${i <= 0 ? ' hidden' : ''}>${t('up')}</button><button class="btn line" data-a="move" data-id="${id}" data-n="1"${i === planOf(e.day).filter((x) => !x.off).length - 1 ? ' hidden' : ''}>${t('down')}</button></div><button class="txt" data-a="removeEx" data-id="${id}" style="color:var(--red);justify-self:center">${t('remove')}</button>` : ''}</div>`, (s) => {
    const v = (k) => $('#e-' + k, s).value, int = (k, d, a, b) => Math.min(b, Math.max(a, Math.round(parse(v(k)) ?? d)));
    $('#e-eq', s).onchange = () => { $('#e-barw', s).hidden = v('eq') !== 'bar'; };
    $('#e-ok', s).onclick = () => {
      const name = v('name').trim();
      if (!name) { toast(t('fBad')); $('#e-name', s).focus(); return; }
      const P = editPlan(), x = id ? P[e.day].find((q) => q.id === id) : { id: 'x' + Date.now().toString(36), en: name, ar: name, rir: [1, 2] };
      if (id && name !== nameOf(e)) { if (x.en === x.ar) x.en = x.ar = name; else x[S.lang] = name; }
      const lo = int('lo', x.lo ?? 8, 1, 100), hi = int('hi', x.hi ?? 12, 1, 100), rest = (v('rest').replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660).match(/\d+/g) || [90]).map((n) => Math.min(900, +n)).slice(0, 2), step = parse(v('step'));
      Object.assign(x, { sets: int('sets', 3, 1, 12), lo: Math.min(lo, hi), hi: Math.max(lo, hi), rest: [Math.min(...rest), Math.max(...rest)], eq: v('eq'), m: v('m') });
      if (step > 0 && step <= 100 && step !== stepOf(x)) x.step = { ...x.step, [S.unit]: step };
      if (x.eq === 'bar') { const b = parse(v('bar')); if (b != null && b >= 0 && b <= 200 && b !== barOf(x)) x.bar = toKg(b); }
      if (!id) { P[day].push(x); ui.openDay = day; }
      commit(); closeSheet(); render(true);
    };
  });
}

/* ---------- rest timer ---------- */
let rest = null, beeped = false, audio = null;
try { const r = JSON.parse(localStorage.getItem('hadid-rest')); if (r && r.end > Date.now() - 6e4) rest = r; } catch { /* nothing to resume */ }
const keepRest = () => { try { rest ? localStorage.setItem('hadid-rest', JSON.stringify(rest)) : localStorage.removeItem('hadid-rest'); } catch { /* storage is off */ } };
function startRest([a, b]) { if (!b) return; const n = Date.now(); rest = { from: n, min: n + a * 1e3, end: n + b * 1e3 }; beeped = false; keepRest(); paintRest(); }
/* Phones allow sound only after a tap, so it is woken by the tap that starts the timer. */
function sound() { if (!audio) try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* no sound */ } audio?.resume?.().catch(() => {}); }
function beep(notes = [880, 880, 1175]) {
  if (!S.sound || !audio) return;
  try { const t0 = audio.currentTime; notes.forEach((f, i) => { const d = i * 0.22; const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.35, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.18); o.connect(g).connect(audio.destination); o.start(t0 + d); o.stop(t0 + d + 0.2); }); navigator.vibrate?.([120, 80, 120]); } catch { /* sound is a bonus */ }
}
function paintRest() {
  const host = $('#rest'), now = Date.now();
  if (rest && now > rest.end + 6e4) { rest = null; keepRest(); }
  document.body.classList.toggle('resting', !!rest);
  /* On a lift the timer is always there: waiting, with this lift's rest, until a set is ticked or Start is tapped. */
  const e = !rest && route().v === 'lift' ? lift() : null;
  host.hidden = !rest && !e;
  host.classList.toggle('idle', !!e);
  document.body.classList.toggle('dock', !!rest || !!e);
  if (e) {
    host.classList.remove('go');
    if (host.dataset.l !== S.lang + 'idle') { host.dataset.l = S.lang + 'idle'; host.innerHTML = `<div><span><b class="num tm"></b><small>${t('restWait')}</small></span><button data-a="restSet" data-n="-15" dir="ltr" aria-label="${t('less')}">−15</button><button data-a="restSet" data-n="15" dir="ltr" aria-label="${t('more')}">+15</button><button data-a="restStart">${t('restStart')}</button></div>`; }
    $('.tm', host).textContent = L(clock(e.rest[1]));
  }
  if (!rest) return;
  const left = Math.max(0, Math.ceil((rest.end - now) / 1e3)), over = left === 0;
  if (over && !beeped) { beeped = true; if (now - rest.end < 3e3) beep(); }
  if (host.dataset.l !== S.lang + 'run') { host.dataset.l = S.lang + 'run'; host.innerHTML = `<div><span class="bar2"><i></i></span><span><b class="num tm" role="timer"></b><small></small></span><button data-a="rest" data-n="-15" dir="ltr">−15</button><button data-a="rest" data-n="15" dir="ltr">+15</button><button data-a="rest" data-n="0"></button></div>`; }
  host.classList.toggle('go', over);
  $('.tm', host).textContent = L(clock(left));
  $('small', host).textContent = now >= rest.min || over ? t('restGo') : t('restLabel');
  host.querySelector('[data-n="0"]').textContent = over ? t('done') : t('skip');
  $('.bar2 i', host).style.transform = `scaleX(${Math.max(0, Math.min(1, (rest.end - now) / (rest.end - rest.from)))})`;
}

/* ---------- guided cardio ---------- */
let run = null, warned = -1;
try { const r = JSON.parse(localStorage.getItem('hadid-cardio')); if (coach.valid(r) && !r.saved) run = r; } catch { /* nothing to resume */ }
const keepRun = () => { try { run ? localStorage.setItem('hadid-cardio', JSON.stringify(run)) : localStorage.removeItem('hadid-cardio'); } catch { /* storage is off */ } awake(); };
const runMin = () => Math.round(coach.spent(run, Date.now()) / 6e4);
function logCardio(k, min, ok) { const l = (S.logs[k] ??= { day: dayFor(k), ex: {}, ...(inDeload(k) ? { deload: true } : {}) }); l.cardio = { min, ok }; S.start ??= monday(k); commit(); }
/* Logs the minutes really done, on the day the session was started from. */
function bank() { const m = runMin(); if (m) logCardio(run.k, m, true); }
function leaveRun() { ui.date = run?.k ?? ui.date; ui.week = monday(ui.date); run = null; keepRun(); go('#today'); }
function viewCardio() {
  if (!run) return null;
  const now = Date.now(), x = run.segs[run.i], y = run.segs[run.i + 1], at = coach.round(run), stairs = coach.machine(x) === 'stairs';
  const top = (name) => `<div class="xtop"><button class="flip" data-a="${run.saved ? 'cLeave' : 'back'}" aria-label="${t('back')}">${I.prev}</button><span>${name}</span><i></i></div>`;
  if (run.over != null) {
    const n = count(S.lang, runMin(), 'minute');
    return `<div class="coach hot">${top('')}<section class="now"><h1>${t('cFin')}</h1><p>${run.saved ? t('cFinT', { n }) : t('cFinQ')}</p></section>
      <div class="ctl">${run.saved ? `<button class="btn" data-a="cLeave">${t('done')}</button>` : `<button class="btn" data-a="cSave">${t('cFinYes', { n })}</button><button class="btn line" data-a="cLeave">${t('cFinNo')}</button>`}</div></div>`;
  }
  const val = (v, l) => `<span><b class="num">${L(v)}</b><small>${l}</small></span>`;
  const what = run.wait ? t(stairs ? 'cToStairs' : 'cToWalk') : t('c_' + x.as), then = !y ? t('cLast') : t('cNext', { s: coach.machine(x) === coach.machine(y) ? stepTxt(y) : t(coach.machine(y) === 'stairs' ? 'onStairs' : 'onWalk') });
  const sub = run.wait ? t('cSetTo') : run.end == null ? t('cPaused') : at ? t('cRound', { a: L(at), b: L(run.reps) }) : '';
  return `<div class="coach${!run.wait && (x.as === 'h' || x.as === 's') ? ' hot' : ''}${run.end == null ? ' still' : ''}">${top(t(stairs ? 'onStairs' : 'onWalk'))}
    <section class="now" aria-live="polite"><h1>${what}</h1><p>${sub}</p><div class="vals${stairs ? ' one' : ''}">${stairs ? val(speedOf(x), t('level')) : val(speedOf(x), t('speed')) + val(x.up + '%', t('incline'))}</div>${adjust(coach.machine(x))}</section>
    <div class="clock"><b class="num" id="ctm" role="timer">${L(clock(Math.ceil(coach.left(run, now) / 1e3)))}</b><p id="cnext">${then}</p></div>
    <div class="track" dir="ltr" aria-hidden="true">${run.segs.map((s, i) => `<i class="${i < run.i ? 'was' : i === run.i ? 'is' : ''}" style="flex-grow:${s.min};height:${Math.round(((effort(s) - 1.4) / 7) * 100)}%"></i>`).join('')}</div>
    <div class="ctl"><p class="small">${run.wait && !run.i && S.sound ? t('cSound') : `<span id="call">${t('cLeft', { n: L(clock(Math.ceil(coach.leftAll(run, now) / 1e3))) })}</span>`}</p>
      <button class="btn" data-a="cPause">${t(run.wait ? 'cReady' : run.end == null ? 'cResume' : 'cPause')}</button>
      <div class="two"><button class="btn line" data-a="cSkip">${t('cSkip')}</button><button class="btn line" data-a="cEnd">${t('cEnd')}</button></div></div></div>`;
}
function tickRun() {
  const now = Date.now(), was = run.segs[run.i], at = coach.advance(run, now), here = route().v === 'cardio';
  if (at != null) {
    const x = run.segs[run.i], over = run.over != null;
    /* Seen to its end, it is saved. Ended while the app was closed, it asks first. */
    if (over && now - at < 12e4) { bank(); run.saved = true; }
    keepRun();
    if (now - at < 3e3) beep(over || run.wait || effort(x) > effort(was) ? undefined : [1175, 880]);
    if (here) render(true);
    else { toast(over ? t('cFin') : run.wait ? t(coach.machine(x) === 'stairs' ? 'cToStairs' : 'cToWalk') : stepTxt(x), { hot: true }); if (over) { if (run.saved) { run = null; keepRun(); } if (route().v === 'today') render(true); } }
    return;
  }
  const l = coach.left(run, now);
  if (run.end != null && l < 5e3 && warned !== run.end) { warned = run.end; if (l > 3e3) beep([660]); }
  if (!here || run.over != null) return;
  const tm = $('#ctm'), all = $('#call');
  if (tm) tm.textContent = L(clock(Math.ceil(l / 1e3)));
  if (all) all.textContent = t('cLeft', { n: L(clock(Math.ceil(coach.leftAll(run, now) / 1e3))) });
  $('.coach')?.classList.toggle('soon', run.end != null && l <= 1e4);
}
setInterval(() => { if (rest) paintRest(); if (run?.end != null) tickRun(); }, 250);

/* Screen stays on while a workout is open. */
let lock = null;
async function awake() {
  const want = S.awake && document.visibilityState === 'visible' && (route().v === 'lift' || !!rest || run?.end != null);
  try { if (want && !lock) { lock = await navigator.wakeLock?.request('screen') ?? null; lock?.addEventListener('release', () => { lock = null; }); } else if (!want && lock) { await lock.release(); lock = null; } } catch { lock = null; }
}

/* ---------- backup ---------- */
async function exportData() {
  S.backup = today(); commit();
  const file = new File([JSON.stringify({ app: 'hadid', ...S }, null, 1)], `hadid-${today()}.json`, { type: 'application/json' });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
}
function importData() {
  const i = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
  i.id = 'file'; i.hidden = true; $('#file')?.remove(); document.body.append(i);
  i.onchange = async () => {
    let raw = null;
    try { raw = JSON.parse(await i.files[0].text()); } catch { /* not JSON */ }
    i.remove();
    if (raw?.app !== 'hadid') { closeSheet(); toast(t('sBad')); return; }
    const n = clean(raw);
    ask(t('sImport'), t('sImportQ', { n: count(S.lang, Object.keys(n.logs).length, 'workout'), b: count(S.lang, Object.keys(n.body).length, 'weighin') }), t('sImportYes'), () => undoable(t('sImported'), () => { S = { ...n, lang: S.lang }; ui.bodyVal = null; }));
  };
  i.click();
}

/* ---------- actions ---------- */
const lift = () => { const id = route().id; return dayEx(ui.date).find((e) => e.id === id) ?? findEx(id); };
const act = {
  tab: (d) => { if (d.v === 'today') { ui.date = today(); ui.week = monday(ui.date); } if (d.v === 'body') { ui.bodyVal = null; ui.bodyDate = ''; } go('#' + d.v); },
  back: () => { const r = route(); if (r.v === 'stats') { if (ui.from) { const f = ui.from; ui.from = null; go(f); } else go('#progress'); } else if (ui.backTo) { const b = ui.backTo; ui.backTo = null; ui.date = today(); ui.week = monday(ui.date); go(b); } else go('#today'); },
  lang: () => { S.lang = S.lang === 'ar' ? 'en' : 'ar'; commit(); render(true); },
  settings, summary, close: closeSheet, export: exportData, import: importData,
  hint: () => { S.hint = false; commit(); render(true); },
  toggle: (d, b) => { S[d.k] = !S[d.k]; b.setAttribute('aria-checked', S[d.k]); commit(); awake(); },
  opt: (d) => { S[d.k] = d.v; ui.bodyVal = null; commit(); render(true); settings(); },
  erase: () => ask(t('sErase'), t('sEraseQ'), t('sEraseYes'), () => undoable(t('sErased'), () => { S = { ...blank(), lang: S.lang, unit: S.unit, hint: false }; ui.pick = {}; ui.bodyVal = null; run = null; keepRun(); }), true),
  week: (d) => { ui.week = plus(ui.week, +d.n); ui.date = ui.week === monday(today()) ? today() : ui.week; render(true); },
  day: (d) => { ui.date = d.k; render(true); },
  change: () => {
    const k = ui.date, cur = dayFor(k);
    openSheet(t('changeTitle'), `${S.logs[k] && trained(S.logs[k]) ? `<p class="mut">${t('changeNote')}</p>` : ''}<div class="opts">${[1, 2, 3, 4, 5, 6].map((d) => `<button data-a="setDay" data-d="${d}"><b>${d === cur ? `<mark>${esc(dayName(d))}</mark>` : esc(dayName(d))}</b><span class="mut small">${S.lang === 'ar' ? PLAN[d].subAr : PLAN[d].subEn}</span></button>`).join('')}</div>`);
  },
  setDay: (d) => { const k = ui.date, n = +d.d; ui.pick[k] = n; if (S.logs[k]) { S.logs[k].day = n; commit(); } closeSheet(); render(); },
  doToday: (d) => { const k = today(); ui.date = k; ui.week = monday(k); act.setDay(d); },
  open: (d) => { if (ui.date > today()) { ui.from = '#today'; go('#stats/' + d.id); return; } go('#lift/' + d.id); },
  go: (d) => { location.replace('#lift/' + d.id); },
  lift: (d) => { ui.from = route().v === 'lift' ? location.hash : null; go('#stats/' + d.id); },
  editLog: (d) => { ui.date = d.k; ui.week = monday(d.k); ui.backTo = '#stats/' + d.id; go('#lift/' + d.id); },
  pday: (d) => { ui.day = +d.d; render(true); }, metric: (d) => { ui.metric = d.v; render(true); }, range: (d) => { ui.range = +d.v; render(true); },
  nudge: (d, b) => {
    const e = lift(), j = +b.closest('[data-j]').dataset.j, g = entry(e, ui.date), s = g.sets[j], up = +d.n;
    if (d.f === 'r') s.r = Math.max(0, (s.r ?? (up > 0 ? e.lo - 1 : e.lo + 1)) + up);
    else { const st = stepOf(e), neg = g.neg ?? s.w < 0, v = s.w == null ? null : Math.abs(toDisp(s.w)); let n = v == null ? (e.eq === 'bar' ? barOf(e) : st) : Math.max(0, round(v + up * st)); if (neg) n = -n; putWeight(g, j, toKg(n)); }
    commit(); paintSets(e);
  },
  tick: (d, b) => {
    const e = lift(), k = ui.date, j = +b.closest('[data-j]').dataset.j, g = entry(e, k), s = g.sets[j];
    sound();
    if (!s.ok && s.w == null) { commit(); toast(t('needW'), { top: true }); $(`[data-j="${j}"] input[data-f=w]`)?.focus(); return; }
    if (!s.ok && !s.r) s.r = ghost(e, g.sets, j);
    const was = exDone(e, k);
    s.ok = !s.ok;
    if (s.ok && live(k)) delete S.logs[k].end;
    if (s.ok) startRest(e.rest);
    if (!trained(S.logs[k])) delete S.logs[k].start;
    commit();
    if (!was && exDone(e, k)) ui.slid = e.id;
    render(true);
    if (s.ok && records(e, k)[j]) toast(`${t('record')}: ${setsTxt(e, [{ w: toDisp(s.w), r: s.r }])}`, { hot: true });
    $(`[data-j="${j}"] .ck`)?.focus({ preventScroll: true });
  },
  addSet: () => { const g = entry(lift(), ui.date), l = g.sets.at(-1); g.sets.push({ w: l?.w ?? null, r: l?.r ?? null, ok: false }); commit(); render(true); },
  dropSet: () => { const e = lift(), g = entry(e, ui.date); if (g.sets.length > 1) { g.sets.pop(); commit(); render(true); } },
  neg: (d) => { const g = entry(lift(), ui.date); g.neg = d.v === '1'; g.sets.forEach((s) => { if (s.w) s.w = (g.neg ? -1 : 1) * Math.abs(s.w); }); if (!g.neg) delete g.neg; commit(); render(true); },
  rir: (d) => { const g = entry(lift(), ui.date); g.rir = g.rir === +d.v ? undefined : +d.v; commit(); render(true); },
  cardio: () => { const k = ui.date, ok = !S.logs[k]?.cardio?.ok; if (ok && run?.k === k) { run = null; keepRun(); } logCardio(k, cardioMin(k), ok); render(true); },
  cStart: () => { sound(); if (run && !run.saved && run.k !== ui.date) bank(); rest = null; keepRest(); run = coach.begin(ui.date, cardioFor(ui.date), WARM, COOL); keepRun(); go('#cardio'); },
  cOpen: () => { sound(); go('#cardio'); },
  cPause: () => { sound(); const n = Date.now(); run.end == null ? coach.resume(run, n) : coach.pause(run, n); keepRun(); render(true); },
  cSkip: () => { sound(); coach.next(run, Date.now()); if (run.over != null) { bank(); run.saved = true; } keepRun(); render(true); },
  cEnd: () => { const m = runMin(); ask(t('cEnd'), m ? t('cEndQ', { n: count(S.lang, m, 'minute') }) : t('cEndNone'), t(m ? 'cEndYes' : 'cEnd'), () => { if (run && !run.saved) bank(); leaveRun(); }); },
  cSave: () => { bank(); leaveRun(); },
  cLeave: () => leaveRun(),
  cHelp: () => { const k = ui.date, d = dayFor(k), now = stageNo(k); openSheet(t('cHard'), `<div class="paced"><b>${t(stagesOf(d)[now].steps[0].lv ? 'pStairs' : 'pWalk')}</b><p>${stageTxt(stagesOf(d)[now])}</p>${adjust(coach.machine(stagesOf(d)[now].steps[0]))}</div>${tips()}<h2 class="h2" style="margin-top:26px">${t('cPick')}</h2><p class="mut small">${t('cPickNote')}</p><div class="opts">${stagesOf(d).map((st, i) => `<button data-a="cStage" data-i="${i}"><b>${i === now ? `<mark>${weeksTxt(i)}</mark>` : weeksTxt(i)}</b><span class="mut small">${stageTxt(st)}</span></button>`).join('')}</div>`); },
  climb: (d) => { S.climb = d.v === '1'; commit(); render(true); },
  pace: (d) => { const [lo, hi] = PACE[d.m]; S.pace[d.m] = Math.min(hi, Math.max(lo, S.pace[d.m] + +d.n)); commit(); render(true); if (sheet.open) act.cHelp(); },
  cStage: (d) => { const i = +d.i; S.start ??= monday(today()); S.cardioFrom = { k: monday(today()), w: WEEKS[i][0] }; commit(); closeSheet(); render(true); toast(t('cSet', { a: L(WEEKS[i][0]), b: L(WEEKS[i][1]) })); },
  finish: () => { const l = S.logs[ui.date]; if (live(ui.date)) l.end = Date.now(); rest = null; keepRest(); commit(); render(true); summary(); },
  bsave: () => {
    const inp = $('[data-f=bval]'), v = parse(inp.value), k = ui.bodyDate || today();
    if (v != null && v >= 20 && v <= 600) ui.bodyVal = round(v, 1);
    S.body[k] = toKg(ui.bodyVal); commit(); render(true); toast(`${t('bSaved')}: ${wt(ui.bodyVal, 1)}`);
  },
  bpick: (d) => { ui.bodyDate = d.k; ui.bodyVal = null; render(); scrollTo(0, 0); },
  bdel: (d) => undoable(t('bDeleted'), () => { delete S.body[d.k]; ui.bodyVal = null; }),
  ball: () => { ui.bodyAll = true; render(true); },
  goal: () => openSheet(t('bGoal'), `<div class="f"><label class="lab" for="g">${t('bInput')} (${unit()})</label><input class="inp num" id="g" inputmode="decimal" value="${S.goal ? n1(toDisp(S.goal), 1) : ''}" autocomplete="off"></div><div class="btns"><button class="btn" id="gok">${t('save')}</button>${S.goal ? `<button class="btn line" id="gno">${t('goalClear')}</button>` : ''}</div>`, (s) => {
    $('#gok', s).onclick = () => { const v = parse($('#g', s).value); if (v == null || toKg(v) < 20 || toKg(v) > 400) { $('#g', s).focus(); return; } S.goal = toKg(v); commit(); closeSheet(); render(true); };
    const no = $('#gno', s); if (no) no.onclick = () => { S.goal = null; commit(); closeSheet(); render(true); };
  }),
  edit: (d) => editSheet(d.id), addEx: (d) => editSheet(null, +d.d),
  move: (d) => { const e = findEx(d.id), P = editPlan()[e.day], on = P.filter((x) => !x.off), i = on.findIndex((x) => x.id === d.id), o = on[i + +d.n]; if (!o) return; const a = P.findIndex((x) => x.id === d.id), b = P.indexOf(o); [P[a], P[b]] = [P[b], P[a]]; commit(); render(true); editSheet(d.id); },
  removeEx: (d) => { closeSheet(); const n = nameOf(findEx(d.id)); if (route().v !== 'plan') go('#plan'); undoable(`${t('plRemoved')}: ${n}`, () => { const e = findEx(d.id); ui.openDay = e.day; editPlan()[e.day].find((x) => x.id === d.id).off = true; }); },
  restore: (d) => { const e = findEx(d.id); delete editPlan()[e.day].find((x) => x.id === d.id).off; ui.openDay = e.day; commit(); render(true); },
  resetPlan: () => ask(t('plReset'), t('plResetQ'), t('plRestore'), () => undoable(t('plReset'), () => { S.plan = null; })),
  deload: (d) => { S.deload = d.v === '1' ? today() : null; const l = S.logs[today()]; if (l) { if (d.v === '1') l.deload = true; else delete l.deload; } commit(); render(true); },
  restStart: () => { sound(); startRest(lift().rest); awake(); },
  restSet: (d) => { const e = lift(), x = editPlan()[e.day].find((q) => q.id === e.id), max = Math.min(600, Math.max(15, x.rest[1] + +d.n)); x.rest = [Math.min(x.rest[0], max), max]; commit(); render(true); },
  rest: (d) => { const n = +d.n; if (!n) rest = null; else if (rest) { const now = Date.now(); rest.end = Math.max(now, rest.end) + n * 1e3; if (rest.end <= now) rest.end = now; if (rest.end > now) beeped = false; } keepRest(); paintRest(); awake(); },
};
/* A new weight carries down to the sets that are still to do. */
function putWeight(g, j, kg) { g.sets[j].w = kg; for (let i = j + 1; i < g.sets.length; i++) if (!g.sets[i].ok) g.sets[i].w = kg; }
/* Refresh numbers in place, so the keyboard and focus stay put. */
function paintSets(e) {
  const rs = rows(e, ui.date);
  $$('#sets > li').forEach((li, j) => {
    const s = rs[j], [w, r] = [$('input[data-f=w]', li), $('input[data-f=r]', li)];
    if (document.activeElement !== w) w.value = s.w == null ? '' : n1(Math.abs(toDisp(s.w))).replace(/,/g, '');
    if (document.activeElement !== r) r.value = s.r ?? '';
    r.placeholder = ghost(e, rs, j);
    $('.gauge', li).classList.toggle('top', s.r >= e.hi);
    $('.gauge', li).style.setProperty('--p', (s.r == null ? 0 : Math.max(0, Math.min(1, (s.r - e.lo + 1) / (e.hi - e.lo + 1))) * 100) + '%');
  });
  const p = $('#plates'); if (p) p.innerHTML = platesFor(e, rs);
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a]'), typing = document.activeElement;
  if (!b || b.disabled) return;
  /* On iPhone a tap on a button leaves the field open: close it first, so what was typed counts and the keyboard goes. */
  if (typing !== b && typing?.matches?.('input, textarea')) typing.blur();
  act[b.dataset.a]?.(b.dataset, b);
});
/* Keep numbers as they are typed. An empty field waits for the change event, since it may be on its way to a new number. */
document.addEventListener('input', (ev) => {
  const i = ev.target, f = i.dataset?.f, v = parse(i.value);
  if ((f !== 'w' && f !== 'r') || v == null || (f === 'r' && v < 1)) return;
  const g = entry(lift(), ui.date), j = +i.closest('[data-j]').dataset.j, s = g.sets[j];
  if (f === 'r') s.r = Math.min(500, Math.round(v)); else putWeight(g, j, toKg(Math.min(2000, Math.abs(v)) * ((g.neg ?? s.w < 0) ? -1 : 1)));
  commit();
});
/* A tapped number is selected whole, so typing replaces it. The tap itself does it, before any key can arrive; the timer is for moving between fields without a tap. */
let landed = null;
document.addEventListener('click', (ev) => { if (landed && ev.target === landed) landed.setSelectionRange?.(0, 99); landed = null; }, true);
document.addEventListener('focusin', (ev) => { const i = ev.target; if (i.matches?.('.step input, [data-f=bval], [data-f=cardio]')) { landed = i; const v = i.value; setTimeout(() => { if (i.value === v) i.setSelectionRange?.(0, 99); }); } });
document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.matches?.('input')) ev.target.blur(); });
document.addEventListener('change', (ev) => {
  const i = ev.target, f = i.dataset?.f;
  if (f === 'w' || f === 'r') {
    const e = lift(), j = +i.closest('[data-j]').dataset.j, g = entry(e, ui.date), v = parse(i.value), s = g.sets[j];
    if (f === 'r') s.r = v == null ? null : Math.min(500, Math.max(0, Math.round(v)));
    else { const neg = g.neg ?? s.w < 0; const kg = v == null ? null : toKg(Math.min(2000, Math.abs(v)) * (neg ? -1 : 1)); if (kg == null) s.w = null; else putWeight(g, j, kg); }
    if (s.w == null || !s.r) s.ok = false;
    commit();
    const row = i.closest('[data-j]'); $('.ck', row).setAttribute('aria-pressed', s.ok);
    setTimeout(() => paintSets(e));
  } else if (f === 'note') { const g = entry(lift(), ui.date); g.note = i.value.trim().slice(0, 500); commit(); }
  else if (f === 'cardio') { const k = ui.date, v = parse(i.value), l = (S.logs[k] ??= { day: dayFor(k), ex: {} }); l.cardio = { min: Math.min(600, Math.max(0, Math.round(v ?? minutes(cardioFor(k))))), ok: !!l.cardio?.ok }; i.value = l.cardio.min; commit(); }
  else if (f === 'bdate') { if (i.value && i.value <= today()) { ui.bodyDate = i.value === today() ? '' : i.value; ui.bodyVal = null; render(true); } }
});
document.addEventListener('toggle', (ev) => { if (ev.target.classList?.contains('pday')) ui.openDay = ev.target.open ? +ev.target.dataset.d : ui.openDay === +ev.target.dataset.d ? null : ui.openDay; }, true);
addEventListener('hashchange', () => { closeSheet(); render(); });
addEventListener('storage', (e) => { if (e.key === 'hadid') { S = load(); render(true); } });
let opened = today();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') { document.activeElement?.blur?.(); return; }
  paintRest(); awake();
  /* A new day opens on the new day, unless a workout that ran past midnight is still going. */
  const busy = ui.date !== today() && live(ui.date);
  if (today() !== opened && !busy) { if (ui.date === opened) { ui.date = today(); ui.week = monday(ui.date); } opened = today(); ui.bodyVal = null; if (route().v !== 'lift') render(); }
});

/* ---------- start ---------- */
ui.date = today(); ui.week = monday(ui.date);
try {
  const p = JSON.parse(localStorage.getItem('hadid-at')), updated = location.search.includes('v=');
  if (updated) history.replaceState(null, '', location.pathname + location.hash);
  /* iOS drops apps from memory, and an update reloads the page: come back to the screen and the day that were open. */
  if (p && Date.now() - p.t < 30 * 6e4 && /^\d{4}-\d\d-\d\d$/.test(p.d) && (updated || (/^#(lift\/|cardio$)/.test(p.h) && (!location.hash || location.hash === p.h)))) {
    if (p.h) history.replaceState(null, '', p.h);
    ui.date = p.d; ui.week = monday(p.d);
  }
} catch { /* start fresh */ }
render();
document.fonts?.ready.then(centre);
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker, first = !sw.controller;
  let reg, asked = Date.now(), fresh = false;
  /* A new version shows itself: at once, or after the number being typed or the open sheet is done with. */
  const swap = () => { if (fresh && !run && !document.activeElement?.matches?.('input, textarea') && !$('#sheet').open) location.replace(`./?v=${Date.now()}${location.hash}`); };
  sw.addEventListener('controllerchange', () => { if (!first) { fresh = true; swap(); } });
  addEventListener('hashchange', swap);
  /* The phone can keep the app open for days, so look for a new version on coming back too. */
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; swap(); if (Date.now() - asked > 6e4) { asked = Date.now(); reg?.update().catch(() => {}); } });
  sw.register('sw.js').then((r) => { reg = r; }).catch(() => {});
}
