/* Everything the app remembers lives on this phone, under one key. Loads are stored in kilos. */
const KEY = 'hadid';
export const blank = () => ({ v: 1, lang: 'ar', unit: 'kg', start: null, plan: null, logs: {}, body: {}, goal: null, deload: null, cardioFrom: null, pace: { stairs: 0, walk: 0 }, climb: false, sound: true, awake: true, backup: null, hint: true });

/* How far the cardio speeds may be moved from the plan, for each machine. */
export const PACE = { stairs: [-2.5, 5], walk: [-1.5, 2] };

const DAY = /^\d{4}-\d\d-\d\d$/;
const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const pair = (v, lo, hi, d) => (Array.isArray(v) && num(v[0], lo, hi) != null && num(v[1], lo, hi) != null ? [Math.min(v[0], v[1]), Math.max(v[0], v[1])] : d);

function cleanEx(e) {
  if (!e || !str(e.id, 60) || !(str(e.en, 90) || str(e.ar, 90))) return null;
  const lo = num(e.lo, 1, 100) ?? 8, o = {
    id: str(e.id, 60), en: str(e.en, 90) || str(e.ar, 90), ar: str(e.ar, 90) || str(e.en, 90), m: str(e.m, 20),
    sets: Math.round(num(e.sets, 1, 12) ?? 3), lo: Math.round(lo), hi: Math.round(Math.max(lo, num(e.hi, 1, 100) ?? 12)),
    rir: pair(e.rir, 0, 6, [1, 2]), rest: pair(e.rest, 0, 900, [60, 90]), eq: ['load', 'bar', 'bw'].includes(e.eq) ? e.eq : 'load',
  };
  if (num(e.bar, 0, 100) != null) o.bar = e.bar;
  if (e.cue) o.cue = str(e.cue, 20);
  if (e.off) o.off = true;
  if (e.step) { o.step = {}; for (const u of ['kg', 'lb']) if (num(e.step[u], 0.1, 100)) o.step[u] = e.step[u]; }
  return o;
}

/* Takes anything (an old save, a backup file) and returns a state that the app can trust. */
export function clean(raw) {
  const o = blank();
  if (!raw || typeof raw !== 'object') return o;
  if (raw.lang === 'en') o.lang = 'en';
  if (raw.unit === 'lb') o.unit = 'lb';
  for (const k of ['start', 'deload', 'backup']) if (DAY.test(raw[k])) o[k] = raw[k];
  for (const k of ['sound', 'awake', 'hint']) if (raw[k] === false) o[k] = false;
  o.goal = num(raw.goal, 20, 400);
  if (DAY.test(raw.cardioFrom?.k) && num(raw.cardioFrom.w, 1, 8)) o.cardioFrom = { k: raw.cardioFrom.k, w: Math.round(raw.cardioFrom.w) };
  if (raw.climb === true) o.climb = true;
  for (const [m, [lo, hi]] of Object.entries(PACE)) o.pace[m] = Math.round((num(raw.pace?.[m], lo, hi) ?? 0) * 2) / 2;
  if (raw.plan && typeof raw.plan === 'object') {
    o.plan = {};
    for (const d of [1, 2, 3, 4, 5, 6]) o.plan[d] = Array.isArray(raw.plan[d]) ? raw.plan[d].map(cleanEx).filter(Boolean) : null;
    if (Object.values(o.plan).some((v) => !v)) o.plan = null;
  }
  for (const [k, v] of Object.entries(raw.body || {})) if (DAY.test(k) && num(v, 20, 400)) o.body[k] = v;
  for (const [k, l] of Object.entries(raw.logs || {})) {
    if (!DAY.test(k) || !l || typeof l !== 'object' || !(l.day >= 1 && l.day <= 6)) continue;
    const g = { day: Math.round(l.day), ex: {} };
    for (const f of ['start', 'end']) if (num(l[f], 0, 1e14)) g[f] = l[f];
    if (l.deload) g.deload = true;
    if (l.cardio && num(l.cardio.min, 0, 600) != null) g.cardio = { min: l.cardio.min, ok: !!l.cardio.ok };
    for (const [id, e] of Object.entries(l.ex || {})) {
      if (!e || !Array.isArray(e.sets) || ['__proto__', 'constructor', 'prototype'].includes(id)) continue;
      const n = { sets: e.sets.slice(0, 20).map((s) => ({ w: num(s?.w, -300, 2000), r: num(s?.r, 0, 500), ok: !!s?.ok && num(s?.r, 1, 500) != null && num(s?.w, -300, 2000) != null })) };
      if (num(e.rir, 0, 10) != null) n.rir = e.rir;
      if (e.note) n.note = str(e.note, 500);
      if (e.neg) n.neg = true;
      g.ex[str(id, 60)] = n;
    }
    o.logs[k] = g;
  }
  return o;
}

export function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    return raw ? clean(JSON.parse(raw)) : blank();
  } catch {
    try { if (raw) localStorage.setItem(KEY + '-unreadable', raw); } catch { /* storage is off */ }
    return blank();
  }
}
export function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}
