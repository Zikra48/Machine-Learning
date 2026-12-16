/* Figures for experiments 1 to 8. Each returns real algorithm state; the drawing only reads it. */
const LABS = {};
const { range } = ML;
const R = (id, label, min, max, step, value, extra = {}) => ({ id, label, min, max, step, value, ...extra });
const O = (id, label, options, value = options[0], extra = {}) => ({ id, label, options, value, ...extra });
const SEED = R('seed', 'Random seed', 1, 40, 1, 7);
const log10 = v => (v < -3 ? (10 ** v).toExponential(0).replace('-', '−') : fmt(10 ** v, 4));
const at = (h, t) => {
  const i = Math.min(h.length - 1, Math.floor(t)),
    a = h[i].w,
    b = h[Math.min(h.length - 1, i + 1)].w,
    f = t - i;
  return a.map((v, j) => mix(v, b[j], f));
};
const Gen = {
  blobs(n, noise, seed, sep = 1.15) {
    const r = ML.rng(seed * 101),
      X = [],
      y = [];
    for (let i = 0; i < n; i++) {
      const c = i % 2,
        s = 0.35 + noise;
      X.push([(c ? sep : -sep) + s * ML.gauss(r), (c ? 0.6 : -0.6) * sep + s * ML.gauss(r)]);
      y.push(c);
    }
    return { X, y };
  },
  moons(n, noise, seed) {
    const r = ML.rng(seed * 103),
      X = [],
      y = [];
    for (let i = 0; i < n; i++) {
      const c = i % 2,
        a = Math.PI * r();
      X.push([
        (c ? Math.cos(a) - 0.5 : 0.5 - Math.cos(a)) * 1.5 + noise * ML.gauss(r),
        (c ? Math.sin(a) - 0.25 : 0.25 - Math.sin(a)) * 1.7 + noise * ML.gauss(r),
      ]);
      y.push(c);
    }
    return { X, y };
  },
  rings(n, noise, seed) {
    const r = ML.rng(seed * 107),
      X = [],
      y = [];
    for (let i = 0; i < n; i++) {
      const c = i % 2,
        a = 2 * Math.PI * r(),
        q = (c ? 0.75 : 1.9) + noise * ML.gauss(r);
      X.push([q * Math.cos(a), q * Math.sin(a)]);
      y.push(c);
    }
    return { X, y };
  },
  groups(n, k, spread, seed) {
    const r = ML.rng(seed * 109),
      c = range(k).map(j => [
        1.9 * Math.cos((2 * Math.PI * j) / k + 0.5),
        1.9 * Math.sin((2 * Math.PI * j) / k + 0.5),
      ]);
    return range(n).map(i => c[i % k].map(v => v + spread * ML.gauss(r)));
  },
};
const scatter = (pl, v, X, y, o = {}) =>
  X.forEach((x, i) => pl.dot(v.X(x[0]), v.Y(x[1]), { cls: y[i], ...o }));
const accuracy = (X, y, f) => ML.mean(X.map((x, i) => +(f(x) >= 0.5 === !!y[i])));
const SQ = [
  [-3, 3],
  [-3, 3],
];

/* ---------- 1. Introduction ---------- */
LABS.intro = [
  {
    title: 'One cloud, three questions',
    fps: 24,
    params: [R('noise', 'Noise', 0.05, 0.9, 0.05, 0.3), SEED],
    terms: [
      ['model', 'what was learned', 'blue'],
      ['data', 'observations', 'pencil'],
    ],
    run(p) {
      const n = 90,
        r = ML.rng(p.seed * 31),
        B = Gen.blobs(n, p.noise * 0.8, p.seed),
        G = Gen.groups(n, 3, 0.2 + p.noise * 0.6, p.seed),
        L = range(n).map(i => {
          const x = mix(-2.7, 2.7, r());
          return [x, 0.75 * x + p.noise * ML.gauss(r)];
        });
      return {
        B,
        G,
        L,
        log: ML.logisticFit(B.X, B.y),
        line: ML.leastSquares(
          L.map(q => [q[0]]),
          L.map(q => q[1]),
        ),
        km: ML.kmeansFit(G, 3, { seed: 2 }),
      };
    },
    frames: () => 241,
    draw(pl, s, p, t) {
      const v = pl.axes(pl.full(), ...SQ, {
          xl: 'feature 1',
          yl: t < 80 ? 'feature 2' : t < 160 ? 'target' : 'feature 2',
        }),
        a = ease((t - 50) / 45),
        b = ease((t - 140) / 45),
        f1 = 1 - ease((t - 40) / 15),
        f2 = ease((t - 95) / 15) * (1 - ease((t - 130) / 15)),
        f3 = ease((t - 185) / 20),
        [c, w1, w2] = s.log.beta;
      if (f1 > 0) pl.curve(v, x => -(c + w1 * x) / w2, { ink: 'blue', w: 3, alpha: f1, term: 'model' });
      if (f2 > 0)
        pl.curve(v, x => s.line[0] + s.line[1] * x, { ink: 'blue', w: 3, alpha: f2, term: 'model' });
      range(90).forEach(i => {
        const q = [0, 1].map(j => mix(mix(s.B.X[i][j], s.L[i][j], a), s.G[i][j], b));
        if (f3 > 0) pl.path(v, [q, s.km.C[s.km.labels[i]]], { ink: 'blue', w: 1, alpha: 0.35 * f3 });
        pl.dot(v.X(q[0]), v.Y(q[1]), {
          cls: t < 72 ? s.B.y[i] : 1,
          ink: f3 > 0.4 ? CAT[s.km.labels[i]] : undefined,
          r: 5,
          term: i === 7 ? 'data' : null,
        });
      });
      if (f3 > 0)
        s.km.C.forEach(c =>
          pl.dot(v.X(c[0]), v.Y(c[1]), { cls: 3, r: 10, ink: 'blue', w: 4, alpha: f3, term: 'model' }),
        );
    },
    read: (s, p, t) =>
      t < 80
        ? [
            ['Task', 'classification'],
            ['Training accuracy', pct(accuracy(s.B.X, s.B.y, x => s.log.proba(x)))],
          ]
        : t < 160
          ? [
              ['Task', 'regression'],
              ['Slope', s.line[1], 'blue'],
            ]
          : [
              ['Task', 'clustering'],
              ['Within-cluster sum J', s.km.J, 'red'],
            ],
    say: (s, p, t) =>
      t < 80
        ? 'Classification: shapes are known labels, and the line predicts the shape of a new point.'
        : t < 160
          ? 'Regression: the same points now carry a number on the vertical axis, and the line predicts that number.'
          : 'Clustering: no labels at all. The crosses are centres that k-means found by itself.',
  },
  {
    title: 'The best constant guess',
    fps: 30,
    drags: true,
    params: [R('c', 'Guess c', 4, 16, 0.1, 13, { live: true })],
    terms: [
      ['c', 'guess c', 'blue'],
      ['res', 'squared errors', 'red'],
      ['mean', 'sample mean', 'pencil', 1],
    ],
    run: (p, m) => {
      m.y = m.y || [8, 10, 12];
      return { m };
    },
    draw(pl, s, p, t, { fig }) {
      const [A, B] = pl.split(0.52),
        v = pl.axes(A, [0, s.m.y.length + 1], [2, 18], {
          yl: 'demand',
          nx: 8,
          fx: t => (Number.isInteger(t) && t > 0 && t <= 3 ? 'day ' + t : ''),
        }),
        u = v.b[3] - v.Y(3),
        J = c => ML.mean(s.m.y.map(y => (y - c) ** 2)),
        w = pl.axes(B, [2, 18], [0, 60], { xl: 'guess c', yl: 'J(c)' });
      pl.curve(v, () => p.c, { ink: 'blue', w: 3, term: 'c' });
      s.m.y.forEach((y, i) => {
        const x = v.X(i + 1),
          e = v.Y(y) - v.Y(p.c);
        pl.rect(x, v.Y(p.c), Math.abs(e) * 0.9, e, { ink: 'red', fill: 'red', lw: 1.5, term: 'res' });
        pl.dot(x, v.Y(y), { r: 7 });
        pl.drag(x, v.Y(y), (px, py, f) => {
          s.m.y[i] = clamp(Math.round(v.iy(py) * 2) / 2, 3, 17);
        });
      });
      const m = ML.mean(s.m.y);
      pl.curve(w, J, { ink: 'red', w: 2.5 });
      pl.path(
        w,
        [
          [m, 0],
          [m, 60],
        ],
        { dash: [5, 5], w: 1.2, term: 'mean' },
      );
      pl.dot(w.X(p.c), w.Y(Math.min(60, J(p.c))), { ink: 'blue', r: 8, term: 'c' });
      pl.drag(w.X(p.c), w.Y(Math.min(60, J(p.c))), (px, py, f) =>
        f.set('c', clamp(+w.ix(px).toFixed(1), 4, 16)),
      );
    },
    live: (s, p) =>
      `J(${fmt(p.c, 1)})=\\tfrac1{${s.m.y.length}}\\left[${s.m.y.map(y => `(${y}-${fmt(p.c, 1)})^2`).join('+')}\\right]=${fmt(ML.mean(s.m.y.map(y => (y - p.c) ** 2)), 2)}`,
    read: (s, p) => [
      ['Guess', p.c, 'blue'],
      ['MSE', ML.mean(s.m.y.map(y => (y - p.c) ** 2)), 'red'],
      ['Mean of targets', ML.mean(s.m.y)],
      ['MSE at the mean', ML.sd(s.m.y) ** 2],
    ],
    say: s =>
      `Drag the points or the guess. The squares cover the least area when the guess is the mean, ${fmt(ML.mean(s.m.y), 2)}.`,
  },
];

