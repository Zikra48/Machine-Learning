/* Drawing tools shared by every figure: 2D axes, marks, hatching, contours and a small 3D projector. */
let INK = {};
function readInks() {
  const s = getComputedStyle(document.documentElement);
  for (const k of ['pencil', 'faint', 'rule', 'blue', 'red', 'green', 'mark', 'c0', 'c1', 'c2'])
    INK[k] = s.getPropertyValue('--' + k).trim();
  INK.page = s.getPropertyValue('--mat').trim();
  INK.font = s.getPropertyValue('--ui').trim();
  CAT[0] = INK.blue;
}
const fmt = (v, d = 3) =>
  v === null || v === undefined || Number.isNaN(v)
    ? 'undefined'
    : !Number.isFinite(v)
      ? '∞'
      : Math.abs(v) >= 1e5
        ? v.toExponential(1).replace('-', '−')
        : String(+v.toFixed(Math.abs(v) >= 100 ? 1 : d)).replace('-', '−');
const pct = v => (v === null || Number.isNaN(v) ? 'undefined' : (100 * v).toFixed(1) + '%');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};

/* Mixes two colours; t runs from 0 (first) to 1 (second). */
const hexmix = (a, b, t) =>
  '#' +
  [1, 3, 5]
    .map(i =>
      Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), clamp(t, 0, 1)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
/* Low is bright yellow, high is deep blue: one ordered scale for every loss surface. */
const HEAT = ['#FFE27A', '#B5E07C', '#35C4A2', '#1B9BDC', '#2433E0'],
  heat = t => {
    t = clamp(t, 0, 1) * 4;
    const i = Math.min(3, Math.floor(t));
    return hexmix(HEAT[i], HEAT[i + 1], t - i);
  };
