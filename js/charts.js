/* Three small SVG charts. Black ink carries the shape, orange fills under it. Time runs left to right in both languages. */
const NS = 'http://www.w3.org/2000/svg';
const el = (n, a = {}, text) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (text != null) e.textContent = text; return e; };

export function ticks(lo, hi, n = 4) {
  const raw = (hi - lo) / n || 1, mag = 10 ** Math.floor(Math.log10(raw));
  const st = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw - 1e-9);
  const out = [];
  for (let v = Math.ceil(lo / st - 1e-9) * st; v <= hi + 1e-9; v += st) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}

const watching = new Map();
const ro = new ResizeObserver((es) => { for (const e of es) { const w = watching.get(e.target); if (w && Math.abs(w.w - e.contentRect.width) > 1) { w.w = e.contentRect.width; w.draw(); } } });
function mount(host, paint) {
  const draw = () => { if (host.clientWidth) paint(); };
  for (const k of watching.keys()) if (!k.isConnected) { ro.unobserve(k); watching.delete(k); }
  watching.set(host, { w: host.clientWidth, draw });
  ro.observe(host);
  draw();
}

/* Finger or mouse over the chart shows the nearest point. */
function hover(host, svg, xs, tip, mark) {
  const box = document.createElement('div');
  box.className = 'tt'; box.hidden = true;
  host.append(box);
  const show = (e) => {
    const r = svg.getBoundingClientRect(), x = e.clientX - r.left;
    let i = 0;
    xs.forEach((v, k) => { if (Math.abs(v - x) < Math.abs(xs[i] - x)) i = k; });
    const [a, b] = tip(i);
    box.replaceChildren(document.createTextNode(a), Object.assign(document.createElement('span'), { textContent: b }));
    box.hidden = false;
    box.style.left = Math.min(Math.max(4, xs[i] - box.offsetWidth / 2), r.width - box.offsetWidth - 4) + 'px';
    mark(i);
  };
  const hide = () => { box.hidden = true; mark(-1); };
  host.onpointerdown = show;
  host.onpointermove = (e) => { if (e.pointerType === 'mouse' || e.pressure > 0) show(e); };
  host.onpointerleave = host.onpointercancel = hide;
}

/* Load over sessions as a staircase: flat while reps build, a step when the weight goes up. */
export function stairs(host, { pts, fmt, tip, h = 220, axis = true, label }) {
  mount(host, () => {
    host.replaceChildren();
    const W = host.clientWidth, ys = pts.map((p) => p.y), mn = Math.min(...ys), mx = Math.max(...ys);
    const span = Math.max(mx - mn, Math.abs(mx) * 0.06, 1), lo = mn - span * 0.45, hi = mx + span * 0.12;
    const T = 34, B = h - 26, L = axis ? 46 : 0, R = axis ? W - 16 : W;
    const Y = (v) => B - ((v - lo) / (hi - lo)) * (B - T), bw = (R - L) / pts.length, X = (i) => L + i * bw;
    const svg = el('svg', { width: W, height: h, viewBox: `0 0 ${W} ${h}`, role: 'img', 'aria-label': label });
    let line = `M${X(0)} ${Y(ys[0])}`;
    pts.forEach((p, i) => { line += `V${Y(p.y)}H${X(i + 1)}`; });
    svg.append(el('path', { d: `${line}V${B}H${L}Z`, fill: 'var(--pop)' }));
    if (axis) for (const v of ticks(lo, hi, 4)) {
      if (Y(v) > B - 4) continue;
      svg.append(el('line', { x1: L, x2: R, y1: Y(v), y2: Y(v), stroke: '#000', 'stroke-opacity': 0.13 }), el('text', { x: L - 8, y: Y(v) + 4.5, 'text-anchor': 'end' }, fmt(v)));
    }
    svg.append(el('path', { d: line, fill: 'none', stroke: '#000', 'stroke-width': 3, 'stroke-linejoin': 'miter' }));
    svg.append(el('line', { x1: L, x2: R, y1: B, y2: B, stroke: '#000', 'stroke-width': axis ? 1 : 0 }));
    const cur = el('g', { visibility: 'hidden' }), bar = el('rect', { y: T, width: bw, height: B - T, fill: '#000', 'fill-opacity': 0.12 });
    cur.append(bar); svg.append(cur);
    const pad = axis ? 0 : 18;
    svg.append(el('text', { x: L + pad, y: h - 6 }, pts[0].x));
    if (pts.length > 1) svg.append(el('text', { x: R - pad, y: h - 6, 'text-anchor': 'end' }, pts.at(-1).x));
    if (axis) svg.append(el('text', { x: R, y: Y(ys.at(-1)) - 10, 'text-anchor': 'end', class: 'strong', style: 'font-size:15px' }, fmt(ys.at(-1))));
    host.append(svg);
    hover(host, svg, pts.map((_, i) => X(i) + bw / 2), tip, (i) => { cur.setAttribute('visibility', i < 0 ? 'hidden' : 'visible'); if (i >= 0) bar.setAttribute('x', X(i)); });
  });
}