/* ---------- 2. Mathematical foundations ---------- */
const SURF = {
  'Narrow bowl': {
    f: (x, y) => 0.5 * (0.2 * x * x + 5 * y * y),
    g: ([x, y]) => [0.2 * x, 5 * y],
    s: [-2.6, 1.3],
    r: 3,
    k: 1,
  },
  'Rosenbrock valley': {
    f: (x, y) => 0.25 * (1 - x) ** 2 + 4 * (y - (x * x) / 2) ** 2,
    g: ([x, y]) => [-0.5 * (1 - x) - 8 * x * (y - (x * x) / 2), 8 * (y - (x * x) / 2)],
    s: [-2.2, -1],
    r: 3,
    k: 0.16,
  },
  Saddle: {
    f: (x, y) => 0.5 * x * x - 0.5 * y * y + 0.06 * y ** 4 + 1.05,
    g: ([x, y]) => [x, -y + 0.24 * y ** 3],
    s: [2.5, 0.02],
    r: 3,
    k: 0.6,
  },
  'Many traps': {
    f: (x, y) => 0.25 * (x * x + y * y) + 1.2 * (2 - Math.cos(2.6 * x) - Math.cos(2.6 * y)),
    g: ([x, y]) => [0.5 * x + 3.12 * Math.sin(2.6 * x), 0.5 * y + 3.12 * Math.sin(2.6 * y)],
    s: [2.5, -2.3],
    r: 3,
    k: 0.3,
  },
};
const RACERS = [
  ['GD', [], '#E2136A'],
  ['Momentum', [], '#0C0D10'],
  ['Nesterov', [3, 7], '#FF6A1F'],
  ['RMSProp', [9, 6], '#FFFFFF'],
  ['Adam', [], '#FFFFFF'],
];
LABS.math = [
  {
    title: 'Two ways to measure distance',
    drags: true,
    params: [],
    terms: [
      ['l2', 'L2: every point this far as the crow flies', 'blue'],
      ['l1', 'L1: every point this far along the grid', 'green', 1],
    ],
    run: (p, m) => {
      m.x = m.x || [1, 2];
      m.z = m.z || [4, 6];
      return m;
    },
    draw(pl, m) {
      const b = pl.square(pl.full()),
        v = pl.axes(b, [-3, 9], [-3, 9], { xl: 'coordinate 1', yl: 'coordinate 2', nx: 6, ny: 6 }),
        d2 = ML.dist(m.x, m.z),
        d1 = ML.dist(m.x, m.z, 1),
        [a, c] = m.x;
      pl.clip(b, () => {
        pl.ring(v.X(a), v.Y(c), d2 * (v.X(1) - v.X(0)), { ink: 'blue', term: 'l2', fill: 'blue', fa: 0.06 });
        pl.path(
          v,
          [
            [a + d1, c],
            [a, c + d1],
            [a - d1, c],
            [a, c - d1],
          ],
          { ink: 'green', dash: [7, 5], close: true, term: 'l1' },
        );
      });
      pl.path(v, [m.x, [m.z[0], c], m.z], { ink: 'green', w: 2.5, dash: [7, 5] });
      pl.path(v, [m.x, m.z], { ink: 'blue', w: 3 });
      for (const k of ['x', 'z']) {
        const q = m[k];
        pl.dot(v.X(q[0]), v.Y(q[1]), { r: 8 });
        pl.text(k, v.X(q[0]) + 13, v.Y(q[1]) - 12, { size: 18, weight: 600, halo: true });
        pl.drag(v.X(q[0]), v.Y(q[1]), (x, y) => {
          m[k] = [v.ix(x), v.iy(y)].map(u => clamp(Math.round(u * 4) / 4, -3, 9));
        });
      }
    },
    live: m => `\\|x-z\\|_2=${fmt(ML.dist(m.x, m.z), 3)}\\qquad \\|x-z\\|_1=${fmt(ML.dist(m.x, m.z, 1), 3)}`,
    read: m => [
      ['x', `(${m.x.map(v => fmt(v)).join(', ')})`],
      ['z', `(${m.z.map(v => fmt(v)).join(', ')})`],
      ['L2 distance', ML.dist(m.x, m.z), 'blue'],
      ['L1 distance', ML.dist(m.x, m.z, 1), 'green'],
    ],
    say: () =>
      'Drag x or z. The circle and the diamond both pass through z: they are the same distance from x, measured by different rules.',
  },
  {
    title: 'A matrix stretches a circle',
    fps: 24,
    params: [
      R('a', 'Variance of feature 1', 0.5, 4, 0.1, 3),
      R('d', 'Variance of feature 2', 0.5, 4, 0.1, 3),
      R('b', 'Covariance', -1.9, 1.9, 0.1, 1),
    ],
    terms: [
      ['v1', 'first eigenvector', 'blue'],
      ['v2', 'second eigenvector', 'green', 1],
      ['img', 'the circle after S', 'pencil'],
    ],
    run(p) {
      const b = clamp(p.b, -Math.sqrt(p.a * p.d), Math.sqrt(p.a * p.d)),
        S = [
          [p.a, b],
          [b, p.d],
        ];
      return { S, E: ML.eigSym(S) };
    },
    frames: () => 61,
    open: 1,
    draw(pl, s, p, t) {
      const f = ease(t / 60),
        M = s.S.map((r, i) => r.map((v, j) => mix(+(i === j), v, f))),
        b = pl.square(pl.full()),
        v = pl.axes(b, [-5, 5], [-5, 5], { xl: 'feature 1', yl: 'feature 2' }),
        im = range(73).map(i => ML.matvec(M, [Math.cos((i * Math.PI) / 36), Math.sin((i * Math.PI) / 36)]));
      pl.path(
        v,
        range(73).map(i => [Math.cos((i * Math.PI) / 36), Math.sin((i * Math.PI) / 36)]),
        { w: 1, dash: [3, 4] },
      );
      range(12).forEach(i => {
        const u = [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)];
        pl.path(v, [u, ML.matvec(M, u)], { w: 1, alpha: 0.45 });
      });
      pl.path(v, im, { w: 2.5, term: 'img' });
      s.E.vectors.forEach((e, k) => {
        const q = ML.matvec(M, e);
        pl.path(v, [e.map(x => -x * 5), e.map(x => x * 5)], {
          w: 1,
          alpha: 0.4,
          dash: [4, 5],
          ink: k ? 'green' : 'blue',
        });
        pl.arrow(v.X(0), v.Y(0), v.X(q[0]), v.Y(q[1]), {
          ink: k ? 'green' : 'blue',
          w: 3.5,
          term: k ? 'v2' : 'v1',
        });
      });
    },
    live: s =>
      `S=\\begin{pmatrix}${fmt(s.S[0][0])}&${fmt(s.S[0][1])}\\\\${fmt(s.S[1][0])}&${fmt(s.S[1][1])}\\end{pmatrix}\\quad \\lambda_1=${fmt(s.E.values[0])},\\ \\lambda_2=${fmt(s.E.values[1])}`,
    read: s => [
      ['λ₁', s.E.values[0], 'blue'],
      ['λ₂', s.E.values[1], 'green'],
      [
        'Direction of v₁',
        fmt(((Math.atan2(s.E.vectors[0][1], s.E.vectors[0][0]) * 180) / Math.PI + 180) % 180, 1) + '°',
      ],
    ],
    say: () =>
      'Most directions turn when S acts on them. The two eigenvectors only stretch, each by its own eigenvalue.',
  },
  {
    title: 'Five optimisers race downhill',
    fps: 22,
    params: [
      O('f', 'Loss surface', Object.keys(SURF)),
      R('eta', 'Learning rate (GD family)', 0.02, 0.6, 0.01, 0.25),
      R('alpha', 'Step size (RMSProp, Adam)', 0.01, 0.4, 0.01, 0.12),
      R('beta', 'Momentum β', 0, 0.95, 0.05, 0.8),
    ],
    terms: RACERS.map(([n, d, c]) => [n, n, c, d.length]),
    run(p) {
      const F = SURF[p.f],
        h = { eta: p.eta * F.k, alpha: p.alpha, beta: p.beta };
      return { F, paths: RACERS.map(([n]) => ML.optimise(n, F.g, F.s, h, 220)) };
    },
    frames: () => 221,
    open: 0.1,
    draw(pl, s, p, t) {
      const b = pl.square(pl.full()),
        v = pl.axes(b, ...SQ, { xl: 'θ₁', yl: 'θ₂' }),
        F = pl.field('s' + p.f, v, (x, y) => Math.log1p(4 * s.F.f(x, y)), 64);
      const m = Math.max(...F.Z.flat());
      pl.heat(v, F, Math.min(...F.Z.flat()), m);
      range(11).forEach(i => pl.contour(v, F, (m * (i + 0.6)) / 12, { ink: '#ffffff', w: 1, alpha: 0.45 }));
      pl.clip(b, () =>
        s.paths.forEach((P, k) => {
          const [n, d, c] = RACERS[k],
            i = Math.min(P.length - 1, Math.floor(t)),
            q = P.slice(0, i + 1);
          if (q.length > 1) pl.path(v, q, { ink: c, w: 2.5, dash: d.length ? d : null, term: n });
          const e = q.at(-1);
          pl.dot(v.X(e[0]), v.Y(e[1]), { ink: c, r: 6, cls: k % 2 ? 1 : 0, term: n });
          if (t < 45) pl.text(n, v.X(e[0]) + 10, v.Y(e[1]) + (k - 2) * 15, { size: 13, halo: true });
        }),
      );
    },
    read: (s, p, t) =>
      s.paths.map((P, k) => {
        const e = P[Math.min(P.length - 1, Math.floor(t))];
        return [RACERS[k][0], P.length < 221 && t >= P.length ? 'diverged' : fmt(s.F.f(...e), 3)];
      }),
    say: (s, p, t) =>
      `Step ${Math.floor(t)}. ${{ 'Narrow bowl': `One direction is 25 times steeper than the other. Gradient descent is stable only below η = ${fmt(2 / 5)}.`, 'Rosenbrock valley': 'The gradient points across the curved valley, not along it, so plain descent crawls.', Saddle: 'The start is almost balanced on a saddle, where the gradient is nearly zero but there is no minimum.', 'Many traps': 'Every bowl is a local minimum. The method decides which one it falls into.' }[p.f]}`,
  },
];