const CAT = ['#2433E0', '#FF8A00', '#E2136A', '#0E9F6E', '#1BA3DC', '#B88600', '#7A4B2A'];
const SPRITES = new Map();
/* A small lit bead, drawn once per colour, shape and size, then stamped. */
function bead(col, cls, r) {
  const k = col + cls + Math.round(r * 4);
  if (SPRITES.has(k)) return SPRITES.get(k);
  if (SPRITES.size > 500) SPRITES.clear();
  const R = Math.round(r * 4) / 4,
    s = Math.ceil(R * 2.9 + 8),
    q = 2,
    c = document.createElement('canvas');
  c.width = c.height = s * 2 * q;
  const g = c.getContext('2d');
  g.scale(q, q);
  g.translate(s, s);
  const p = new Path2D();
  if (cls === 0) p.roundRect(-R * 0.9, -R * 0.9, R * 1.8, R * 1.8, R * 0.42);
  else if (cls === 2) {
    p.moveTo(0, -R * 1.15);
    p.lineTo(R, R * 0.75);
    p.lineTo(-R, R * 0.75);
    p.closePath();
  } else p.arc(0, 0, R, 0, 7);
  g.shadowColor = 'rgba(10,12,30,.34)';
  g.shadowBlur = R * 1.1 * q;
  g.shadowOffsetY = R * 0.42 * q;
  g.fillStyle = col;
  g.fill(p);
  g.shadowColor = 'transparent';
  const f = g.createRadialGradient(-R * 0.38, -R * 0.5, R * 0.05, 0, 0, R * 1.35);
  f.addColorStop(0, hexmix(col, '#ffffff', 0.72));
  f.addColorStop(0.36, col);
  f.addColorStop(1, hexmix(col, '#000000', 0.34));
  g.fillStyle = f;
  g.fill(p);
  const o = { c, s };
  SPRITES.set(k, o);
  return o;
}
class Plot {
  constructor(canvas) {
    this.c = canvas;
    this.g = canvas.getContext('2d');
    this.hi = null;
    this.cam = { az: -0.7, el: 0.5 };
    this.cache = new Map();
  }
  begin() {
    const r = this.c.getBoundingClientRect(),
      d = Math.min(devicePixelRatio || 1, 2),
      W = Math.max(40, r.width),
      H = Math.max(40, r.height);
    if (this.c.width !== Math.round(W * d) || this.c.height !== Math.round(H * d)) {
      this.c.width = Math.round(W * d);
      this.c.height = Math.round(H * d);
    }
    this.W = W;
    this.H = H;
    this.small = W < 520;
    this.g.setTransform(d, 0, 0, d, 0, 0);
    this.g.clearRect(0, 0, W, H);
    this.g.lineJoin = this.g.lineCap = 'round';
    this.handles = [];
    this.anchors = {};
    this.used3d = false;
    this.twin = false;
  }
  ink(c, a = 1) {
    const v = (this.pal || INK)[c] || INK[c] || c;
    if (a === 1) return v;
    const n = parseInt(v.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }
  isHi(t) {
    return t && this.hi === t;
  }
  anchor(t, x, y) {
    if (t && !this.anchors[t] && x > 0 && y > 0 && x < this.W && y < this.H) this.anchors[t] = [x, y];
  }
  /* two boxes: side by side when wide, stacked when tall */
  split(f = 0.5) {
    if (this.thumb) return [this.full(), [this.W + 60, 0, this.W + 260, 200]];
    const p = this.small ? 34 : 46,
      { W, H } = this;
    this.twin = true;
    if (W / H > 1.15 && !this.small) {
      const m = W * f;
      return [
        [p + 8, 24, m - 18, H - 44],
        [m + p - 4, 24, W - 26, H - 44],
      ];
    }
    const m = H * Math.max(f, 0.5);
    return [
      [p, 24, W - 14, m - 30],
      [p, m + 18, W - 14, H - 32],
    ];
  }
  /* A side panel with two parts: one above the other, or next to each other on a phone. */
  parts(b, above, below) {
    if (!this.small || this.thumb) return [above, below];
    const m = (b[0] + b[2]) / 2;
    return [
      [b[0], b[1] + 12, m - 14, b[3]],
      [m + 26, b[1] + 12, b[2], b[3]],
    ];
  }
  full() {
    if (this.thumb) return [10, 10, this.W - 10, this.H - 10];
    const p = this.small ? 34 : 50;
    return [p + 8, 24, this.W - 26, this.H - 46];
  }
  square(b) {
    if (this.thumb) return b;
    const s = Math.min(b[2] - b[0], b[3] - b[1]),
      x = (b[0] + b[2] - s) / 2,
      y = (b[1] + b[3] - s) / 2;
    return [x, y, x + s, y + s];
  }
  axes(b, xr, yr, { xl = '', yl = '', nx = 5, ny = 5, bare = false, fx = null, fy = null } = {}) {
    const g = this.g,
      X = v => b[0] + ((v - xr[0]) / (xr[1] - xr[0])) * (b[2] - b[0]),
      Y = v => b[3] - ((v - yr[0]) / (yr[1] - yr[0])) * (b[3] - b[1]);
    const v = {
      b,
      xr,
      yr,
      X,
      Y,
      ix: p => xr[0] + ((p - b[0]) / (b[2] - b[0])) * (xr[1] - xr[0]),
      iy: p => yr[0] + ((b[3] - p) / (b[3] - b[1])) * (yr[1] - yr[0]),
    };
    if (bare || this.thumb) return v;
    g.strokeStyle = this.ink('pencil', 0.28);
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(b[0], b[1]);
    g.lineTo(b[0], b[3]);
    g.lineTo(b[2], b[3]);
    g.stroke();
    const ticks = (r, n) => {
      if (!n) return [];
      const raw = (r[1] - r[0]) / n,
        p = 10 ** Math.floor(Math.log10(raw)),
        s = [1, 2, 5, 10].map(m => m * p).find(m => m >= raw * 0.8),
        o = [];
      for (let t = Math.ceil(r[0] / s - 1e-9) * s; t <= r[1] + 1e-9 * s; t += s) o.push(+t.toPrecision(10));
      return o;
    };
    for (const t of ticks(xr, this.small ? 3 : nx)) {
      g.beginPath();
      g.moveTo(X(t), b[3]);
      g.lineTo(X(t), b[3] + 4);
      g.stroke();
      this.text(fx ? fx(t) : fmt(t, 4), X(t), b[3] + 12, { align: 'center', size: 12, ink: 'faint' });
    }
    for (const t of ticks(yr, this.small ? 3 : ny)) {
      g.beginPath();
      g.moveTo(b[0], Y(t));
      g.lineTo(b[0] - 4, Y(t));
      g.stroke();
      this.text(fy ? fy(t) : fmt(t, 4), b[0] - 7, Y(t), { align: 'right', size: 12, ink: 'faint' });
    }
    if (xl) this.text(xl, b[2], b[3] + (this.small ? 24 : 27), { align: 'right', size: 13 });
    if (yl) this.text(yl, b[0], b[1] - 11, { size: 13 });
    return v;
  }
  clip(b, f) {
    const g = this.g;
    g.save();
    g.beginPath();
    g.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
    g.clip();
    f();
    g.restore();
  }
  text(s, x, y, { ink = 'pencil', size = 14, align = 'left', weight = 400, term = null, halo = false } = {}) {
    if (this.thumb) return;
    const g = this.g;
    g.font = `${weight} ${size}px ${INK.font}`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    if (this.isHi(term)) {
      const w = g.measureText(s).width,
        x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      g.fillStyle = this.ink('mark', 0.75);
      g.fillRect(x0 - 3, y - size * 0.7, w + 6, size * 1.35);
    }
    if (halo) {
      g.lineWidth = 4;
      g.strokeStyle = INK.page;
      g.strokeText(s, x, y);
    }
    g.fillStyle = this.ink(ink);
    g.fillText(s, x, y);
    this.anchor(term, x, y);
  }
  line(
    p,
    {
      ink = 'pencil',
      w = 2,
      dash = null,
      term = null,
      alpha = 1,
      close = false,
      fill = null,
      fa = 0.12,
    } = {},
  ) {
    if (p.length < 2) return;
    const g = this.g,
      path = () => {
        g.beginPath();
        p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
        if (close) g.closePath();
      };
    if (this.isHi(term)) {
      path();
      g.strokeStyle = this.ink('mark', 0.85);
      g.lineWidth = w + 8;
      g.stroke();
    }
    if (w >= 2.8 && !this.isHi(term)) {
      path();
      g.strokeStyle = this.ink(ink, 0.16 * alpha);
      g.lineWidth = w + 9;
      g.stroke();
    }
    path();
    if (fill) {
      g.fillStyle = this.ink(fill, fa);
      g.fill();
    }
    if (w) {
      g.strokeStyle = this.ink(ink, alpha);
      g.lineWidth = w;
      if (dash) g.setLineDash(dash);
      g.stroke();
      g.setLineDash([]);
    }
    if (term) {
      const m = p[Math.floor(p.length / 2)];
      this.anchor(term, m[0], m[1]);
    }
  }
  path(v, pts, o) {
    this.line(
      pts.map(q => [v.X(q[0]), v.Y(q[1])]),
      o,
    );
  }
  curve(v, f, o = {}) {
    const n = 120,
      p = [];
    for (let i = 0; i <= n; i++) {
      const x = mix(v.xr[0], v.xr[1], i / n);
      p.push([x, clamp(f(x), v.yr[0] - 9 * (v.yr[1] - v.yr[0]), v.yr[1] + 9 * (v.yr[1] - v.yr[0]))]);
    }
    this.clip(v.b, () => this.path(v, p, o));
    if (o.term) {
      const q = p.find((q, i) => i > 30 && q[1] > v.yr[0] && q[1] < v.yr[1]);
      if (q) this.anchor(o.term, v.X(q[0]), v.Y(q[1]));
    }
  }
  /* Class is carried by shape: 1 filled circle, 0 open square, 2 triangle. Colour is left free for meaning. */
  dot(x, y, { cls, r = 5, ink, term = null, alpha = 1, w = 1.8 } = {}) {
    const g = this.g;
    ink = ink || (cls === 3 ? 'pencil' : 'c' + (cls ?? 1));
    r *= this.thumb ? 1.15 : 1.12;
    if (this.isHi(term)) {
      g.beginPath();
      g.arc(x, y, r + 7, 0, 7);
      g.fillStyle = this.ink('mark', 0.9);
      g.fill();
    }
    if (cls === 3) {
      for (const [c, k] of [
        ['page', w + 4],
        [ink, w],
      ]) {
        g.beginPath();
        g.moveTo(x - r, y - r);
        g.lineTo(x + r, y + r);
        g.moveTo(x + r, y - r);
        g.lineTo(x - r, y + r);
        g.strokeStyle = this.ink(c, alpha);
        g.lineWidth = k;
        g.stroke();
      }
    } else {
      const b = bead(this.ink(ink), cls ?? 1, r);
      g.globalAlpha = alpha;
      g.drawImage(b.c, x - b.s, y - b.s, b.s * 2, b.s * 2);
      g.globalAlpha = 1;
    }
    this.anchor(term, x, y);
  }
  rect(
    x,
    y,
    w,
    h,
    { ink = 'pencil', fill = null, fa = 0.14, lw = 1.5, term = null, alpha = 1, dash = null } = {},
  ) {
    const g = this.g;
    if (w < 0) {
      x += w;
      w = -w;
    }
    if (h < 0) {
      y += h;
      h = -h;
    }
    if (this.isHi(term)) {
      g.fillStyle = this.ink('mark', 0.55);
      g.fillRect(x, y, w, h);
    }
    if (fill) {
      g.fillStyle = this.ink(fill, fa);
      g.fillRect(x, y, w, h);
    }
    if (lw) {
      g.strokeStyle = this.ink(ink, alpha);
      g.lineWidth = lw;
      if (dash) g.setLineDash(dash);
      g.beginPath();
      g.roundRect(x, y, w, h, Math.min(5, w / 4, h / 4));
      g.stroke();
      g.setLineDash([]);
    }
    this.anchor(term, x + w / 2, y + h / 2);
  }
  ring(x, y, r, o = {}) {
    this.line(
      ML.range(49).map(i => [
        x + r * Math.cos((i / 48) * 2 * Math.PI),
        y + r * Math.sin((i / 48) * 2 * Math.PI),
      ]),
      o,
    );
    if (o.term) {
      this.anchors[o.term] = [x + r * 0.71, y - r * 0.71];
    }
  }
  arrow(x0, y0, x1, y1, o = {}) {
    const a = Math.atan2(y1 - y0, x1 - x0),
      h = 10;
    this.line(
      [
        [x0, y0],
        [x1, y1],
      ],
      o,
    );
    if (Math.hypot(x1 - x0, y1 - y0) > 4)
      this.line(
        [
          [x1 - h * Math.cos(a - 0.42), y1 - h * Math.sin(a - 0.42)],
          [x1, y1],
          [x1 - h * Math.cos(a + 0.42), y1 - h * Math.sin(a + 0.42)],
        ],
        { ...o, term: null, dash: null },
      );
    if (o.term) this.anchors[o.term] = [(x0 + x1) / 2, (y0 + y1) / 2];
  }
  drag(x, y, fn) {
    this.handles.push({ x, y, fn });
  }
  /* A scalar field sampled once per key, then reused while the key is unchanged. */
  field(key, v, f, n = 56) {
    const id = key + '|' + v.xr + '|' + v.yr + n;
    if (this.cache.has(id)) return this.cache.get(id);
    const Z = ML.range(n + 1).map(i =>
        ML.range(n + 1).map(j => f(mix(v.xr[0], v.xr[1], i / n), mix(v.yr[0], v.yr[1], j / n))),
      ),
      F = { Z, n };
    this.cache.set(id, F);
    if (this.cache.size > 60) this.cache.delete(this.cache.keys().next().value);
    return F;
  }
  at(F, u, w) {
    const a = clamp(u, 0, 1) * F.n,
      b = clamp(w, 0, 1) * F.n,
      i = Math.min(F.n - 1, Math.floor(a)),
      j = Math.min(F.n - 1, Math.floor(b)),
      s = a - i,
      t = b - j,
      Z = F.Z;
    return (
      (1 - s) * (1 - t) * Z[i][j] +
      s * (1 - t) * Z[i + 1][j] +
      s * t * Z[i + 1][j + 1] +
      (1 - s) * t * Z[i][j + 1]
    );
  }
  /* Colour wash: how strongly each side of a boundary is believed. */
  hatch(v, F, level) {
    const id = 'w' + level + this.ink('c1') + this.ink('c0');
    let c = F[id];
    if (!c) {
      const n = F.n + 1,
        k = level === 0.5 ? 7 : 1.3,
        A = rgb(this.ink('c1')),
        B = rgb(this.ink('c0'));
      c = F[id] = document.createElement('canvas');
      c.width = c.height = n;
      const g = c.getContext('2d'),
        d = g.createImageData(n, n);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const q = Math.tanh((F.Z[i][j] - level) * k),
            C = q > 0 ? A : B,
            o = ((n - 1 - j) * n + i) * 4;
          d.data.set(
            [C[0] * 255, C[1] * 255, C[2] * 255, (18 + 66 * Math.abs(q)) * (this.thumb ? 1.3 : 1)],
            o,
          );
        }
      g.putImageData(d, 0, 0);
    }
    this.stamp(c, v.b);
  }
  heat(v, F, lo, hi) {
    let c = F.heat;
    if (!c) {
      const n = F.n + 1;
      c = F.heat = document.createElement('canvas');
      c.width = c.height = n;
      const g = c.getContext('2d'),
        d = g.createImageData(n, n);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const C = rgb(heat(Math.sqrt(clamp((F.Z[i][j] - lo) / (hi - lo), 0, 1))));
          d.data.set([C[0] * 255, C[1] * 255, C[2] * 255, 235], ((n - 1 - j) * n + i) * 4);
        }
      g.putImageData(d, 0, 0);
    }
    this.stamp(c, v.b);
  }
  stamp(c, b) {
    const g = this.g,
      w = b[2] - b[0],
      h = b[3] - b[1],
      sx = w / (c.width - 1) / 2,
      sy = h / (c.height - 1) / 2;
    g.save();
    g.beginPath();
    g.roundRect(b[0], b[1], w, h, 10);
    g.clip();
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(c, b[0] - sx, b[1] - sy, w + 2 * sx, h + 2 * sy);
    g.restore();
  }
  contour(v, F, level, { ink = 'blue', w = 2.4, dash = null, term = null, alpha = 1 } = {}) {
    const S = [],
      Z = F.Z,
      I = (a, b) => (level - a) / (b - a || 1e-12),
      P = (i, j) => [mix(v.b[0], v.b[2], i / F.n), mix(v.b[3], v.b[1], j / F.n)];
    for (let i = 0; i < F.n; i++)
      for (let j = 0; j < F.n; j++) {
        const a = Z[i][j],
          b = Z[i + 1][j],
          c = Z[i + 1][j + 1],
          d = Z[i][j + 1],
          e = [];
        if (a > level !== b > level) e.push(P(i + I(a, b), j));
        if (b > level !== c > level) e.push(P(i + 1, j + I(b, c)));
        if (d > level !== c > level) e.push(P(i + I(d, c), j + 1));
        if (a > level !== d > level) e.push(P(i, j + I(a, d)));
        if (e.length > 1) S.push([e[0], e[1]]);
        if (e.length > 3) S.push([e[2], e[3]]);
      }
    const g = this.g,
      go = (c, lw) => {
        g.beginPath();
        for (const [p, q] of S) {
          g.moveTo(...p);
          g.lineTo(...q);
        }
        g.strokeStyle = c;
        g.lineWidth = lw;
        if (dash) g.setLineDash(dash);
        g.stroke();
        g.setLineDash([]);
      };
    if (this.isHi(term)) go(this.ink('mark', 0.9), w + 8);
    else if (w >= 2.4 && !dash) go(this.ink('page', 0.75), w + 4);
    go(this.ink(ink, alpha), w);
    if (S.length) {
      const m = S[Math.floor(S.length / 2)][0];
      this.anchor(term, m[0], m[1]);
    }
  }
  /* ---------- 3D: painter's algorithm ---------- */
  space(b, { scale = 1, cy = 0.55 } = {}) {
    this.used3d = true;
    if (this.thumb) scale *= 1.45;
    scale *= this.cam.zoom || 1;
    const { az, el } = this.cam,
      ca = Math.cos(az),
      sa = Math.sin(az),
      ce = Math.cos(el),
      se = Math.sin(el),
      S = (Math.min(b[2] - b[0], (b[3] - b[1]) * 1.1) / 7.4) * scale,
      cx = (b[0] + b[2]) / 2,
      y0 = mix(b[1], b[3], cy),
      items = [],
      g = this.g;
    const P = (x, y, z) => {
      const u = x * ca - y * sa,
        d = x * sa + y * ca,
        dep = -d * ce + z * se,
        k = 16 / (16 - dep);
      return [cx + u * S * k, y0 - (z * ce + d * se) * S * k, dep];
    };
    const self = {
      P,
      face: (pts, o) => {
        const q = pts.map(p => P(...p));
        items.push([
          ML.mean(q.map(p => p[2])) + (o.bias || 0),
          () => this.line(q, { w: 0.6, close: true, ...o }),
        ]);
      },
      seg: (a, c, o = {}) => {
        const p = P(...a),
          q = P(...c);
        items.push([(p[2] + q[2]) / 2 + (o.bias || 0.02), () => this.line([p, q], o)]);
      },
      path: (pts, o = {}) => {
        for (let i = 1; i < pts.length; i++) self.seg(pts[i - 1], pts[i], o);
      },
      dot: (p, o = {}) => {
        const q = P(...p);
        items.push([q[2] + (o.bias || 0.05), () => this.dot(q[0], q[1], o)]);
      },
      glyph: (p, s, { alpha = 1, ...o } = {}) => {
        const q = P(...p);
        items.push([
          q[2],
          () => {
            g.globalAlpha = alpha;
            this.text(s, q[0], q[1], { align: 'center', ...o });
            g.globalAlpha = 1;
          },
        ]);
      },
      label: (p, s, o = {}) => {
        const q = P(...p);
        items.push([99, () => this.text(s, q[0], q[1], { align: 'center', halo: true, ...o })]);
      },
      surface: (f, r = 3, n = 18, o = {}) => {
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            const x = k => -r + (2 * r * k) / n,
              c = [
                [x(i), x(j)],
                [x(i + 1), x(j)],
                [x(i + 1), x(j + 1)],
                [x(i), x(j + 1)],
              ].map(([a, b]) => [a, b, f(a, b)]),
              z = ML.mean(c.map(p => p[2]));
            if (c.every(p => Number.isFinite(p[2]) && p[2] <= (o.top ?? 99))) {
              const dx = c[1][2] - c[0][2],
                dy = c[3][2] - c[0][2],
                L = clamp(0.5 + 0.9 * (-dx * 0.5 - dy * 0.3), 0, 1),
                q = o.flat
                  ? this.ink(o.fill || 'blue')
                  : hexmix(
                      hexmix(heat(Math.sqrt(clamp(z / (o.hi || 3.4), 0, 1))), '#000000', 0.16 * (1 - L)),
                      '#ffffff',
                      0.22 * L,
                    );
              self.face(c, {
                ink: q,
                alpha: o.flat ? 0.3 : 1,
                fill: q,
                fa: o.flat ? 0.12 : 0.93,
                w: 0.8,
                bias: -0.05,
              });
            }
          }
      },
      frame: (r = 3, z0 = 0, z1 = 3, l = ['', '', '']) => {
        const o = { ink: 'pencil', w: 1, alpha: 0.5, bias: -50 };
        self.seg([-r, -r, z0], [r, -r, z0], o);
        self.seg([-r, -r, z0], [-r, r, z0], o);
        self.seg([-r, -r, z0], [-r, -r, z1], o);
        self.seg([r, -r, z0], [r, r, z0], o);
        self.seg([-r, r, z0], [r, r, z0], o);
        self.label([0, -r - 0.6, z0], l[0], { size: 13 });
        self.label([-r - 0.6, 0, z0], l[1], { size: 13 });
        self.label([-r, -r, z1 + 0.3], l[2], { size: 13 });
      },
      flush: () => {
        items.sort((a, b) => a[0] - b[0]);
        for (const i of items) i[1]();
      },
    };
    return self;
  }
  confusion(b, c, { title = '' } = {}) {
    // the four counts as one small table; errors in red
    const w = (b[2] - b[0]) / 2,
      h = (b[3] - b[1]) / 2,
      cell = (i, j, n, l, red, term) => {
        const x = b[0] + i * w,
          y = b[1] + j * h;
        this.rect(x, y, w, h, {
          fill: red ? 'red' : 'blue',
          fa: 0.06 + (0.3 * n) / Math.max(1, c.tp + c.fp + c.fn + c.tn),
          ink: 'pencil',
          lw: 1,
          alpha: 0.5,
          term,
        });
        this.text(String(n), x + w / 2, y + h / 2 - 8, {
          align: 'center',
          size: Math.min(26, h * 0.34),
          weight: 600,
          ink: 'pencil',
        });
        (w < 88 ? l.split(' ') : [l]).forEach((q, k) =>
          this.text(q, x + w / 2, y + h / 2 + Math.min(16, h * 0.26) + 14 * k, { align: 'center', size: 12 }),
        );
      };
    cell(0, 0, c.tp, 'true positive', 0, 'tp');
    cell(1, 0, c.fn, 'missed', 1, 'fn');
    cell(0, 1, c.fp, 'false alarm', 1, 'fp');
    cell(1, 1, c.tn, 'true negative', 0, 'tn');
    if (title) this.text(title, b[0], b[1] - 9, { size: 13 });
  }
}