/* Totals per week. Grey is past, orange is this week. */
export function columns(host, { pts, fmt, tip, h = 180, label }) {
  mount(host, () => {
    host.replaceChildren();
    const W = host.clientWidth, T = 30, B = h - 24, mx = Math.max(...pts.map((p) => p.y), 1), slot = W / pts.length, w = Math.min(34, slot * 0.66);
    const X = (i) => slot * (i + 0.5), Y = (v) => B - (v / mx) * (B - T);
    const svg = el('svg', { width: W, height: h, viewBox: `0 0 ${W} ${h}`, role: 'img', 'aria-label': label });
    const best = pts.reduce((b, p, i) => (p.y > pts[b].y ? i : b), 0);
    const rects = pts.map((p, i) => {
      const last = i === pts.length - 1, y = Y(p.y), x = X(i) - w / 2, r = Math.min(4, B - y);
      if (p.y > 0) svg.append(el('path', { d: `M${x} ${B}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${B}Z`, fill: last ? 'var(--pop)' : 'var(--bar)', stroke: last ? '#000' : 'none', 'stroke-width': 2 }));
      if (p.y > 0 && (last || i === best)) svg.append(el('text', { x: X(i), y: y - 8, 'text-anchor': 'middle', class: 'strong' }, fmt(p.y)));
      const hit = el('rect', { x: X(i) - slot / 2 + 1, y: T - 10, width: slot - 2, height: B - T + 10, fill: '#000', 'fill-opacity': 0 });
      svg.append(hit);
      return hit;
    });
    svg.append(el('line', { x1: 0, x2: W, y1: B, y2: B, stroke: '#000', 'stroke-width': 1.5 }));
    pts.forEach((p, i) => { if (i === 0 || i === pts.length - 1 || (pts.length > 4 && i === Math.floor((pts.length - 1) / 2))) svg.append(el('text', { x: i === 0 ? 0 : i === pts.length - 1 ? W : X(i), y: h - 5, 'text-anchor': i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle' }, p.x)); });
    host.append(svg);
    hover(host, svg, pts.map((_, i) => X(i)), tip, (i) => rects.forEach((r, k) => r.setAttribute('fill-opacity', k === i ? 0.08 : 0)));
  });
}

/* Body weight: each weigh-in a dot, the 7-day average a line. t is in days. */
export function trend(host, { pts, avg, goal, fmt, tip, x0, x1, h = 230, label, goalText }) {
  mount(host, () => {
    host.replaceChildren();
    const W = host.clientWidth, L = 46, R = W - 10, T = 40, B = h - 26, vs = pts.map((p) => p.y).concat(avg.map((p) => p.y), goal != null ? [goal] : []);
    let lo = Math.min(...vs), hi = Math.max(...vs);
    const m = Math.max((hi - lo) * 0.12, 0.4); lo -= m; hi += m;
    const t0 = pts[0].t, t1 = Math.max(pts.at(-1).t, t0 + 1), X = (t) => L + 6 + ((t - t0) / (t1 - t0)) * (R - L - 12), Y = (v) => B - ((v - lo) / (hi - lo)) * (B - T);
    const svg = el('svg', { width: W, height: h, viewBox: `0 0 ${W} ${h}`, role: 'img', 'aria-label': label });
    for (const v of ticks(lo, hi, 4)) svg.append(el('line', { x1: L, x2: R, y1: Y(v), y2: Y(v), stroke: 'var(--line)' }), el('text', { x: L - 8, y: Y(v) + 4.5, 'text-anchor': 'end' }, fmt(v)));
    if (goal != null) svg.append(el('line', { x1: L, x2: R, y1: Y(goal), y2: Y(goal), stroke: '#000', 'stroke-width': 2, 'stroke-dasharray': '2 5', 'stroke-linecap': 'round' }), el('text', { x: L + 4, y: Y(goal) - 7, class: 'strong', stroke: '#fff', 'stroke-width': 4, 'paint-order': 'stroke' }, goalText));
    const r = pts.length > 60 ? 3.5 : 5;
    const dots = pts.map((p) => { const c = el('circle', { cx: X(p.t), cy: Y(p.y), r, fill: 'var(--pop)', stroke: '#000', 'stroke-width': 1.5 }); svg.append(c); return c; });
    svg.append(el('path', { d: avg.map((p, i) => `${i ? 'L' : 'M'}${X(p.t)} ${Y(p.y)}`).join(''), fill: 'none', stroke: '#000', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    svg.append(el('line', { x1: L, x2: R, y1: B, y2: B, stroke: '#000' }), el('text', { x: L, y: h - 6 }, x0), el('text', { x: R, y: h - 6, 'text-anchor': 'end' }, x1));
    host.append(svg);
    hover(host, svg, pts.map((p) => X(p.t)), tip, (i) => dots.forEach((d, k) => d.setAttribute('r', k === i ? 8 : r)));
  });
}

export function spark(vals) {
  if (vals.length < 2) return '<span></span>';
  const v = vals.slice(-10), mn = Math.min(...v), mx = Math.max(...v), Y = (y) => (mx === mn ? 16 : 26 - ((y - mn) / (mx - mn)) * 20).toFixed(1), w = 72 / v.length;
  let d = `M0 ${Y(v[0])}`;
  v.forEach((y, i) => { d += `V${Y(y)}H${((i + 1) * w).toFixed(1)}`; });
  return `<svg class="spark" viewBox="0 0 72 30" aria-hidden="true"><path d="${d}V30H0Z" fill="var(--pop)"/><path d="${d}" fill="none" stroke="#000" stroke-width="2"/></svg>`;
}