/* ---------- 3. Data representation ---------- */
LABS.data = [
  {
    title: 'Records become a matrix',
    fps: 20,
    params: [
      R('w1', 'Weight: study hours', -2, 4, 0.1, 2, { live: true }),
      R('w2', 'Weight: attendance', -0.2, 0.3, 0.01, 0.1, { live: true }),
      R('w3', 'Weight: assignments', -2, 4, 0.1, 1, { live: true }),
      R('b', 'Intercept b', -10, 20, 1, 5, { live: true }),
    ],
    terms: [
      ['X', 'design matrix X', 'pencil'],
      ['w', 'weights w', 'blue'],
      ['yhat', 'predictions ŷ', 'blue'],
    ],
    run: () => ({
      X: [
        [2, 70, 5],
        [4, 90, 8],
        [3, 80, 6],
      ],
      who: ['Ayesha', 'Bilal', 'Hina'],
    }),
    frames: () => 121,
    draw(pl, s, p, t) {
      const { W, H } = pl,
        sz = pl.small ? 13 : 17,
        cw = Math.min(86, W * 0.115),
        rh = Math.min(64, H * 0.125),
        x0 = W * (pl.small ? 0.16 : 0.13),
        y0 = H * 0.34,
        w = [p.w1, p.w2, p.w3],
        heads = pl.small ? ['hours', 'attend.', 'assign.'] : ['study hours', 'attendance %', 'assignments'];
      heads.forEach((h, j) =>
        pl.text(h, x0 + cw * (j + 0.5), y0 - 18, { align: 'center', size: pl.small ? 11 : 13, ink: 'faint' }),
      );
      s.X.forEach((r, i) => {
        const f = ease((t - i * 14) / 18),
          slide = (1 - f) * W * 0.5,
          y = y0 + i * rh;
        if (t < i * 14 - 4) return;
        pl.text(s.who[i], x0 - 12 + slide, y + rh / 2, { align: 'right', size: sz - 2, ink: 'faint' });
        r.forEach((v, j) => {
          pl.rect(x0 + j * cw + slide, y + 3, cw - 6, rh - 6, { lw: 1.3, term: 'X' });
          pl.text(String(v), x0 + (j + 0.5) * cw - 3 + slide, y + rh / 2, { align: 'center', size: sz + 2 });
        });
      });
      const xw = x0 + cw * 3 + cw * 0.55,
        f2 = ease((t - 48) / 10);
      if (f2 > 0) {
        pl.text('w', xw + cw / 2, y0 - 18, { align: 'center', size: 15, ink: 'blue' });
        w.forEach((v, i) => {
          pl.rect(xw, y0 + i * rh + 3, cw * 0.9, rh - 6, {
            ink: 'blue',
            fill: 'blue',
            fa: 0.08,
            alpha: f2,
            term: 'w',
          });
          pl.text(fmt(v, 2), xw + cw * 0.45, y0 + (i + 0.5) * rh, { align: 'center', size: sz, ink: 'blue' });
        });
      }
      const xy = xw + cw * 2.1,
        k = Math.floor((t - 60) / 20);
      range(3).forEach(i => {
        if (k < i) return;
        const v = ML.dot(s.X[i], w) + p.b;
        pl.rect(xy, y0 + i * rh + 3, cw, rh - 6, { ink: 'blue', lw: 2.5, term: 'yhat' });
        pl.text(fmt(v, 1), xy + cw / 2, y0 + (i + 0.5) * rh, { align: 'center', size: sz + 2, weight: 600 });
      });
      if (k >= 0) pl.text('ŷ', xy + cw / 2, y0 - 18, { align: 'center', size: 16 });
      if (k >= 0 && k < 3) {
        pl.rect(x0 - 3, y0 + k * rh, cw * 3, rh, { ink: 'pencil', fill: 'mark', fa: 0.3, lw: 0 });
        const q = s.X[k];
        pl.text(
          `${q[0]}×${fmt(w[0], 2)} + ${q[1]}×${fmt(w[1], 2)} + ${q[2]}×${fmt(w[2], 2)} + ${fmt(p.b)} = ${fmt(ML.dot(q, w) + p.b, 1)}`,
          W / 2,
          y0 + rh * 3 + 34,
          { align: 'center', size: pl.small ? 13 : 18 },
        );
      }
    },
    read: (s, p) => [
      ['Shape of X', '3 × 3'],
      ['ŷ', s.X.map(r => fmt(ML.dot(r, [p.w1, p.w2, p.w3]) + p.b, 1)).join(', '), 'blue'],
    ],
    say: (s, p, t) =>
      t < 48
        ? 'Each student becomes one row. Each column is one measurement, in the same order for everyone.'
        : 'Every prediction is one row of X multiplied by the same weights, plus the intercept. These weights are invented for practice, not learned.',
  },
  {
    title: 'A projection hides a direction',
    three: true,
    fps: 26,
    cam: { az: -0.6, el: 0.45 },
    params: [
      O('drop', 'Feature to drop', ['Feature 3', 'Feature 2', 'Feature 1']),
      R('n', 'Observations n', 20, 160, 10, 100),
      SEED,
    ],
    terms: [['x', 'observation', 'pencil']],
    run(p) {
      const r = ML.rng(p.seed),
        y = range(p.n).map(i => i % 2);
      return {
        y,
        X: y.map(c => {
          const a = ML.gauss(r),
            b = ML.gauss(r);
          return [1.1 * a, 1.1 * b, 1.5 + (c ? 0.9 : -0.9) + 0.35 * ML.gauss(r)];
        }),
      };
    },
    frames: () => 61,
    draw(pl, s, p, t) {
      const f = ease(t / 60),
        j = { 'Feature 3': 2, 'Feature 2': 1, 'Feature 1': 0 }[p.drop],
        S = pl.space(pl.full(), { cy: 0.68 }),
        to = j === 2 ? 0 : -3;
      S.frame(3, 0, 3, ['feature 1', 'feature 2', 'feature 3']);
      s.X.forEach((x, i) => {
        const q = [...x];
        q[j] = mix(x[j], to, f);
        if (f > 0 && f < 1) S.seg(x, q, { w: 0.8, alpha: 0.25 });
        S.dot(q, { cls: s.y[i], r: 4.5, term: i === 3 ? 'x' : null });
      });
      S.flush();
    },
    read: (s, p, t) => {
      const j = { 'Feature 3': 2, 'Feature 2': 1, 'Feature 1': 0 }[p.drop],
        k = [0, 1, 2].filter(i => i !== j),
        X3 = s.X,
        X2 = s.X.map(x => k.map(i => x[i])),
        acc = X =>
          accuracy(X, s.y, x =>
            ML.mean(
              ML.knnFit(X, s.y, { k: 6 })
                .neighbours(x)
                .slice(1)
                .map(n => s.y[n.i]),
            ),
          );
      s.acc = s.acc || {};
      s.acc[j] = s.acc[j] || [acc(X3), acc(X2)];
      return [
        ['X', `${p.n} × 3`],
        ['5-NN, leave-one-out, 3 features', pct(s.acc[j][0]), 'green'],
        ['without ' + p.drop.toLowerCase(), pct(s.acc[j][1]), 'green'],
      ];
    },
    say: (s, p) =>
      p.drop === 'Feature 3'
        ? 'Only feature 3 separates squares from circles. Flatten it away and the two kinds overlap completely.'
        : `Dropping ${p.drop.toLowerCase()} loses almost nothing here, because it carried no information about the class.`,
  },
];

/* ---------- 4. Scikit-learn workflow ---------- */
LABS.pipeline = [
  {
    title: 'The leak that looks like success',
    fps: 22,
    params: [
      O('leak', 'Choose features using', ['training rows only', 'all rows (leak)']),
      R('p', 'Number of random features', 50, 600, 50, 400),
      SEED,
    ],
    terms: [
      ['tr', 'training rows', 'blue'],
      ['te', 'held-out rows', 'green'],
      ['chance', 'true accuracy: 50%', 'pencil', 1],
    ],
    run(p) {
      // labels are coin flips, so no honest method can beat 50% on average
      const one = (seed, leak) => {
        const r = ML.rng(seed),
          n = 60,
          y = range(n).map(i => i % 2),
          X = y.map(() => range(p.p).map(() => ML.gauss(r))),
          o = ML.shuffle(range(n), r),
          tr = o.slice(15),
          te = o.slice(0, 15),
          use = leak ? o : tr;
        const diff = (I, j) => {
          let a = 0,
            b = 0,
            na = 0,
            nb = 0;
          for (const i of I)
            if (y[i]) {
              a += X[i][j];
              na++;
            } else {
              b += X[i][j];
              nb++;
            }
          return [a / na, b / nb];
        };
        const top = range(p.p)
            .map(j => {
              const [a, b] = diff(use, j);
              return [Math.abs(a - b), j];
            })
            .sort((a, b) => b[0] - a[0])
            .slice(0, 10)
            .map(q => q[1]),
          m = top.map(j => diff(tr, j));
        return ML.mean(
          te.map(i => {
            let s = 0;
            top.forEach((j, k) => {
              s += (X[i][j] - m[k][1]) ** 2 - (X[i][j] - m[k][0]) ** 2;
            });
            return +(s > 0 === !!y[i]);
          }),
        );
      };
      const runs = l => range(40).map(k => one(p.seed * 1000 + k, l));
      return { honest: runs(false), leak: runs(true) };
    },
    frames: () => 121,
    draw(pl, s, p, t) {
      const { W, H } = pl,
        leak = p.leak !== 'training rows only',
        n = 20,
        st = Math.min(4, Math.floor(t / 24)),
        L = ['Split', 'Choose features', 'Scale and fit', 'Predict', 'Score'],
        top = H * 0.1,
        u = pl.thumb ? W / 21 : Math.min(20, W / 36);
      L.forEach((l, i) =>
        pl.text(l, W * (0.1 + 0.2 * i), top, {
          align: 'center',
          size: pl.small ? 11 : 15,
          weight: i === st ? 600 : 400,
          ink: i <= st ? 'pencil' : 'faint',
        }),
      );
      range(n).forEach(i => {
        const te = i % 4 === 3,
          lane = te ? 1 : 0,
          wait = te && !(leak && st === 1) && st > 0 && st < 3,
          stage = wait ? 0 : st,
          f = ease((t - stage * 24) / 14),
          px = k => W * (0.1 + 0.2 * k) - u * 1.5 + (i % 4) * u,
          sep = st === 0 ? f : 1,
          x = mix(px(Math.max(0, stage - 1)), px(stage), stage ? f : 1),
          y = top + 26 + Math.floor(i / 4) * u * 0.95 + (lane ? sep * u * 5.6 : 0);
        pl.dot(x, y, { cls: te ? 0 : 1, r: u * 0.33, ink: te ? 'green' : 'blue', term: te ? 'te' : 'tr' });
      });
      if (leak && st === 1)
        pl.text('Held-out rows are used here. This is the leak.', W / 2, top + 26 + u * 11.6, {
          align: 'center',
          ink: 'red',
          size: 15,
          weight: 600,
        });
      const b = [pl.small ? 78 : 130, H * 0.6, W - 20, H - 36],
        v = pl.axes(b, [0, 1], [0, 2], {
          xl: 'held-out accuracy over 40 repeats',
          bare: false,
          ny: 0,
          fx: pct,
        });
      pl.path(
        v,
        [
          [0.5, 0],
          [0.5, 2],
        ],
        { dash: [5, 5], w: 1.4, term: 'chance' },
      );
      const show = Math.ceil(40 * ease((t - 80) / 36));
      [
        ['honest', 1.5, 'green'],
        ['leak', 0.5, 'red'],
      ].forEach(([k, y, c]) => {
        pl.text(k === 'honest' ? 'training only' : 'all rows', b[0] - 8, v.Y(y), {
          align: 'right',
          size: 13,
        });
        const seen = {};
        s[k].slice(0, show).forEach(a => {
          seen[a] = (seen[a] || 0) + 1;
          pl.dot(v.X(a), v.Y(y) + 14 - seen[a] * 5, { r: 3.2, ink: c });
        });
        if (show > 39)
          pl.text(pct(ML.mean(s[k])), v.X(ML.mean(s[k])), v.Y(y) + 25, {
            align: 'center',
            size: 13,
            weight: 600,
            halo: true,
          });
      });
    },
    read: s => [
      ['Mean accuracy, honest', pct(ML.mean(s.honest)), 'green'],
      ['Mean accuracy, leaking', pct(ML.mean(s.leak)), 'red'],
      ['Truth', '50%'],
    ],
    say: (s, p) =>
      p.leak === 'training rows only'
        ? 'The labels here are coin flips. Choosing features on training rows only gives the honest answer: about 50%.'
        : 'Same coin flips, but the features were chosen with the held-out rows included. The score looks impressive and means nothing.',
  },
];

/* ---------- 5. Acquisition and scraping ---------- */
const SAMPLE_HTML = `<table id="prices">
<tr><td>B-101</td><td>Notebook, ruled</td><td>180</td></tr>
<tr><td>B-102</td><td>Geometry box</td><td>Rs 450</td></tr>
<tr><td>B-103</td><td>Graph pad</td><td></td></tr>
<tr><td>B-101</td><td>Notebook, ruled</td><td>180</td></tr>
<tr><td>B-104</td><td>Calculator</td><td>2,350</td></tr>
<tr><td>B-105</td><td>Ink pen</td><td>ninety</td></tr>
<tr><td>B-106</td><td>Practical copy</td><td>320</td></tr>
<tr><td>B-107</td><td>Compass</td><td>140</td></tr>
</table>`;
/* A small HTML reader that returns records and remembers what it read, line by line. */
function parseTable(html) {
  // a small hand-written parser: walk through the tags and collect the cells
  const cells = [];
  let i = 0,
    row = -1,
    col = 0;
  while ((i = html.indexOf('<', i)) >= 0) {
    const end = html.indexOf('>', i),
      tag = html.slice(i + 1, end);
    if (tag === 'tr') {
      row++;
      col = 0;
    } else if (tag === 'td') {
      const stop = html.indexOf('</td>', end);
      cells.push({ row, col: col++, text: html.slice(end + 1, stop), from: end + 1, to: stop });
      i = stop;
      continue;
    }
    i = end;
  }
  return cells;
}
const toNumber = s => {
  const c = s.replace(/^Rs\s*/, '').replace(/,/g, '');
  return c === ''
    ? { v: null, why: 'missing' }
    : /^\d+(\.\d+)?$/.test(c)
      ? { v: +c, why: c === s ? '' : 'cleaned' }
      : { v: null, why: 'not a number' };
};
LABS.scrape = [
  {
    title: 'From markup to a table',
    fps: 5,
    params: [O('dup', 'Repeated IDs', ['keep the first', 'keep all'], 'keep the first', { live: true })],
    terms: [
      ['rec', 'record', 'pencil'],
      ['miss', 'missing or invalid', 'red'],
    ],
    run: () => ({ cells: parseTable(SAMPLE_HTML), lines: SAMPLE_HTML.split('\n') }),
    frames: s => s.cells.length + 1,
    open: 0,
    draw(pl, s, p, t) {
      const { W, H, g } = pl,
        n = Math.floor(t + 1e-6),
        cur = s.cells[Math.min(n, s.cells.length - 1)],
        stack = W / H < 1.15 || pl.small,
        thumb = pl.thumb,
        now = s.lines.findIndex((l, i) => s.lines.slice(0, i + 1).join('\n').length >= cur.from),
        fs = thumb ? W / 23 : stack ? Math.min(13, W / 37) : Math.min(14, (W * 0.53) / 36),
        lh = thumb ? H / 5.2 : pl.small ? 17 : stack ? (H * 0.42) / 10 : Math.min(34, (H * 0.8) / 10),
        x0 = 14;
      let pos = 0;
      s.lines.forEach((l, i) => {
        const y = thumb ? H / 2 + (i - now) * lh : pl.small ? 14 + (i - now + 1) * lh : 24 + i * lh;
        if (pl.small && Math.abs(i - now) > (thumb ? 4 : 1)) {
          pos += l.length + 1;
          return;
        }
        g.font = `${fs}px ui-monospace, Menlo, monospace`;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        const cw = g.measureText('m').width;
        if (n < s.cells.length && cur.from >= pos && cur.from <= pos + l.length) {
          g.fillStyle = pl.ink('mark', 0.75);
          g.fillRect(
            x0 + (cur.from - pos) * cw - 2,
            y - lh * 0.4,
            Math.max(6, (cur.to - cur.from) * cw + 4),
            lh * 0.8,
          );
        }
        g.fillStyle = pl.ink('pencil', pos > cur.to ? 0.5 : 0.95);
        g.save();
        if (!stack) {
          g.beginPath();
          g.rect(0, 0, W * 0.53, H);
          g.clip();
        }
        g.fillText(l, x0, y);
        g.restore();
        pos += l.length + 1;
      });
      const tx = stack ? 14 : W * 0.56,
        ty = pl.small ? 72 : stack ? H * 0.5 : 24,
        rh = pl.small ? (H - 80) / 8.6 : stack ? (H * 0.46) / 9.5 : lh,
        cols = [0, 0.2, 0.56, 0.78].map(f => tx + f * (W - tx - 10)),
        seen = new Set();
      ['id', 'item', 'price', 'check'].forEach((h, j) => pl.text(h, cols[j], ty, { size: 13, ink: 'faint' }));
      range(8).forEach(r => {
        const c = s.cells.slice(0, n).filter(c => c.row === r);
        if (!c.length) return;
        const y = ty + (r + 1) * rh,
          id = c[0].text,
          dup = seen.has(id);
        seen.add(id);
        const gone = dup && p.dup === 'keep the first' && c.length === 3;
        c.forEach(q => {
          const nn = q.col === 2 ? toNumber(q.text) : null;
          pl.text(q.col === 2 ? (nn.v === null ? '—' : String(nn.v)) : q.text, cols[q.col], y, {
            size: pl.small ? 12 : 14,
            ink: gone ? 'faint' : 'pencil',
            term: r === 0 && q.col === 0 ? 'rec' : null,
          });
          if (nn) {
            const m = dup ? 'duplicate' : nn.why;
            if (m)
              pl.text(m, cols[3], y, {
                size: 13,
                ink: m === 'cleaned' ? 'pencil' : 'red',
                term: nn.v === null ? 'miss' : null,
              });
          }
        });
        if (gone)
          pl.line(
            [
              [tx, y],
              [cols[2] + 34, y],
            ],
            { w: 1.3, ink: 'red' },
          );
      });
    },
    read(s, p, t) {
      const n = Math.floor(t + 1e-6),
        rows = range(8)
          .map(r => s.cells.filter((c, i) => i < n && c.row === r))
          .filter(r => r.length === 3),
        ids = new Set(rows.map(r => r[0].text)),
        keep =
          p.dup === 'keep the first'
            ? rows.filter((r, i) => rows.findIndex(q => q[0].text === r[0].text) === i)
            : rows,
        ok = keep.map(r => toNumber(r[2].text).v).filter(v => v !== null);
      return [
        ['Records read', rows.length],
        ['Duplicates', rows.length ? pct(1 - ids.size / rows.length) : '—', 'red'],
        ['Price completeness', keep.length ? pct(ok.length / keep.length) : '—', 'green'],
        ['Mean observed price', ok.length ? fmt(ML.mean(ok), 1) + ' PKR' : '—'],
      ];
    },
    say: (s, p, t) =>
      t >= s.cells.length
        ? 'Finished. “Rs 450” and “2,350” were cleaned. The empty price and “ninety” stay missing; they are not turned into zero.'
        : 'The parser walks through the tags and copies each cell into its record. This page is a local sample; nothing is downloaded.',
  },
];

/* ---------- 6. Wrangling and preprocessing ---------- */
LABS.prep = [
  {
    title: 'Filling gaps, then scaling',
    fps: 26,
    params: [
      O('col', 'Real column', ['absences', 'age', 'G3']),
      R('miss', 'Values removed', 0, 0.6, 0.05, 0.25, { fmt: pct }),
      O('how', 'Scaling', ['standardise', 'min–max']),
      SEED,
    ],
    terms: [
      ['obs', 'observed value', 'pencil'],
      ['imp', 'imputed with the mean', 'red'],
      ['mu', 'training mean', 'blue'],
    ],
    run(p) {
      const r = ML.rng(p.seed),
        raw = DATA.rows.map(d => d[p.col]),
        I = ML.shuffle(range(raw.length), r).slice(0, 260),
        v = I.map(i => ({ x: raw[i], miss: r() < p.miss })),
        tr = v.slice(0, 180),
        obs = tr.filter(d => !d.miss).map(d => d.x),
        m = ML.mean(obs),
        full = tr.map(d => (d.miss ? m : d.x)),
        s = ML.sd(full) || 1;
      return { tr, m, s, s0: ML.sd(tr.map(d => d.x)), lo: Math.min(...obs), hi: Math.max(...obs) };
    },
    frames: () => 121,
    draw(pl, s, p, t) {
      const a = ease((t - 12) / 34),
        b = ease((t - 66) / 44),
        sc = x => (p.how === 'standardise' ? (x - s.m) / s.s : (x - s.lo) / (s.hi - s.lo)),
        lo = s.lo,
        hi = s.hi,
        r0 = [lo - (hi - lo) * 0.06, hi + (hi - lo) * 0.06],
        r1 = r0.map(sc),
        box = pl.full(),
        xr = [mix(r0[0], r1[0], b), mix(r0[1], r1[1], b)],
        v = pl.axes(box, xr, [0, 1], {
          xl: t < 66 ? p.col : p.col + (p.how === 'standardise' ? ', standardised' : ', min–max scaled'),
          ny: 0,
        }),
        bins = {},
        u = Math.min(9, (box[3] - box[1]) / 62),
        X = x => mix(v.b[0], v.b[2], (x - r0[0]) / (r0[1] - r0[0]));
      s.tr.forEach(d => {
        const k = d.miss ? s.m : d.x,
          q = Math.round(X(k) / (u * 2));
        if (d.miss && a <= 0) return;
        bins[q] = (bins[q] || 0) + 1;
        const y = box[3] - bins[q] * u * 1.1;
        pl.dot(X(k), d.miss ? mix(box[1], y, a) : y, {
          r: u * 0.48,
          w: 1.2,
          cls: d.miss ? 0 : 1,
          ink: d.miss ? 'red' : undefined,
          term: d.miss ? 'imp' : 'obs',
        });
      });
      pl.line(
        [
          [X(s.m), box[1]],
          [X(s.m), box[3]],
        ],
        { ink: 'blue', w: 2, dash: [6, 5], term: 'mu' },
      );
      pl.text('mean', X(s.m) + 6, box[1] + 8, { ink: 'pencil', size: 13, halo: true });
    },
    live: (s, p) =>
      p.how === 'standardise'
        ? `z=\\dfrac{x-${fmt(s.m, 2)}}{${fmt(s.s, 2)}}`
        : `u=\\dfrac{x-${fmt(s.lo)}}{${fmt(s.hi)}-${fmt(s.lo)}}`,
    read: s => [
      ['Training rows', s.tr.length],
      ['Missing', s.tr.filter(d => d.miss).length, 'red'],
      ['Mean', s.m, 'blue'],
      ['SD before removal', s.s0],
      ['SD after imputing', s.s, 'red'],
    ],
    say: (s, p, t) =>
      t < 12
        ? `Real ${p.col} values from the student file, with some deliberately hidden. The original file has no gaps.`
        : t < 66
          ? 'Every gap receives the training mean, so a tower grows there and the spread shrinks.'
          : 'Scaling changes the numbers on the axis. The shape does not move.',
  },
  {
    title: 'Scaling changes who is near',
    drags: true,
    fps: 24,
    params: [
      R('k', 'Neighbours k', 1, 15, 2, 5),
      O('scale', 'Units', ['raw', 'standardised'], 'raw', { live: true }),
    ],
    terms: [
      ['q', 'query student', 'blue'],
      ['nn', 'nearest neighbours', 'red'],
    ],
    run(p, m) {
      m.q = m.q || [10, 2.4];
      const r = ML.rng(3),
        I = ML.shuffle(range(DATA.rows.length), r).slice(0, 110),
        X = I.map(i => [DATA.rows[i].absences + 0.5 * (r() - 0.5), DATA.rows[i].G1 / 4 + 0.12 * (r() - 0.5)]),
        mu = ML.colMeans(X),
        sd = [0, 1].map(j => ML.sd(X.map(x => x[j])));
      return { m, X, mu, sd, y: I.map(i => +(DATA.rows[i].G3 >= 10)) };
    },
    draw(pl, s, p) {
      const v = pl.axes(pl.full(), [-1, 26], [0, 5], {
          xl: 'absences (0 to 32)',
          yl: 'first grade, as a 0 to 5 scale',
        }),
        z = x => (p.scale === 'raw' ? x : x.map((a, j) => (a - s.mu[j]) / s.sd[j])),
        N = ML.knnFit(s.X.map(z), s.y, { k: p.k }).neighbours(z(s.m.q));
      s.N = N;
      N.forEach(n => pl.path(v, [s.m.q, s.X[n.i]], { ink: 'red', w: 1.6 }));
      scatter(pl, v, s.X, s.y, { r: 4.5 });
      N.forEach(n =>
        pl.dot(v.X(s.X[n.i][0]), v.Y(s.X[n.i][1]), { r: 7, cls: s.y[n.i], ink: 'red', term: 'nn' }),
      );
      const [x, y] = [v.X(s.m.q[0]), v.Y(s.m.q[1])];
      pl.dot(x, y, { r: 9, ink: 'blue', term: 'q' });
      pl.drag(x, y, (a, b) => {
        s.m.q = [clamp(v.ix(a), 0, 25), clamp(v.iy(b), 0.2, 4.8)];
      });
      const d = N.at(-1).d,
        ux = v.X(1) - v.X(0),
        uy = v.Y(0) - v.Y(1),
        a = p.scale === 'raw' ? [d, d] : s.sd.map(q => q * d);
      pl.clip(v.b, () =>
        pl.line(
          range(61).map(i => [
            x + a[0] * ux * Math.cos((i * Math.PI) / 30),
            y + a[1] * uy * Math.sin((i * Math.PI) / 30),
          ]),
          { ink: 'blue', w: 1.3, dash: [5, 5] },
        ),
      );
    },
    read: (s, p) => [
      ['Spread of absences', s.sd[0]],
      ['Spread of grade', s.sd[1]],
      ['Neighbours who passed', s.N ? `${s.N.filter(n => s.y[n.i]).length} of ${p.k}` : ''],
    ],
    say: (s, p) =>
      p.scale === 'raw'
        ? 'Drag the query. In raw units absences dominate, so the neighbourhood is a thin tall strip and the grade barely counts.'
        : 'Each feature is now measured in its own standard deviations, so both decide who is near.',
  },
];

/* ---------- 7. Feature engineering ---------- */
LABS.features = [
  {
    title: 'Lift, cut, and drop back',
    three: true,
    fps: 26,
    cam: { az: -0.5, el: 0.42 },
    params: [R('noise', 'Noise', 0.02, 0.5, 0.02, 0.16), SEED],
    terms: [
      ['phi', 'lifted points', 'pencil'],
      ['plane', 'separating plane', 'blue'],
      ['circle', 'boundary in the original plane', 'blue'],
    ],
    run(p) {
      const d = Gen.rings(120, p.noise, p.seed),
        T = Gen.rings(400, p.noise, p.seed + 500),
        phi = x => [...x, (x[0] ** 2 + x[1] ** 2) * 0.62];
      return { ...d, phi, T, lin: ML.logisticFit(d.X, d.y), m: ML.logisticFit(d.X.map(phi), d.y, { C: 10 }) };
    },
    frames: () => 151,
    draw(pl, s, p, t) {
      const up = ease(t / 45) * (1 - ease((t - 105) / 40)),
        cut = ease((t - 50) / 25) * (1 - ease((t - 108) / 18)),
        ring = ease((t - 120) / 25),
        S = pl.space(pl.full(), { cy: 0.7 }),
        [b, a1, a2, a3] = s.m.beta,
        pz = (x, y) => -(b + a1 * x + a2 * y) / a3;
      S.frame(3, 0, 3, ['x₁', 'x₂', 'x₁² + x₂²']);
      if (up > 0.02)
        S.surface((x, y) => (x * x + y * y < 5.2 ? (x * x + y * y) * 0.62 * up : NaN), 2.4, 16, {
          flat: 1,
          fill: 'c0',
        });
      if (cut > 0.02)
        S.face(
          [
            [-2.6, -2.6],
            [2.6, -2.6],
            [2.6, 2.6],
            [-2.6, 2.6],
          ].map(([x, y]) => [x * cut, y * cut, pz(x * cut, y * cut)]),
          { ink: 'blue', fill: 'blue', fa: 0.2, w: 2, term: 'plane' },
        );
      if (cut > 0.3 || ring > 0) {
        const pts = range(73).map(i => {
          const c = Math.cos((i * Math.PI) / 36),
            q = Math.sin((i * Math.PI) / 36),
            A = a3 * 0.62,
            B = a1 * c + a2 * q,
            r = (-B + Math.sqrt(Math.max(0, B * B - 4 * A * b)) * Math.sign(A)) / (2 * A);
          return [Math.abs(r) * c, Math.abs(r) * q];
        });
        S.path(
          pts.map(q => [...q, (q[0] ** 2 + q[1] ** 2) * 0.62 * up]),
          { ink: 'blue', w: 3.5, term: 'circle', bias: 0.5 },
        );
      }
      s.X.forEach((x, i) =>
        S.dot([x[0], x[1], (x[0] ** 2 + x[1] ** 2) * 0.62 * up], {
          cls: s.y[i],
          r: 4.5,
          term: i === 2 ? 'phi' : null,
        }),
      );
      S.flush();
    },
    read: s => [
      ['Held-out accuracy, original features', pct(accuracy(s.T.X, s.T.y, x => s.lin.proba(x))), 'red'],
      ['with x₁² + x₂²', pct(accuracy(s.T.X, s.T.y, x => s.m.proba(s.phi(x)))), 'green'],
    ],
    say: (s, p, t) =>
      t < 48
        ? 'No straight line separates the two rings. Give each point a height equal to its squared distance from the centre.'
        : t < 105
          ? 'The rings now sit at different heights, so one flat plane separates them. Logistic regression found this plane.'
          : 'Drop back to the original two features. The flat cut becomes a circle.',
  },
];

/* ---------- 8. Training and validation ---------- */
const wave = x => Math.sin(1.4 * x) + 0.3 * x;
const noisy = (n, sg, r) =>
  range(n).map(i => {
    const x = mix(-3, 3, (i + r()) / n);
    return [x, wave(x) + sg * ML.gauss(r)];
  });
const mseOf = (D, b) => ML.mean(D.map(([x, y]) => (y - ML.polyEval(b, x)) ** 2));
const fitD = (D, d, l) =>
  ML.polyFit(
    D.map(q => q[0]),
    D.map(q => q[1]),
    d,
    l,
  );
LABS.validation = [
  {
    title: 'Too stiff, about right, too flexible',
    fps: 2.2,
    params: [R('n', 'Training points', 14, 80, 2, 18), R('sigma', 'Noise', 0, 1, 0.05, 0.35), SEED],
    terms: [
      ['fit', 'fitted polynomial', 'blue'],
      ['train', 'training error', 'pencil'],
      ['val', 'validation error', 'green'],
    ],
    run(p) {
      const r = ML.rng(p.seed * 13),
        T = noisy(p.n, p.sigma, r),
        V = noisy(60, p.sigma, r),
        B = range(13).map(d => fitD(T, d));
      return { T, V, B, e: B.map(b => [mseOf(T, b), mseOf(V, b)]) };
    },
    frames: () => 13,
    open: 0.25,
    draw(pl, s, p, t) {
      const [A, B] = pl.split(0.56),
        v = pl.axes(A, [-3, 3], [-2.8, 2.8], { xl: 'x', yl: 'y' }),
        i = Math.floor(t),
        f = ease(t - i),
        b0 = s.B[i],
        b1 = s.B[Math.min(12, i + 1)],
        top = Math.max(0.6, Math.min(4, s.e[0][1] * 1.3)),
        w = pl.axes(B, [0, 12], [0, top], { xl: 'degree', yl: 'mean squared error', nx: 6 });
      pl.curve(v, wave, { w: 1.4, dash: [5, 5], alpha: 0.6 });
      s.V.forEach(q => pl.dot(v.X(q[0]), v.Y(q[1]), { cls: 0, r: 3.2, ink: 'green', w: 1.3, alpha: 0.75 }));
      s.T.forEach(q => pl.dot(v.X(q[0]), v.Y(q[1]), { r: 5 }));
      pl.curve(v, x => mix(ML.polyEval(b0, x), ML.polyEval(b1, x), f), { ink: 'blue', w: 3, term: 'fit' });
      pl.clip([B[0] - 8, B[1], B[2] + 8, B[3] + 4], () =>
        [0, 1].forEach(k => {
          const q = s.e.slice(0, i + 1).map((e, d) => [d, Math.min(e[k], top * 1.2)]);
          pl.path(
            w,
            s.e.map((e, d) => [d, Math.min(e[k], top * 1.2)]),
            { w: 1, alpha: 0.3, ink: k ? 'green' : 'pencil' },
          );
          if (q.length > 1) pl.path(w, q, { w: 2.6, ink: k ? 'green' : 'pencil' });
          pl.dot(w.X(i), w.Y(Math.min(q.at(-1)[1], top)), {
            r: 6,
            cls: k ? 0 : 1,
            ink: k ? 'green' : 'pencil',
            term: k ? 'val' : 'train',
          });
        }),
      );
    },
    read: (s, p, t) => {
      const i = Math.round(t);
      return [
        ['Degree', i],
        ['Training MSE', s.e[i][0]],
        ['Validation MSE', s.e[i][1], 'green'],
        ['Best degree', s.e.reduce((a, e, d) => (e[1] < s.e[a][1] ? d : a), 0), 'green'],
      ];
    },
    say: (s, p, t) => {
      const i = Math.round(t),
        b = s.e.reduce((a, e, d) => (e[1] < s.e[a][1] ? d : a), 0);
      return i < b
        ? `Degree ${i}: still too stiff. Both errors can fall.`
        : i === b
          ? `Degree ${i}: the lowest validation error for this sample.`
          : `Degree ${i}: training error keeps falling, but the open squares, which the model never saw, are predicted worse.`;
    },
  },
  {
    title: 'Five folds take turns',
    fps: 14,
    params: [R('d', 'Degree', 0, 10, 1, 4), R('sigma', 'Noise', 0, 1, 0.05, 0.4), SEED],
    terms: [
      ['V', 'held-out fold', 'green'],
      ['T', 'training folds', 'blue'],
    ],
    run(p) {
      const D = noisy(40, p.sigma, ML.rng(p.seed * 17)).sort((a, b) => a[0] - b[0]),
        F = ML.shuffle(range(40), ML.rng(p.seed)).map(i => i % 5),
        m = range(5).map(k => {
          const b = fitD(
            D.filter((_, i) => F[i] !== k),
            p.d,
          );
          return {
            b,
            e: mseOf(
              D.filter((_, i) => F[i] === k),
              b,
            ),
          };
        });
      return { D, F, m };
    },
    frames: () => 101,
    draw(pl, s, p, t) {
      const k = Math.min(4, Math.floor(t / 20)),
        [A, B] = pl.split(0.58),
        v = pl.axes(A, [-3, 3], [-2.8, 2.8], { xl: 'x', yl: 'y' }),
        top = Math.max(...s.m.map(m => m.e)) * 1.25,
        w = pl.axes(B, [0, 6], [0, top], {
          xl: 'fold',
          yl: 'error on that fold',
          nx: 6,
          fx: i => (i > 0 && i < 6 ? String(i) : ''),
        });
      range(k).forEach(j => pl.curve(v, x => ML.polyEval(s.m[j].b, x), { w: 1, alpha: 0.3, ink: 'blue' }));
      pl.curve(v, x => ML.polyEval(s.m[k].b, x), { w: 3, ink: 'blue' });
      s.D.forEach((q, i) => {
        const h = s.F[i] === k;
        pl.dot(v.X(q[0]), v.Y(q[1]), {
          cls: h ? 0 : 1,
          r: h ? 6 : 4.5,
          ink: h ? 'green' : 'blue',
          term: h ? 'V' : 'T',
        });
      });
      range(k + 1).forEach(j => {
        const h = s.m[j].e * (j === k ? ease((t - k * 20) / 14) : 1);
        pl.rect(w.X(j + 0.72), w.Y(h), w.X(0.56) - w.X(0), w.Y(0) - w.Y(h), {
          ink: 'green',
          fill: 'green',
          fa: 0.2,
        });
      });
      if (t >= 99) {
        const m = ML.mean(s.m.map(m => m.e));
        pl.path(
          w,
          [
            [0.4, m],
            [5.7, m],
          ],
          { ink: 'green', dash: [6, 4] },
        );
      }
    },
    read: (s, p, t) => [
      ['Fold', Math.min(5, Math.floor(t / 20) + 1)],
      ['Its error', s.m[Math.min(4, Math.floor(t / 20))].e, 'green'],
      ['Mean of 5', ML.mean(s.m.map(m => m.e)), 'green'],
      ['SD of 5', ML.sd(s.m.map(m => m.e))],
    ],
    say: (s, p, t) =>
      `Fold ${Math.min(5, Math.floor(t / 20) + 1)} is held out (open squares). The curve is fitted to the filled points only, then scored on the squares.`,
  },
  {
    title: 'Bias and variance',
    fps: 9,
    params: [
      R('d', 'Degree', 0, 12, 1, 3),
      R('lam', 'Ridge λ', -6, 1, 0.25, -6, { fmt: log10 }),
      R('n', 'Points per sample', 10, 80, 2, 20),
      R('sigma', 'Noise σ', 0, 1, 0.05, 0.35),
      SEED,
    ],
    terms: [
      ['bias', 'bias²: average fit against truth', 'red'],
      ['var', 'variance: spread of the fits', 'blue'],
      ['noise', 'noise σ²', 'pencil', 1],
    ],
    run(p) {
      const G = range(41).map(i => -3 + i * 0.15),
        go = (d, B) => {
          const r = ML.rng(p.seed * 997),
            fits = range(B).map(() => fitD(noisy(p.n, p.sigma, r), d, Math.max(1e-9, 10 ** p.lam)));
          let bias = 0,
            vr = 0;
          const avg = G.map(x => {
            const q = fits.map(b => ML.polyEval(b, x)),
              m = ML.mean(q);
            bias += (m - wave(x)) ** 2 / G.length;
            vr += ML.sd(q) ** 2 / G.length;
            return m;
          });
          bias = Math.max(0, bias - vr / B);
          /* remove the part of bias² that is only sampling noise */ return { fits, avg, bias, vr };
        };
      return {
        G,
        me: go(p.d, 40),
        all: range(13).map(d => {
          const { bias, vr } = go(d, 40);
          return { bias, vr };
        }),
      };
    },
    frames: () => 40,
    draw(pl, s, p, t) {
      const [A, B] = pl.split(0.56),
        v = pl.axes(A, [-3, 3], [-2.8, 2.8], { xl: 'x', yl: 'y' }),
        n = Math.floor(t) + 1;
      s.me.fits.slice(0, n).forEach((b, i) =>
        pl.curve(v, x => ML.polyEval(b, x), {
          ink: 'blue',
          w: i === n - 1 ? 2 : 1,
          alpha: i === n - 1 ? 1 : 0.25,
          term: i === n - 1 ? 'var' : null,
        }),
      );
      pl.curve(v, wave, { w: 2, dash: [6, 5] });
      const av = x => ML.mean(s.me.fits.slice(0, n).map(b => ML.polyEval(b, x)));
      pl.curve(v, av, { ink: 'red', w: 3.2, term: 'bias' });
      const lim = 1.6,
        w = pl.axes(B, [0, 12], [0, lim], { xl: 'degree', yl: 'expected squared error', nx: 6 }),
        c = y => Math.min(y, lim * 1.1);
      pl.clip([B[0], B[1], B[2] + 8, B[3] + 2], () => {
        pl.path(
          w,
          s.all.map((a, d) => [d, c(a.bias)]),
          { ink: 'red', w: 2.2, term: 'bias' },
        );
        pl.path(
          w,
          s.all.map((a, d) => [d, c(a.vr)]),
          { ink: 'blue', w: 2.2, term: 'var' },
        );
        pl.path(
          w,
          [
            [0, p.sigma ** 2],
            [12, p.sigma ** 2],
          ],
          { dash: [5, 5], w: 1.4, term: 'noise' },
        );
        pl.path(
          w,
          s.all.map((a, d) => [d, c(a.bias + a.vr + p.sigma ** 2)]),
          { w: 3 },
        );
      });
      pl.path(
        w,
        [
          [p.d, 0],
          [p.d, lim],
        ],
        { w: 1, alpha: 0.5 },
      );
      pl.text(
        'total',
        w.X(p.d) + 6,
        w.Y(Math.min(lim * 0.94, s.all[p.d].bias + s.all[p.d].vr + p.sigma ** 2)) - 10,
        { size: 13, weight: 600, halo: true },
      );
    },
    live: (s, p) =>
      `\\underbrace{${fmt(s.me.bias)}}_{\\text{bias}^2}+\\underbrace{${fmt(s.me.vr)}}_{\\text{variance}}+\\underbrace{${fmt(p.sigma ** 2)}}_{\\sigma^2}=${fmt(s.me.bias + s.me.vr + p.sigma ** 2)}`,
    read: (s, p) => [
      ['Bias²', s.me.bias, 'red'],
      ['Variance', s.me.vr, 'blue'],
      ['Noise', p.sigma ** 2],
      ['Total', s.me.bias + s.me.vr + p.sigma ** 2],
    ],
    say: s =>
      s.me.bias > 3 * s.me.vr
        ? 'Underfitting: the fits agree with each other but miss the dashed truth together.'
        : s.me.vr > 3 * s.me.bias
          ? 'Overfitting: each new sample gives a very different curve.'
          : 'Forty new samples from the same process. Their average is the red curve; their disagreement is the variance.',
  },
  {
    title: 'Moving the threshold',
    fps: 22,
    params: [
      R('sep', 'Separation of the classes', 0, 3.5, 0.1, 1.6),
      R('prev', 'Share that is positive', 0.05, 0.6, 0.05, 0.3, { fmt: pct }),
      R('cfn', 'Cost of a miss', 1, 12, 1, 4, { live: true }),
      SEED,
    ],
    terms: [
      ['t', 'threshold', 'blue'],
      ['fn', 'missed positives', 'red'],
      ['fp', 'false alarms', 'red'],
      ['tp', 'true positives', 'blue'],
    ],
    run(p) {
      const r = ML.rng(p.seed * 19),
        n = 240,
        y = range(n).map(i => +(i < n * p.prev)),
        s = y.map(c => ML.sigmoid((c ? p.sep / 2 : -p.sep / 2) * 1.6 + 1.1 * ML.gauss(r)));
      return { y, s, curve: ML.rankCurve(y, s), auc: ML.rocAuc(y, s) };
    },
    frames: () => 101,
    open: 0.5,
    draw(pl, s, p, t) {
      const th = t / 100,
        [A, B] = pl.split(0.52),
        v = pl.axes(A, [0, 1], [0, 1], { xl: 'predicted probability', ny: 0 }),
        c = ML.confusion(s.y, s.s, th),
        bins = {},
        u = Math.min(8, (A[2] - A[0]) / 52),
        mid = (A[1] + A[3]) / 2;
      s.s.forEach((q, i) => {
        const k = s.y[i] + '_' + Math.round(q * 50);
        bins[k] = (bins[k] || 0) + 1;
        const h = bins[k] * u,
          y = s.y[i] ? mid - h : mid + h + 4,
          wrong = q >= th !== !!s.y[i];
        pl.dot(v.X(Math.round(q * 50) / 50), y, {
          cls: s.y[i],
          r: u * 0.42,
          w: 1.3,
          ink: wrong ? 'red' : undefined,
        });
      });
      pl.line(
        [
          [A[0], mid + 2],
          [A[2], mid + 2],
        ],
        { w: 1, alpha: 0.4 },
      );
      pl.text('actually positive', A[0] + 8, A[1] + 8, { size: 13 });
      pl.text('actually negative', A[0] + 8, A[3] - 10, { size: 13 });
      pl.line(
        [
          [v.X(th), A[1]],
          [v.X(th), A[3]],
        ],
        { ink: 'blue', w: 3, term: 't' },
      );
      pl.drag(v.X(th), mid, (x, y, f) => f.go(clamp(v.ix(x), 0, 1) * 100));
      const h = B[3] - B[1],
        [cb, rr] = pl.parts(B, [B[0], B[1] + 8, B[2], B[1] + h * 0.36], [B[0], B[1] + h * 0.47, B[2], B[3]]),
        rb = pl.square(rr);
      pl.confusion(cb, c);
      const w = pl.axes(rb, [0, 1], [0, 1], { xl: 'false positive rate', yl: 'recall', nx: 2, ny: 2 });
      pl.path(
        w,
        s.curve.map(q => [q.fpr, q.tpr]),
        { ink: 'blue', w: 2.4 },
      );
      pl.path(
        w,
        [
          [0, 0],
          [1, 1],
        ],
        { w: 1, dash: [4, 4], alpha: 0.5 },
      );
      const sc = ML.scores(c);
      pl.dot(w.X(sc.fpr), w.Y(sc.recall), { ink: 'blue', r: 7, term: 't' });
    },
    live: (s, p, t) => {
      const c = ML.confusion(s.y, s.s, t / 100);
      return `\\text{precision}=\\frac{${c.tp}}{${c.tp}+${c.fp}}\\qquad \\text{recall}=\\frac{${c.tp}}{${c.tp}+${c.fn}}`;
    },
    read: (s, p, t) => {
      const c = ML.confusion(s.y, s.s, t / 100),
        q = ML.scores(c),
        cost = k => {
          const c = ML.confusion(s.y, s.s, k / 100);
          return c.fp + p.cfn * c.fn;
        },
        best = range(101).reduce((a, k) => (cost(k) < cost(a) ? k : a), 0);
      return [
        ['Threshold', t / 100, 'blue'],
        ['Precision', pct(q.precision)],
        ['Recall', pct(q.recall)],
        ['F1', fmt(q.f1)],
        ['ROC AUC', s.auc],
        ['Total cost', c.fp + p.cfn * c.fn, 'red'],
        ['Cheapest threshold', best / 100, 'blue'],
      ];
    },
    say: (s, p) =>
      `Drag the line. A miss costs ${p.cfn} false alarms, so in theory a calibrated model should flag at ${fmt(1 / (1 + p.cfn), 2)} and above.`,
  },
];
