/* Figures for experiments 9 to 19, and the home page. */

/* ---------- 9. k nearest neighbours ---------- */
LABS.knn = [
  {
    title: 'Grow until you hold k',
    drags: true,
    fps: 30,
    params: [
      R('k', 'Neighbours k', 1, 41, 2, 7),
      O('metric', 'Distance', ['Euclidean (L2)', 'Manhattan (L1)']),
      R('noise', 'Noise', 0.05, 0.7, 0.05, 0.35),
      SEED,
    ],
    terms: [
      ['q', 'query x', 'blue'],
      ['N', 'the k nearest', 'blue'],
      ['reg', 'predicted circle', 'blue'],
      ['held', 'held-out accuracy', 'green'],
    ],
    run(p, m) {
      m.q = m.q || [0.55, -0.2];
      const P = p.metric[0] === 'E' ? 2 : 1,
        D = Gen.moons(120, p.noise, p.seed),
        T = Gen.moons(200, p.noise, p.seed + 300),
        O = T.X.map(x => ML.knnFit(D.X, D.y, { k: 41, p: P }).neighbours(x)),
        acc = range(21)
          .map(j => 2 * j + 1)
          .map(k => [
            k,
            ML.mean(T.X.map((_, i) => +(ML.mean(O[i].slice(0, k).map(n => D.y[n.i])) >= 0.5 === !!T.y[i]))),
          ]);
      return { m, ...D, P, acc, f: ML.knnFit(D.X, D.y, { k: p.k, p: P }) };
    },
    frames: () => 61,
    open: 1,
    draw(pl, s, p, t, { key }) {
      const [A, B] = pl.split(0.66),
        b = pl.square(A),
        v = pl.axes(b, ...SQ, { xl: 'feature 1', yl: 'feature 2' }),
        N = s.f.neighbours(s.m.q),
        F = pl.field('k' + key, v, (x, y) => s.f.proba([x, y]), 44),
        f = ease(t / 45),
        d = N.at(-1).d * f,
        u = v.X(1) - v.X(0),
        [x, y] = [v.X(s.m.q[0]), v.Y(s.m.q[1])];
      s.N = N;
      pl.hatch(v, F, 0.5);
      pl.contour(v, F, 0.5, { w: 2, term: 'reg' });
      pl.clip(b, () =>
        s.P === 2
          ? pl.ring(x, y, d * u, { ink: 'blue', w: 2, fill: 'blue', fa: 0.07 })
          : pl.line(
              [
                [x + d * u, y],
                [x, y - d * u],
                [x - d * u, y],
                [x, y + d * u],
              ],
              { ink: 'blue', w: 2, close: true, fill: 'blue', fa: 0.07 },
            ),
      );
      scatter(pl, v, s.X, s.y, { r: 4.5 });
      N.filter(n => n.d <= d + 1e-9).forEach(n => {
        const q = [v.X(s.X[n.i][0]), v.Y(s.X[n.i][1])];
        pl.line([[x, y], q], { ink: 'blue', w: 1.4, alpha: 0.6 });
        pl.dot(...q, { cls: s.y[n.i], r: 6.5, ink: 'blue', term: 'N' });
      });
      pl.dot(x, y, { cls: 3, r: 9, ink: 'blue', w: 4, term: 'q' });
      pl.drag(x, y, (a, c) => {
        s.m.q = [clamp(v.ix(a), -2.9, 2.9), clamp(v.iy(c), -2.9, 2.9)];
      });
      const h = B[3] - B[1],
        [vb, ab] = pl.parts(
          B,
          [B[0], B[1] + 18, B[2], B[1] + h * 0.3],
          [B[0] + 6, B[1] + h * 0.48, B[2], B[3]],
        ),
        vote = ML.mean(N.map(n => s.y[n.i])),
        vf = ease((t - 42) / 16);
      pl.text('Votes', vb[0], vb[1] - 10, { size: 14, weight: 600 });
      [1, 0].forEach((c, i) => {
        const n = N.filter(q => s.y[q.i] === c).length,
          yy = vb[1] + 14 + i * 30;
        pl.dot(vb[0] + 8, yy, { cls: c, r: 6 });
        pl.rect(vb[0] + 24, yy - 9, (((vb[2] - vb[0] - 60) * n) / p.k) * vf, 18, {
          ink: 'blue',
          fill: 'blue',
          fa: c === +(vote >= 0.5) ? 0.4 : 0.1,
        });
        pl.text(String(n), vb[2] - 20, yy, { size: 15, weight: 600 });
      });
      const w = pl.axes(ab, [1, 41], [0.5, 1], {
        xl: 'k',
        yl: 'held-out accuracy',
        nx: 4,
        ny: 4,
        fy: q => Math.round(q * 100) + '%',
      });
      pl.path(w, s.acc, { ink: 'green', w: 2.4, term: 'held' });
      const a = s.acc.find(q => q[0] === p.k);
      pl.dot(w.X(p.k), w.Y(a[1]), { cls: 0, ink: 'green', r: 6 });
    },
    read: (s, p) => [
      ['Share of circles', fmt(s.f.proba(s.m.q), 2), 'blue'],
      ['Prediction', s.f.proba(s.m.q) >= 0.5 ? 'circle' : 'square', 'blue'],
      ['Held-out accuracy', pct(s.acc.find(q => q[0] === p.k)[1]), 'green'],
      ['Best k', s.acc.reduce((a, q) => (q[1] > a[1] ? q : a))[0], 'green'],
    ],
    say: (s, p) =>
      `Drag the cross. The ${s.P === 2 ? 'circle' : 'diamond'} grows until it holds ${p.k} training point${p.k > 1 ? 's' : ''}, then they vote. ${p.k < 4 ? 'With so few voters, single odd points make islands.' : p.k > 30 ? 'With so many voters, the boundary becomes very smooth.' : ''}`,
  },
];

/* The level line of a surface, drawn on the surface itself. */
const belief = (S, f, h, r = 2.9, n = 48) => {
  const at = k => -r + (2 * r * k) / n;
  for (let i = 0; i < n; i++) {
    for (const flip of [0, 1]) {
      let prev = null;
      for (let j = 0; j <= n; j++) {
        const g = (u, v) => (flip ? f(v, u) - h : f(u, v) - h),
          a = g(at(i), at(j)),
          b = g(at(i + 1), at(j));
        if (a > 0 !== b > 0) {
          const u = mix(at(i), at(i + 1), a / (a - b)),
            p = flip ? [at(j), u, h] : [u, at(j), h];
          if (prev && Math.hypot(p[0] - prev[0], p[1] - prev[1]) < 0.3)
            S.seg(prev, p, { ink: 'pencil', w: 2.6, bias: 1.1, term: i === n / 2 ? 'half' : null });
          prev = p;
        } else prev = null;
      }
    }
  }
};
/* ---------- 10. Naive Bayes ---------- */
const gaussCurve = (v, r, mu, sd) => {
  const o = [];
  for (let i = 0; i <= 60; i++) {
    const x = mix(r[0], r[1], i / 60);
    o.push([x, Math.exp(-0.5 * ((x - mu) / sd) ** 2) / (sd * 2.5066)]);
  }
  return o;
};
LABS.nb = [
  {
    title: 'Evidence arrives one feature at a time',
    drags: true,
    fps: 18,
    params: [
      R('prior', 'Prior P(circle)', 0.05, 0.95, 0.05, 0.5, { live: true }),
      R('noise', 'Noise', 0.1, 0.8, 0.05, 0.45),
      SEED,
    ],
    terms: [
      ['prior', 'prior', 'pencil'],
      ['lik', 'likelihood of each feature', 'blue'],
      ['post', 'posterior', 'blue'],
      ['q', 'query x', 'red'],
    ],
    run(p, m) {
      m.q = m.q || [0.5, -0.4];
      const D = Gen.blobs(120, p.noise, p.seed),
        T = Gen.blobs(400, p.noise, p.seed + 200);
      return { m, ...D, T };
    },
    frames: () => 81,
    open: 1,
    draw(pl, s, p, t, { key }) {
      const M = ML.naiveBayesFit(s.X, s.y, { prior: p.prior });
      s.M = M;
      const [A, B] = pl.split(0.56),
        b = pl.square(A),
        v = pl.axes(b, ...SQ, { xl: 'feature 1', yl: 'feature 2' }),
        F = pl.field('n' + key + p.prior, v, (x, y) => M.score([x, y]));
      pl.hatch(v, F, 0);
      pl.contour(v, F, 0, { w: 2.4, term: 'post' });
      scatter(pl, v, s.X, s.y, { r: 4, alpha: 0.8 });
      M.cls.forEach((c, k) => {
        [1, 2].forEach(q =>
          pl.path(
            v,
            range(49).map(i => [
              c.mu[0] + q * Math.sqrt(c.v[0]) * Math.cos((i * Math.PI) / 24),
              c.mu[1] + q * Math.sqrt(c.v[1]) * Math.sin((i * Math.PI) / 24),
            ]),
            { ink: 'blue', w: 1.5, dash: k ? null : [5, 4], term: 'lik' },
          ),
        );
      });
      const q = s.m.q;
      pl.dot(v.X(q[0]), v.Y(q[1]), { cls: 3, r: 9, w: 4, ink: 'red', term: 'q' });
      pl.drag(v.X(q[0]), v.Y(q[1]), (a, c) => {
        s.m.q = [clamp(v.ix(a), -2.9, 2.9), clamp(v.iy(c), -2.9, 2.9)];
      });
      const L = [
          Math.log(p.prior / (1 - p.prior)),
          M.logLik(q, 1, 0) - M.logLik(q, 0, 0),
          M.logLik(q, 1, 1) - M.logLik(q, 0, 1),
        ],
        rows = ['Prior', '× feature 1', '× feature 2'],
        h = (B[3] - B[1]) / 3.6,
        bw = B[2] - B[0];
      let acc = 0;
      pl.text(pl.small ? 'Share for circles' : 'Share for circles after each step', B[0], B[1] + 4, {
        size: 14,
        weight: 600,
      });
      rows.forEach((l, i) => {
        const f = ease((t - i * 26) / 20),
          prev = ML.sigmoid(acc);
        acc += L[i];
        const now = ML.sigmoid(acc);
        if (f <= 0) return;
        const sh = i ? mix(prev, now, f) : now * f,
          y = B[1] + 30 + i * h;
        pl.text(
          l + (i ? `${pl.small ? ',' : ': likelihood'} ratio ${fmt(Math.exp(L[i]), 2)}` : ''),
          B[0],
          y,
          { size: 13 },
        );
        pl.rect(B[0], y + 11, bw, h * 0.42, { lw: 1 });
        pl.rect(B[0], y + 11, bw * sh, h * 0.42, {
          ink: 'blue',
          fill: 'blue',
          fa: 0.3,
          term: i === 2 ? 'post' : i ? 'lik' : 'prior',
        });
        pl.text(pct(sh), B[0] + clamp(bw * sh + 6, 0, bw - 48), y + 11 + h * 0.21, { size: 14, weight: 600 });
      });
    },
    live: (s, p) =>
      s.M
        ? `P(\\text{circle}\\mid x)=\\frac{${fmt(Math.exp(s.M.joint(s.m.q, 1)), 4)}}{${fmt(Math.exp(s.M.joint(s.m.q, 1)), 4)}+${fmt(Math.exp(s.M.joint(s.m.q, 0)), 4)}}=${fmt(s.M.proba(s.m.q))}`
        : '',
    read: (s, p) => {
      const M = ML.naiveBayesFit(s.X, s.y, { prior: p.prior });
      return [
        ['Posterior P(circle | x)', M.proba(s.m.q), 'blue'],
        ['Held-out accuracy', pct(accuracy(s.T.X, s.T.y, x => M.proba(x))), 'green'],
      ];
    },
    say: () =>
      'Drag the cross. The prior starts the bar, then each feature pushes it by its likelihood ratio. Ellipses show one and two standard deviations.',
  },
  {
    title: 'When the classes tilt',
    params: [
      R('sep', 'Distance between means', 0, 4, 0.1, 1.6),
      R('s0', 'Spread of squares', 0.4, 1.6, 0.05, 0.9),
      R('s1', 'Spread of circles', 0.4, 1.6, 0.05, 0.9),
      R('r0', 'Correlation, squares', -0.9, 0.9, 0.1, 0.7),
      R('r1', 'Correlation, circles', -0.9, 0.9, 0.1, -0.3),
      R('prior', 'Prior P(circle)', 0.05, 0.95, 0.05, 0.5),
    ],
    terms: [
      ['bayes', 'best possible boundary', 'blue'],
      ['naive', 'naive Bayes boundary', 'red', 1],
    ],
    run(p) {
      const r = ML.rng(5),
        m = [
          [-p.sep / 2, 0],
          [p.sep / 2, 0],
        ],
        S = [p.s0, p.s1],
        C = [p.r0, p.r1],
        pdf = (x, y, c, full) => {
          const a = (x - m[c][0]) / S[c],
            b = (y - m[c][1]) / S[c],
            q = full ? C[c] : 0;
          return (
            ((c ? p.prior : 1 - p.prior) * Math.exp(-(a * a - 2 * q * a * b + b * b) / (2 * (1 - q * q)))) /
            (2 * Math.PI * S[c] ** 2 * Math.sqrt(1 - q * q))
          );
        },
        f = full => (x, y) => Math.log(pdf(x, y, 1, full) + 1e-300) - Math.log(pdf(x, y, 0, full) + 1e-300);
      let e = [0, 0];
      const h = 0.1;
      for (let x = -7; x < 7; x += h)
        for (let y = -7; y < 7; y += h) {
          const a = pdf(x, y, 0, 1),
            b = pdf(x, y, 1, 1);
          e[0] += Math.min(a, b) * h * h;
          e[1] += (f(0)(x, y) > 0 ? a : b) * h * h;
        }
      const y = range(200).map(() => +(r() < p.prior));
      return {
        f,
        e,
        y,
        X: y.map(c => {
          const a = ML.gauss(r),
            b = ML.gauss(r);
          return [m[c][0] + S[c] * a, S[c] * (C[c] * a + Math.sqrt(1 - C[c] ** 2) * b)];
        }),
      };
    },
    draw(pl, s, p, t, { key }) {
      const b = pl.square(pl.full()),
        v = pl.axes(b, [-4, 4], [-4, 4], { xl: 'feature 1', yl: 'feature 2' }),
        F = pl.field('b' + key, v, s.f(1)),
        N = pl.field('m' + key, v, s.f(0));
      pl.hatch(v, F, 0);
      pl.clip(b, () => scatter(pl, v, s.X, s.y, { r: 4 }));
      pl.contour(v, F, 0, { w: 3, term: 'bayes' });
      pl.contour(v, N, 0, { w: 2.4, ink: 'red', dash: [7, 5], term: 'naive' });
    },
    read: s => [
      ['Smallest possible error', pct(s.e[0]), 'blue'],
      ['Error of naive Bayes', pct(s.e[1]), 'red'],
    ],
    say: (s, p) =>
      Math.abs(p.r0 - p.r1) < 1e-9 && Math.abs(p.s0 - p.s1) < 1e-9
        ? 'Equal covariance matrices: the best boundary is a straight line.'
        : 'Unequal covariance matrices: the best boundary is a curve. Naive Bayes ignores the tilt and pays for it.',
  },
  {
    title: 'Belief as a surface',
    three: true,
    cam: { az: -0.5, el: 0.5 },
    params: [
      R('a', 'Feature 1 of the query', -2.6, 2.6, 0.1, 0.4, { live: true }),
      R('b', 'Feature 2 of the query', -2.6, 2.6, 0.1, -0.3, { live: true }),
      R('prior', 'Prior P(circle)', 0.02, 0.98, 0.02, 0.5),
      R('noise', 'Noise', 0.1, 0.9, 0.05, 0.5),
      SEED,
    ],
    terms: [
      ['post', 'P(circle | x)', 'blue'],
      ['q', 'query x', 'red'],
      ['half', 'where belief is 50%', 'pencil', 1],
    ],
    run(p) {
      const D = Gen.blobs(90, p.noise, p.seed),
        T = Gen.blobs(400, p.noise, p.seed + 200);
      return { ...D, T, m: ML.naiveBayesFit(D.X, D.y, { prior: p.prior }) };
    },
    draw(pl, s, p) {
      const S = pl.space(pl.full(), { cy: 0.72 }),
        H = 2.6,
        f = (x, y) => H * s.m.proba([x, y]),
        q = [p.a, p.b],
        z = f(...q);
      S.frame(3, 0, 3, ['feature 1', 'feature 2', 'P(circle | x)']);
      S.surface(f, 2.9, 24, { hi: H });
      belief(S, f, H / 2);
      s.X.forEach((x, i) => {
        if (Math.abs(x[0]) < 2.9 && Math.abs(x[1]) < 2.9)
          S.dot([...x, 0], { cls: s.y[i], r: 3.6, alpha: 0.85, bias: -3 });
      });
      S.seg([...q, 0], [...q, z], { ink: 'red', w: 3, bias: 0.6 });
      S.dot([...q, z + 0.05], { ink: 'red', r: 9, term: 'q', bias: 1.2 });
      S.flush();
    },
    read: (s, p) => [
      ['P(circle | x)', pct(s.m.proba([p.a, p.b])), 'blue'],
      ['Prediction', s.m.proba([p.a, p.b]) >= 0.5 ? 'circle' : 'square', 'red'],
      ['Held-out accuracy', pct(accuracy(s.T.X, s.T.y, x => s.m.proba(x))), 'green'],
    ],
    say: (s, p) =>
      `Height is belief. At this query the model is ${pct(s.m.proba([p.a, p.b]))} sure of a circle. ${p.prior > 0.7 ? 'A strong prior lifts the whole surface, so squares need more evidence.' : p.prior < 0.3 ? 'A weak prior lowers the whole surface, so circles need more evidence.' : 'Move the prior and watch the cliff slide sideways while its shape stays the same.'}`,
  },
];

/* ---------- 11. Linear regression ---------- */
const lineData = (n, noise, seed) => {
  const r = ML.rng(seed * 23);
  return range(n).map(() => {
    const x = mix(-2.6, 2.6, r());
    return [x, 0.4 + 0.8 * x + noise * ML.gauss(r)];
  });
};
const linTerms = [
  ['res', 'residuals, squared', 'red'],
  ['line', 'fitted line', 'blue'],
  ['ball', 'current (w, b)', 'blue'],
  ['best', 'least-squares answer', 'green'],
];
const linRun = (p, m) => {
  const k = [p.n, p.noise, p.seed].join();
  if (m.k !== k) {
    m.k = k;
    m.D = lineData(p.n, p.noise, p.seed);
  }
  const A = m.D.map(q => [1, q[0]]),
    y = m.D.map(q => q[1]),
    L = ML.eigSym([
      [1, ML.mean(A.map(a => a[1]))],
      [ML.mean(A.map(a => a[1])), ML.mean(A.map(a => a[1] ** 2))],
    ]).values[0];
  return {
    D: m.D,
    A,
    y,
    L,
    best: ML.leastSquares(
      m.D.map(q => [q[0]]),
      y,
    ),
    h: ML.gradientDescent(
      [-1.8, -1.2],
      w => ML.halfMSEGrad(A, y, w),
      w => ML.halfMSE(A, y, w),
      p.eta,
      80,
    ),
  };
};
const linParams = [
  R('eta', 'Learning rate η', 0.01, 1.2, 0.01, 0.12),
  R('noise', 'Noise', 0, 1.2, 0.05, 0.45),
  R('n', 'Points', 5, 40, 1, 12),
  SEED,
];
const linRead = (s, p, t) => {
  const w = at(s.h, t);
  return [
    ['Slope w', w[1], 'blue'],
    ['Intercept b', w[0], 'blue'],
    ['Loss J', ML.halfMSE(s.A, s.y, w), 'red'],
    ['Least-squares J', ML.halfMSE(s.A, s.y, s.best), 'green'],
    ['Stable below η', 2 / s.L],
  ];
};
LABS.linear = [
  {
    title: 'Shrinking squares',
    drags: true,
    fps: 12,
    params: linParams,
    terms: linTerms,
    run: linRun,
    frames: s => s.h.length,
    draw(pl, s, p, t, { key, fig }) {
      const [A, B] = pl.split(0.56),
        v = pl.axes(A, [-3, 3], [-3.4, 3.4], { xl: 'x', yl: 'y' }),
        w = at(s.h, t),
        u = pl.axes(pl.square(B), [-2, 2.6], [-2.2, 2.4], { xl: 'slope w', yl: 'intercept b' });
      pl.clip(A, () =>
        s.D.forEach(([x, y]) => {
          const e = v.Y(y) - v.Y(w[0] + w[1] * x),
            px = v.X(x);
          pl.rect(px, v.Y(w[0] + w[1] * x), (x > 0 ? -1 : 1) * Math.abs(e), e, {
            ink: 'red',
            fill: 'red',
            fa: 0.1,
            lw: 1.1,
            term: 'res',
            alpha: 0.8,
          });
        }),
      );
      pl.curve(v, x => s.best[0] + s.best[1] * x, { ink: 'green', w: 1.6, dash: [6, 5], term: 'best' });
      pl.curve(v, x => w[0] + w[1] * x, { ink: 'blue', w: 3.4, term: 'line' });
      s.D.forEach((q, i) => {
        const [x, y] = [v.X(q[0]), v.Y(q[1])];
        pl.dot(x, y, { r: 6 });
        pl.drag(x, y, (a, b, f) => {
          s.D[i] = [clamp(v.ix(a), -2.9, 2.9), clamp(v.iy(b), -3.2, 3.2)];
          const k = f.t;
          f.run();
          f.st.t = Math.min(k, f.N - 1);
        });
      });
      const F = pl.field('l' + key, u, (a, b) => ML.halfMSE(s.A, s.y, [b, a]), 40),
        lo = ML.halfMSE(s.A, s.y, s.best);
      pl.heat(u, F, lo, lo + 7);
      range(9).forEach(i => pl.contour(u, F, lo + 0.03 * 2.1 ** i, { ink: '#ffffff', w: 1, alpha: 0.5 }));
      pl.clip(u.b, () => {
        const q = [...s.h.slice(0, Math.floor(t) + 1).map(h => [h.w[1], h.w[0]]), [w[1], w[0]]];
        pl.path(u, q, { ink: 'blue', w: 2 });
        q.slice(0, -1).forEach(a => pl.dot(u.X(a[0]), u.Y(a[1]), { r: 2, ink: 'blue' }));
        pl.dot(u.X(s.best[1]), u.Y(s.best[0]), { cls: 3, r: 7, ink: 'green', w: 3.4, term: 'best' });
        pl.dot(u.X(w[1]), u.Y(w[0]), { r: 8, ink: 'blue', term: 'ball' });
      });
    },
    live: (s, p, t) => {
      const w = at(s.h, t);
      return `\\hat y=${fmt(w[1], 2)}\\,x${w[0] < 0 ? '-' : '+'}${fmt(Math.abs(w[0]), 2)}\\qquad J=${fmt(ML.halfMSE(s.A, s.y, w))}`.replace(
        /−/g,
        '-',
      );
    },
    read: linRead,
    say: (s, p, t) =>
      s.h.diverged
        ? `η = ${p.eta} is above the stability limit ${fmt(2 / s.L, 2)}. Each step overshoots more than the last.`
        : t < 1
          ? 'Press Play. The red squares are the loss, drawn literally. You can also drag any point.'
          : `Step ${Math.floor(t)}. The line on the left and the ball on the right are the same pair (w, b).`,
  },
  {
    title: 'The loss as a landscape',
    three: true,
    fps: 12,
    cam: { az: -0.55, el: 0.42 },
    params: linParams,
    terms: linTerms.slice(2),
    run: linRun,
    frames: s => s.h.length,
    draw(pl, s, p, t) {
      const S = pl.space(pl.full(), { cy: 0.66, scale: 0.92 }),
        J = (a, b) => ML.halfMSE(s.A, s.y, [b, a]),
        z = (x, y) => Math.min(4, J(x + 0.3, y + 0.1) * 0.55);
      S.frame(3, 0, 3, ['slope w', 'intercept b', 'loss J']);
      S.surface(z, 2.8, 20, { top: 3.6, hi: 3.2 });
      const w = at(s.h, t),
        q = [...s.h.slice(0, Math.floor(t) + 1).map(h => h.w), w]
          .map(w => [w[1] - 0.3, w[0] - 0.1, z(w[1] - 0.3, w[0] - 0.1) + 0.03])
          .filter(q => Math.abs(q[0]) < 3 && Math.abs(q[1]) < 3);
      S.path(q, { ink: 'blue', w: 2.5, bias: 0.3 });
      if (q.length) S.dot(q.at(-1), { ink: 'blue', r: 8, term: 'ball', bias: 0.4 });
      S.dot([s.best[1] - 0.3, s.best[0] - 0.1, z(s.best[1] - 0.3, s.best[0] - 0.1)], {
        cls: 3,
        ink: 'green',
        r: 7,
        w: 3,
        term: 'best',
        bias: 0.3,
      });
      S.flush();
    },
    read: linRead,
    say: s =>
      s.h.diverged
        ? 'The ball climbs out of the bowl: the learning rate is too large.'
        : 'Squared loss for a line is a bowl with one lowest point, so descent cannot get stuck elsewhere.',
  },
  {
    title: 'Two features make a plane',
    three: true,
    fps: 14,
    cam: { az: -0.6, el: 0.34 },
    params: [
      R('eta', 'Learning rate η', 0.02, 1.2, 0.02, 0.24),
      R('noise', 'Noise', 0, 1, 0.05, 0.35),
      R('n', 'Points', 8, 80, 2, 34),
      SEED,
    ],
    terms: [
      ['plane', 'fitted plane', 'blue'],
      ['res', 'residuals', 'red'],
      ['data', 'observations', 'pencil'],
    ],
    run(p) {
      const g = s => {
          const r = ML.rng(s);
          return range(p.n).map(() => {
            const a = mix(-2.6, 2.6, r()),
              b = mix(-2.6, 2.6, r());
            return [a, b, 1.6 + 0.42 * a - 0.3 * b + p.noise * ML.gauss(r)];
          });
        },
        D = g(p.seed * 31),
        T = g(p.seed * 31 + 7),
        A = D.map(q => [1, q[0], q[1]]),
        y = D.map(q => q[2]),
        L = ML.eigSym(range(3).map(i => range(3).map(j => ML.mean(A.map(a => a[i] * a[j]))))).values[0];
      return {
        D,
        T,
        A,
        y,
        L,
        best: ML.leastSquares(
          D.map(q => q.slice(0, 2)),
          y,
        ),
        h: ML.gradientDescent(
          [0.1, -0.4, 0.5],
          w => ML.halfMSEGrad(A, y, w),
          w => ML.halfMSE(A, y, w),
          p.eta,
          70,
        ),
      };
    },
    frames: s => s.h.length,
    draw(pl, s, p, t) {
      const w = at(s.h, t),
        f = (x, y) => w[0] + w[1] * x + w[2] * y,
        S = pl.space(pl.full(), { cy: 0.68 }),
        cl = z => clamp(z, -1.5, 5);
      S.frame(3, 0, 3, ['feature 1', 'feature 2', 'target y']);
      range(6).forEach(i =>
        range(6).forEach(j => {
          const a = k => -2.8 + (5.6 * k) / 6;
          S.face(
            [
              [a(i), a(j)],
              [a(i + 1), a(j)],
              [a(i + 1), a(j + 1)],
              [a(i), a(j + 1)],
            ].map(([x, y]) => [x, y, cl(f(x, y))]),
            {
              ink: 'blue',
              fill: 'blue',
              fa: 0.2,
              alpha: 0.5,
              w: 1,
              term: i === 5 && j === 2 ? 'plane' : null,
            },
          );
        }),
      );
      s.D.forEach(([x, y, z], i) => {
        S.seg([x, y, z], [x, y, cl(f(x, y))], { ink: 'red', w: 2, term: i === 2 ? 'res' : null });
        S.dot([x, y, z], { r: 5.5, cls: 1, ink: z >= f(x, y) ? 'c1' : 'c0', term: i === 1 ? 'data' : null });
      });
      S.flush();
    },
    live: (s, p, t) => {
      const w = at(s.h, t),
        q = v => (v < 0 ? '-' : '+') + fmt(Math.abs(v), 2);
      return `\\hat y=${fmt(w[0], 2).replace('−', '-')}${q(w[1])}\\,x_1${q(w[2])}\\,x_2`;
    },
    read: (s, p, t) => {
      const w = at(s.h, t),
        m = D => ML.mean(D.map(q => (w[0] + w[1] * q[0] + w[2] * q[1] - q[2]) ** 2));
      return [
        ['Slope 1', w[1], 'blue'],
        ['Slope 2', w[2], 'blue'],
        ['Training MSE', m(s.D), 'red'],
        ['New-data MSE', m(s.T), 'green'],
        ['Stable below η', 2 / s.L],
      ];
    },
    say: (s, p, t) =>
      s.h.diverged
        ? `η = ${p.eta} is above the stability limit ${fmt(2 / s.L, 2)}, so the plane swings further away at every step.`
        : t < 1
          ? 'Press Play. The plane tilts until the red gaps, squared and added, are as small as possible. True slopes: 0.42 and −0.3.'
          : `Step ${Math.floor(t)}. One slope per feature: each says how y changes when the other feature is held still.`,
  },
];

/* ---------- 12. Logistic regression ---------- */
LABS.logistic = [
  {
    title: 'A curve that learns to bend',
    drags: true,
    fps: 16,
    params: [
      R('eta', 'Learning rate η', 0.1, 8, 0.1, 2),
      R('th', 'Threshold', 0.05, 0.95, 0.05, 0.5, { live: true }),
      R('noise', 'Overlap', 0.2, 3, 0.1, 1.4),
      SEED,
    ],
    terms: [
      ['sig', 'predicted probability', 'blue'],
      ['res', 'error p − y', 'red'],
      ['t', 'threshold', 'pencil', 1],
      ['held', 'held-out students', 'green'],
    ],
    run(p) {
      const mk = s => {
          const r = ML.rng(s),
            x = range(44).map(() => 10 * r());
          return { x, y: x.map(v => +(v - 5 + p.noise * ML.gauss(r) > 0)) };
        },
        D = mk(p.seed * 29),
        T = mk(p.seed * 29 + 1),
        z = v => (v - 5) / 2.5,
        A = D.x.map(v => [1, z(v)]);
      return {
        D,
        T,
        z,
        A,
        h: ML.gradientDescent(
          [0, -1],
          w => ML.crossEntropyGrad(A, D.y, w),
          w => ML.crossEntropy(A, D.y, w),
          p.eta,
          120,
        ),
      };
    },
    frames: s => s.h.length,
    draw(pl, s, p, t) {
      const w = at(s.h, t),
        f = v => ML.sigmoid(w[0] + w[1] * s.z(v)),
        [A, B] = pl.split(0.6),
        v = pl.axes(A, [0, 10], [-0.08, 1.08], { xl: 'study hours', yl: 'probability of passing', ny: 4 }),
        P = s.T.x.map(f),
        c = ML.confusion(s.T.y, P, p.th),
        cut = w[1] ? (2.5 * (Math.log(p.th / (1 - p.th)) - w[0])) / w[1] + 5 : NaN;
      s.D.x.forEach((x, i) => {
        pl.line(
          [
            [v.X(x), v.Y(s.D.y[i])],
            [v.X(x), v.Y(f(x))],
          ],
          { ink: 'red', w: 1.6, alpha: 0.7, term: i === 5 ? 'res' : null },
        );
      });
      pl.curve(v, f, { ink: 'blue', w: 3.6, term: 'sig' });
      s.D.x.forEach((x, i) => pl.dot(v.X(x), v.Y(s.D.y[i]), { cls: s.D.y[i], r: 5 }));
      pl.line(
        [
          [A[0], v.Y(p.th)],
          [A[2], v.Y(p.th)],
        ],
        { dash: [6, 5], w: 1.6, term: 't' },
      );
      pl.drag(A[2] - 14, v.Y(p.th), (x, y, g) => g.set('th', clamp(+v.iy(y).toFixed(2), 0.05, 0.95)));
      pl.dot(A[2] - 14, v.Y(p.th), { r: 6 });
      if (cut > 0 && cut < 10)
        pl.line(
          [
            [v.X(cut), v.Y(p.th)],
            [v.X(cut), A[3]],
          ],
          { dash: [6, 5], w: 1.6 },
        );
      const h = B[3] - B[1],
        rc = ML.rankCurve(s.T.y, P),
        sc = ML.scores(c);
      const [cb, rb] = pl.parts(
        B,
        [B[0], B[1] + 18, B[2], B[1] + h * 0.38],
        [B[0], B[1] + h * 0.48, B[2], B[3]],
      );
      pl.confusion(cb, c, { title: 'Held-out students' });
      const u = pl.axes(pl.square(rb), [0, 1], [0, 1], {
        xl: 'false positive rate',
        yl: 'recall',
        nx: 2,
        ny: 2,
      });
      pl.path(
        u,
        rc.map(q => [q.fpr, q.tpr]),
        { ink: 'green', w: 2.4, term: 'held' },
      );
      pl.path(
        u,
        [
          [0, 0],
          [1, 1],
        ],
        { w: 1, dash: [4, 4], alpha: 0.5 },
      );
      if (sc.fpr !== null) pl.dot(u.X(sc.fpr), u.Y(sc.recall), { cls: 0, r: 7, ink: 'green', w: 3 });
    },
    live: (s, p, t) => {
      const w = at(s.h, t);
      return `p=\\sigma\\!\\left(${fmt(w[1], 2)}\\,z${w[0] < 0 ? '-' : '+'}${fmt(Math.abs(w[0]), 2)}\\right)`.replace(
        /−/g,
        '-',
      );
    },
    read: (s, p, t) => {
      const w = at(s.h, t),
        P = s.T.x.map(v => ML.sigmoid(w[0] + w[1] * s.z(v))),
        q = ML.scores(ML.confusion(s.T.y, P, p.th));
      return [
        ['Cross-entropy', ML.crossEntropy(s.A, s.D.y, w), 'red'],
        ['Held-out accuracy', pct(q.accuracy), 'green'],
        ['Precision', pct(q.precision), 'green'],
        ['Recall', pct(q.recall), 'green'],
        ['ROC AUC', ML.rocAuc(s.T.y, P), 'green'],
      ];
    },
    say: (s, p, t) =>
      `Step ${Math.floor(t)}. Red lines are p − y: they alone drive the gradient. Drag the dashed threshold to trade missed students against false alarms.`,
  },
  {
    title: 'Its loss landscape',
    three: true,
    fps: 16,
    cam: { az: -0.55, el: 0.42 },
    params: [
      R('eta', 'Learning rate η', 0.1, 8, 0.1, 1.5),
      O('data', 'Data', ['overlapping', 'perfectly separable']),
    ],
    terms: [['ball', 'current (w, b)', 'blue']],
    run(p) {
      const A = [-2, -1, 1, 2].map(x => [1, x]),
        y = p.data === 'overlapping' ? [0, 1, 0, 1] : [0, 0, 1, 1];
      return {
        A,
        y,
        h: ML.gradientDescent(
          [-2.2, -1.5],
          w => ML.crossEntropyGrad(A, y, w),
          w => ML.crossEntropy(A, y, w),
          p.eta,
          150,
        ),
      };
    },
    frames: s => s.h.length,
    draw(pl, s, p, t) {
      const S = pl.space(pl.full(), { cy: 0.66, scale: 0.92 }),
        z = (x, y) => 0.75 * ML.crossEntropy(s.A, s.y, [y, x * 1.4]);
      S.frame(3, 0, 3, ['slope w', 'intercept b', 'cross-entropy']);
      S.surface(z, 2.8, 20, { top: 3.6, hi: 3.2 });
      const w = at(s.h, t),
        q = [...s.h.slice(0, Math.floor(t) + 1).map(h => h.w), w]
          .map(w => [w[1] / 1.4, w[0], z(w[1] / 1.4, w[0]) + 0.03])
          .filter(q => Math.abs(q[0]) < 3 && Math.abs(q[1]) < 3);
      S.path(q, { ink: 'blue', w: 2.5, bias: 0.3 });
      if (q.length) S.dot(q.at(-1), { ink: 'blue', r: 8, term: 'ball', bias: 0.4 });
      S.flush();
    },
    read: (s, p, t) => {
      const w = at(s.h, t);
      return [
        ['w', w[1], 'blue'],
        ['b', w[0], 'blue'],
        ['Cross-entropy', ML.crossEntropy(s.A, s.y, w), 'red'],
      ];
    },
    say: (s, p) =>
      p.data === 'overlapping'
        ? 'Convex, like the squared loss: one valley, one lowest point.'
        : 'A valley with no floor. When a line separates the classes perfectly, w grows for ever. A penalty on w stops it.',
  },
  {
    title: 'Set the coefficients yourself',
    three: true,
    cam: { az: -0.75, el: 0.5 },
    params: [
      O('who', 'Coefficients', ['set by you', 'fitted to the data']),
      R('w1', 'w₁, for feature 1', -4, 4, 0.1, 0.6),
      R('w2', 'w₂, for feature 2', -4, 4, 0.1, 1.6),
      R('b', 'b, the intercept', -4, 4, 0.1, 0),
      R('th', 'Threshold', 0.05, 0.95, 0.05, 0.5, { live: true }),
      R('noise', 'Noise', 0.1, 0.9, 0.05, 0.45),
      SEED,
    ],
    terms: [
      ['sig', 'P(circle | x)', 'blue'],
      ['half', 'the threshold', 'pencil', 1],
      ['miss', 'wrongly classified', 'red'],
    ],
    run(p) {
      const D = Gen.blobs(80, p.noise, p.seed),
        T = Gen.blobs(400, p.noise, p.seed + 350),
        m = ML.logisticFit(D.X, D.y, { C: 1 });
      return { ...D, T, fit: m.beta, w: p.who[0] === 's' ? [p.b, p.w1, p.w2] : m.beta };
    },
    draw(pl, s, p) {
      const S = pl.space(pl.full(), { cy: 0.72 }),
        H = 2.6,
        P = x => ML.sigmoid(s.w[0] + s.w[1] * x[0] + s.w[2] * x[1]),
        f = (x, y) => H * P([x, y]);
      S.frame(3, 0, 3, ['feature 1', 'feature 2', 'P(circle | x)']);
      S.surface(f, 2.9, 24, { hi: H });
      belief(S, f, H * p.th);
      s.X.forEach((x, i) => {
        if (Math.abs(x[0]) > 2.9 || Math.abs(x[1]) > 2.9) return;
        const bad = P(x) >= p.th !== !!s.y[i];
        S.dot([...x, s.y[i] ? H + 0.04 : 0], {
          cls: s.y[i],
          r: bad ? 6.5 : 4.2,
          ink: bad ? 'red' : undefined,
          term: bad ? 'miss' : null,
          bias: s.y[i] ? 2 : -3,
        });
      });
      S.flush();
    },
    live: (s, p) => {
      const q = v => (v < 0 ? '-' : '+') + fmt(Math.abs(v), 2);
      return `p=\\sigma\\left(${fmt(s.w[0], 2).replace('−', '-')}${q(s.w[1])}\\,x_1${q(s.w[2])}\\,x_2\\right)`;
    },
    read: (s, p) => {
      const A = ML.augment(s.X),
        c = ML.scores(
          ML.confusion(
            s.T.y,
            s.T.X.map(x => ML.sigmoid(s.w[0] + s.w[1] * x[0] + s.w[2] * x[1])),
            p.th,
          ),
        );
      return [
        ['Cross-entropy', ML.crossEntropy(A, s.y, s.w), 'red'],
        ['Fitted model reaches', ML.crossEntropy(A, s.y, s.fit), 'green'],
        ['Held-out accuracy', pct(c.accuracy), 'green'],
        ['Recall', pct(c.recall), 'green'],
        ['Precision', pct(c.precision), 'green'],
      ];
    },
    say: (s, p) => {
      const n = Math.hypot(s.w[1], s.w[2]);
      return p.who[0] === 'f'
        ? `The fit chose w₁ = ${fmt(s.fit[1], 2)}, w₂ = ${fmt(s.fit[2], 2)} and b = ${fmt(s.fit[0], 2)}. Squares stand on the floor, circles on the ceiling.`
        : n < 0.3
          ? 'With both weights near zero the surface is flat: the model ignores the features.'
          : `The weights turn the cliff and ${n > 3 ? 'make it steep, so the model is very sure of itself' : 'set how steep it is'}. The intercept slides it. Try to beat the fitted cross-entropy.`;
    },
  },
];

/* ---------- 13. Support vector machines ---------- */
LABS.svm = [
  {
    title: 'Find the widest street',
    fps: 34,
    params: [R('gap', 'Gap between classes', 0.4, 1.6, 0.05, 0.9), SEED],
    terms: [
      ['street', 'the margin', 'blue'],
      ['sv', 'points that stop it', 'red'],
      ['w', 'direction w', 'blue'],
      ['best', 'SVM solution', 'green', 1],
    ],
    run(p) {
      const r = ML.rng(p.seed * 37),
        a = 0.35 + r() * 0.7,
        u = [Math.cos(a), Math.sin(a)],
        y = range(40).map(i => i % 2),
        X = y.map(c => {
          let q;
          do {
            const d = p.gap / 2 + 1.5 * r(),
              e = 2.1 * (2 * r() - 1);
            q = [0, 1].map(j => (c ? 1 : -1) * d * u[j] + e * (j ? u[0] : -u[1]));
          } while (Math.abs(q[0]) > 2.8 || Math.abs(q[1]) > 2.8);
          return q;
        }),
        street = th => {
          const d = [Math.cos(th), Math.sin(th)];
          let lo = Infinity,
            hi = -Infinity;
          X.forEach((x, i) => {
            const v = ML.dot(x, d);
            if (y[i]) lo = Math.min(lo, v);
            else hi = Math.max(hi, v);
          });
          return { d, lo, hi, w: lo - hi };
        },
        m = ML.svmFit(X, y, { C: 1e4, tol: 1e-5, maxIter: 1e5 }),
        best = Math.atan2(m.w[1], m.w[0]);
      const turn = t => best + (t < 50 ? mix(-0.85, 0.55, ease(t / 50)) : mix(0.55, 0, ease((t - 50) / 35)));
      return {
        X,
        y,
        street,
        best,
        m,
        turn,
        curve: range(181).map(i => {
          const th = -Math.PI / 2 + (i * Math.PI) / 90;
          return [(th * 180) / Math.PI, Math.max(0, street(th).w)];
        }),
      };
    },
    frames: () => 101,
    open: 1,
    draw(pl, s, p, t) {
      const th = s.turn(t),
        q = s.street(th),
        [A, B] = pl.split(0.62),
        b = pl.square(A),
        v = pl.axes(b, ...SQ, { xl: 'feature 1', yl: 'feature 2' }),
        n = [-q.d[1], q.d[0]],
        L = (c, o) =>
          pl.clip(b, () =>
            pl.path(
              v,
              [-6, 6].map(k => [q.d[0] * c + n[0] * k, q.d[1] * c + n[1] * k]),
              o,
            ),
          );
      if (q.w > 0) {
        pl.clip(b, () =>
          pl.path(
            v,
            [
              [q.lo, -6],
              [q.lo, 6],
              [q.hi, 6],
              [q.hi, -6],
            ].map(([c, k]) => [q.d[0] * c + n[0] * k, q.d[1] * c + n[1] * k]),
            { fill: 'blue', fa: 0.12, w: 0, close: true, term: 'street' },
          ),
        );
        L(q.lo, { ink: 'blue', w: 1.6 });
        L(q.hi, { ink: 'blue', w: 1.6 });
        L((q.lo + q.hi) / 2, { ink: 'blue', w: 3.4 });
        pl.arrow(v.X(q.d[0] * q.hi), v.Y(q.d[1] * q.hi), v.X(q.d[0] * q.lo), v.Y(q.d[1] * q.lo), {
          ink: 'blue',
          w: 2,
          term: 'w',
        });
      }
      s.X.forEach((x, i) => {
        const pr = ML.dot(x, q.d),
          hit = q.w > 0 && Math.abs(pr - (s.y[i] ? q.lo : q.hi)) < 0.012;
        pl.dot(v.X(x[0]), v.Y(x[1]), {
          cls: s.y[i],
          r: hit ? 8 : 5,
          ink: hit ? 'red' : undefined,
          term: hit ? 'sv' : null,
        });
      });
      const top = Math.max(...s.curve.map(c => c[1])) * 1.25,
        wb = [B[0], B[1] + (B[3] - B[1]) * 0.3, B[2], B[3]],
        w = pl.axes(wb, [-90, 270], [0, top], {
          xl: 'direction of w (degrees)',
          yl: 'street width',
          nx: 3,
          ny: 4,
        }),
        deg = (th * 180) / Math.PI;
      pl.path(w, s.curve, { w: 2 });
      const bd = (s.best * 180) / Math.PI;
      pl.path(
        w,
        [
          [bd, 0],
          [bd, top],
        ],
        { ink: 'green', dash: [6, 5], w: 1.8, term: 'best' },
      );
      pl.dot(w.X(deg), w.Y(Math.max(0, q.w)), { r: 7, ink: 'blue' });
    },
    read: (s, p, t) => {
      const q = s.street(s.turn(t));
      return [
        ['Street width', Math.max(0, q.w), 'blue'],
        ['Widest possible', 2 / ML.norm(s.m.w), 'green'],
        ['Support vectors', s.m.support.length, 'red'],
      ];
    },
    say: (s, p, t) =>
      t < 85
        ? 'Turn the street and let it widen until it touches a point on each side. Some directions allow no street at all.'
        : 'At the best direction the street is widest. Only the red points hold it; moving any other point changes nothing.',
  },
  {
    title: 'Soft margins and kernels',
    fps: 14,
    params: [
      O('kernel', 'Kernel', ['linear', 'rbf'], 'rbf'),
      R('C', 'Penalty C', -1.5, 2, 0.1, 0, { fmt: log10 }),
      R('g', 'RBF width γ', -1.5, 1, 0.1, 0, { fmt: log10 }),
      O('shape', 'Data', ['moons', 'rings', 'blobs']),
      R('noise', 'Noise', 0.05, 0.6, 0.05, 0.3),
      SEED,
    ],
    terms: [
      ['street', 'margin lines, g = ±1', 'blue', 1],
      ['w', 'boundary, g = 0', 'blue'],
      ['sv', 'support vectors', 'red'],
      ['slack', 'margin violations', 'red'],
    ],
    run(p) {
      const G = Gen[p.shape],
        D = G(90, p.noise, p.seed),
        T = G(300, p.noise, p.seed + 400),
        m = ML.svmFit(D.X, D.y, {
          C: 10 ** p.C,
          gamma: 10 ** p.g,
          kernel: p.kernel,
          record: 4,
          maxIter: 6000,
        }),
        h = m.history,
        pick = range(Math.min(60, h.length)).map(
          i => h[Math.round((i * (h.length - 1)) / Math.max(1, Math.min(60, h.length) - 1))],
        );
      return { ...D, T, m, h: pick, f: pick.map(q => m.at(q)) };
    },
    frames: s => s.h.length,
    open: 1,
    draw(pl, s, p, t, { key }) {
      const i = Math.round(t),
        b = pl.square(pl.full()),
        v = pl.axes(b, ...SQ, { xl: 'feature 1', yl: 'feature 2' }),
        F = pl.field('v' + key + '_' + i, v, (x, y) => s.f[i]([x, y]), 44),
        a = s.h[i].a,
        C = 10 ** p.C;
      pl.hatch(v, F, 0);
      for (const l of [-1, 1]) pl.contour(v, F, l, { w: 1.6, dash: [6, 5], term: 'street' });
      pl.contour(v, F, 0, { w: 3.2, term: 'w' });
      pl.clip(b, () =>
        s.X.forEach((x, k) => {
          const sv = a[k] > 1e-9,
            full = a[k] > C - 1e-9;
          if (full) pl.ring(v.X(x[0]), v.Y(x[1]), 10, { ink: 'red', w: 1.4, term: 'slack' });
          pl.dot(v.X(x[0]), v.Y(x[1]), {
            cls: s.y[k],
            r: sv ? 6 : 4.5,
            ink: sv ? 'red' : undefined,
            term: sv ? 'sv' : null,
          });
        }),
      );
    },
    read: (s, p) => [
      ['Support vectors', `${s.m.support.length} of ${s.X.length}`, 'red'],
      ['SMO steps', s.m.iterations],
      ['Training accuracy', pct(accuracy(s.X, s.y, x => s.m.proba(x)))],
      ['Held-out accuracy', pct(accuracy(s.T.X, s.T.y, x => s.m.proba(x))), 'green'],
    ],
    say: (s, p) =>
      p.kernel === 'linear'
        ? 'Solved in the dual by sequential minimal optimisation. Ringed points are inside the margin or on the wrong side, and their α has reached C.'
        : 'The RBF kernel compares points by nearness, so the same solver draws a curved boundary. Large γ with large C traces single points.',
  },
  {
    title: 'Why lifting works',
    three: true,
    fps: 26,
    cam: { az: -0.5, el: 0.34 },
    params: [
      R('C', 'Penalty C', -1.5, 3, 0.25, 1, { fmt: log10 }),
      R('noise', 'Noise', 0.02, 0.5, 0.02, 0.14),
      SEED,
    ],
    terms: [
      ['phi', 'lifted points', 'pencil'],
      ['w', 'flat boundary', 'blue'],
      ['street', 'the margin', 'blue', 1],
      ['sv', 'support vectors', 'red'],
    ],
    run(p) {
      const D = Gen.rings(90, p.noise, p.seed),
        T = Gen.rings(400, p.noise, p.seed + 500),
        phi = x => [...x, (x[0] ** 2 + x[1] ** 2) * 0.62],
        o = { C: 10 ** p.C, maxIter: 8000 };
      return {
        ...D,
        T,
        phi,
        m: ML.svmFit(D.X.map(phi), D.y, o),
        flat: ML.svmFit(D.X, D.y, { C: 1, maxIter: 4000 }),
      };
    },
    frames: () => 81,
    open: 1,
    draw(pl, s, p, t) {
      const up = ease(t / 45),
        cut = ease((t - 48) / 26),
        S = pl.space(pl.full(), { cy: 0.72 }),
        w = s.m.w,
        sv = new Set(s.m.support),
        pl3 = (g, o) =>
          S.face(
            [
              [-2.6, -2.6],
              [2.6, -2.6],
              [2.6, 2.6],
              [-2.6, 2.6],
            ].map(([x, y]) => [
              x * cut,
              y * cut,
              clamp((g - s.m.b - w[0] * x * cut - w[1] * y * cut) / w[2], -1, 4),
            ]),
            o,
          );
      S.frame(3, 0, 3, ['x₁', 'x₂', 'x₁² + x₂²']);
      if (cut > 0.02 && Math.abs(w[2]) > 1e-3) {
        pl3(0, { ink: 'blue', fill: 'blue', fa: 0.24, w: 2.4, term: 'w' });
        for (const g of [-1, 1])
          pl3(g, { ink: 'blue', fill: 'blue', fa: 0.05, w: 1.2, dash: [6, 5], term: 'street' });
      }
      s.X.forEach((x, i) =>
        S.dot([x[0], x[1], s.phi(x)[2] * up], {
          cls: s.y[i],
          r: sv.has(i) && cut > 0.5 ? 7 : 4.5,
          ink: sv.has(i) && cut > 0.5 ? 'red' : undefined,
          term: i === 2 ? 'phi' : sv.has(i) ? 'sv' : null,
        }),
      );
      S.flush();
    },
    read: s => [
      ['Margin width, lifted', 2 / ML.norm(s.m.w), 'blue'],
      ['Support vectors', `${s.m.support.length} of ${s.X.length}`, 'red'],
      ['Held-out accuracy, flat', pct(accuracy(s.T.X, s.T.y, x => s.flat.proba(x))), 'red'],
      ['Held-out accuracy, lifted', pct(accuracy(s.T.X, s.T.y, x => s.m.proba(s.phi(x)))), 'green'],
    ],
    say: (s, p, t) =>
      t < 45
        ? 'In the plane no street can separate the rings. Add a third coordinate and the outer ring rises.'
        : 'Now a linear SVM finds a flat street. A kernel gives the same kind of answer without ever computing the new coordinate.',
  },
];

/* ---------- 14. Decision trees ---------- */
const leaves = t => (t.L ? leaves(t.L) + leaves(t.R) : 1);
LABS.tree = [
  {
    title: 'Greedy cuts, one at a time',
    fps: 26,
    params: [
      R('depth', 'Maximum depth', 1, 6, 1, 3),
      O('crit', 'Impurity', ['gini', 'entropy']),
      R('min', 'Smallest leaf', 1, 15, 1, 3),
      O('shape', 'Data', ['moons', 'blobs', 'rings']),
      R('noise', 'Noise', 0.05, 0.7, 0.05, 0.35),
      SEED,
    ],
    terms: [
      ['s', 'cut being tried', 'red'],
      ['gain', 'impurity removed', 'red'],
      ['leaf', 'finished regions', 'blue'],
    ],
    run(p) {
      const G = Gen[p.shape],
        D = G(110, p.noise, p.seed),
        T = G(400, p.noise, p.seed + 600),
        ev = [],
        b = [
          [-3, 3],
          [-3, 3],
        ];
      let pend = [];
      const m = ML.treeFit(D.X, D.y, {
        depth: p.depth,
        minLeaf: p.min,
        criterion: p.crit,
        onScan: e => {
          const n = e.scan.length,
            k = Math.min(n, e.node.level < 2 ? 34 : 12);
          range(k).forEach(i => ev.push({ ...e, i: Math.round((i * (n - 1)) / Math.max(1, k - 1)) }));
        },
        onSplit: node => {
          range(5).forEach(() => ev.push({ split: node }));
        },
      });
      ev.push({ end: 1 });
      let x = 0;
      const lay = (t, d) => {
        if (t.L) {
          lay(t.L, d + 1);
          lay(t.R, d + 1);
          t.x = (t.L.x + t.R.x) / 2;
        } else t.x = x++;
        t.y = d;
      };
      lay(m.root, 0);
      return { ...D, T, m, ev, leaves: x };
    },
    frames: s => s.ev.length,
    draw(pl, s, p, t) {
      const i = Math.min(s.ev.length - 1, Math.floor(t)),
        e = s.ev[i],
        done = new Set(
          s.ev
            .slice(0, i + 1)
            .filter(q => q.split)
            .map(q => q.split.id),
        ),
        [A, B] = pl.split(0.58),
        b = pl.square(A),
        v = pl.axes(b, ...SQ, { xl: 'feature 1', yl: 'feature 2' }),
        cl = x => clamp(x, -3, 3);
      const walk = n => {
        if (n.L && done.has(n.id)) {
          walk(n.L);
          walk(n.R);
          return;
        }
        const [[x0, x1], [y0, y1]] = n.box.map(q => q.map(cl)),
          q = [v.X(x0), v.Y(y1), v.X(x1), v.Y(y0)];
        pl.rect(q[0], q[1], q[2] - q[0], q[3] - q[1], {
          lw: 0,
          fill: n.p >= 0.5 ? 'c1' : 'c0',
          fa: 0.08 + 0.5 * Math.abs(n.p - 0.5),
        });
        pl.rect(q[0], q[1], q[2] - q[0], q[3] - q[1], { ink: 'blue', lw: 1.8, term: 'leaf' });
      };
      walk(s.m.root);
      scatter(pl, v, s.X, s.y, { r: 4.5 });
      const h = B[3] - B[1],
        gb = [B[0], B[1] + 4, B[2], B[1] + h * 0.36];
      if (e.scan && e.scan.length) {
        const q = e.scan[e.i],
          [lo, hi] = e.node.box[e.j].map(cl),
          o = e.node.box[1 - e.j].map(cl),
          pts = e.j
            ? [
                [o[0], q.s],
                [o[1], q.s],
              ]
            : [
                [q.s, o[0]],
                [q.s, o[1]],
              ];
        pl.path(v, pts, { ink: 'red', w: 3, term: 's' });
        const top = Math.max(0.02, ...e.scan.map(q => q.gain)) * 1.15,
          w = pl.axes(gb, [lo, hi], [0, top], {
            xl: `cut on feature ${e.j + 1}`,
            yl: 'impurity removed',
            nx: 4,
            ny: 3,
          });
        pl.path(
          w,
          e.scan.slice(0, e.i + 1).map(q => [q.s, q.gain]),
          { ink: 'red', w: 2.2 },
        );
        pl.dot(w.X(q.s), w.Y(q.gain), { ink: 'red', r: 5, term: 'gain' });
      } else
        pl.text(
          e.end
            ? 'The tree is finished.'
            : `Best cut: feature ${e.split.j + 1} at ${fmt(e.split.s, 2)}, gain ${fmt(e.split.gain)}`,
          gb[0],
          (gb[1] + gb[3]) / 2,
          { size: 15, weight: 600 },
        );
      const tb = [B[0], B[1] + h * 0.52, B[2], B[3] + 14],
        X = n => mix(tb[0] + 12, tb[2] - 12, (n.x + 0.5) / s.leaves),
        Y = n => mix(tb[1], tb[3], n.y / Math.max(1, p.depth)),
        tr = n => {
          const open = n.L && done.has(n.id);
          if (open)
            for (const c of [n.L, n.R]) {
              pl.line(
                [
                  [X(n), Y(n)],
                  [X(c), Y(c)],
                ],
                { w: 1.3 },
              );
              tr(c);
            }
          const cur = (e.node || e.split)?.id === n.id;
          pl.dot(X(n), Y(n), {
            cls: open ? 1 : +(n.p >= 0.5),
            r: open ? 4 : 7,
            ink: cur ? 'red' : open ? 'pencil' : 'blue',
          });
          if (open && !pl.small && n.y < 3)
            pl.text(`x${n.j + 1} ≤ ${fmt(n.s, 2)}`, X(n) + 8, Y(n) - 8, { size: 12, halo: true });
        };
      tr(s.m.root);
    },
    read: (s, p, t) => {
      const i = Math.min(s.ev.length - 1, Math.floor(t)),
        done = new Set(
          s.ev
            .slice(0, i + 1)
            .filter(q => q.split)
            .map(q => q.split.id),
        ),
        f = x => {
          let n = s.m.root;
          while (n.L && done.has(n.id)) n = x[n.j] <= n.s ? n.L : n.R;
          return n.p;
        };
      return [
        ['Cuts made', done.size],
        ['Training accuracy', pct(accuracy(s.X, s.y, f))],
        ['Held-out accuracy', pct(accuracy(s.T.X, s.T.y, f)), 'green'],
        ['Final leaves', s.leaves],
      ];
    },
    say: (s, p, t) => {
      const e = s.ev[Math.min(s.ev.length - 1, Math.floor(t))];
      return e.end
        ? 'Finished. Raise the depth and compare the two accuracies.'
        : e.split
          ? 'The highest point of the curve wins, and the region is cut in two for good.'
          : `Trying every cut on feature ${e.j + 1} inside this region. The curve records how much impurity each would remove.`;
    },
  },
];

/* ---------- 15. Random forests ---------- */
LABS.forest = [
  {
    title: 'Many trees, one vote',
    fps: 5,
    params: [
      R('B', 'Trees in the forest', 5, 100, 5, 60),
      R('depth', 'Depth of each tree', 1, 10, 1, 7),
      R('noise', 'Noise', 0.1, 0.8, 0.05, 0.45),
      O('mf', 'Features tried per cut', ['1 (random)', '2 (all)']),
      SEED,
    ],
    terms: [
      ['vote', 'where the vote changes', 'blue'],
      ['bag', 'bootstrap draws', 'pencil'],
      ['oob', 'out-of-bag error', 'green'],
      ['one', 'a single tree', 'red', 1],
    ],
    run(p) {
      const D = Gen.moons(130, p.noise, p.seed),
        T = Gen.moons(400, p.noise, p.seed + 700),
        m = ML.forestFit(D.X, D.y, { trees: p.B, depth: p.depth, features: +p.mf[0], seed: p.seed }),
        n = 40,
        g = range(n + 1),
        cum = [];
      let Z = g.map(() => Array(n + 1).fill(0));
      const te = Array(T.X.length).fill(0),
        err = [];
      m.trees.forEach((t, b) => {
        Z = Z.map((r, i) => r.map((v, j) => v + t.proba([-3 + (6 * i) / n, -3 + (6 * j) / n])));
        cum.push({ n, Z: Z.map(r => r.map(v => v / (b + 1))) });
        T.X.forEach((x, i) => {
          te[i] += t.proba(x);
        });
        err.push(ML.mean(te.map((v, i) => +(v / (b + 1) >= 0.5 !== !!T.y[i]))));
      });
      return { ...D, m, cum, err, solo: ML.mean(m.trees.map(t => 1 - accuracy(T.X, T.y, x => t.proba(x)))) };
    },
    frames: s => s.m.trees.length,
    open: 0.2,
    draw(pl, s, p, t) {
      const i = Math.floor(t),
        f = t - i,
        [A, B] = pl.split(0.6),
        b = pl.square(A),
        v = pl.axes(b, ...SQ, { xl: 'feature 1', yl: 'feature 2' });
      pl.hatch(v, s.cum[i], 0.5);
      pl.contour(v, s.cum[i], 0.5, { w: 2.8, term: 'vote' });
      const bag = s.m.bags[i];
      s.X.forEach((x, k) =>
        pl.dot(v.X(x[0]), v.Y(x[1]), {
          cls: s.y[k],
          r: bag[k] ? 3.2 + bag[k] * 1.3 : 3,
          alpha: bag[k] ? 1 : 0.3,
        }),
      );
      const h = B[3] - B[1],
        bb = [B[0], B[1] + 20, B[2], B[1] + h * 0.34],
        w = (bb[2] - bb[0]) / bag.length;
      pl.text(`Tree ${i + 1}: times each row was drawn`, bb[0], bb[1] - 12, { size: 13 });
      pl.line(
        [
          [bb[0], bb[3]],
          [bb[2], bb[3]],
        ],
        { w: 1 },
      );
      bag.forEach((c, k) => {
        const fall = ease(clamp(f * 2.6 - k / bag.length, 0, 1)),
          hh = ((c * (bb[3] - bb[1])) / 6) * (f ? fall : 1);
        if (c)
          pl.rect(bb[0] + k * w, bb[3] - hh, Math.max(1, w - 1), hh, {
            fill: 'pencil',
            fa: 0.75,
            lw: 0,
            term: 'bag',
          });
        else pl.rect(bb[0] + k * w, bb[3] + 2, Math.max(1, w - 1), 4, { fill: 'green', fa: 1, lw: 0 });
      });
      const u = pl.axes([B[0], B[1] + h * 0.52, B[2], B[3]], [1, p.B], [0, Math.max(0.3, s.solo * 1.3)], {
        xl: 'trees',
        yl: 'error',
        nx: 4,
        ny: 4,
        fy: q => Math.round(q * 100) + '%',
      });
      pl.path(
        u,
        [
          [1, s.solo],
          [p.B, s.solo],
        ],
        { ink: 'red', w: 1.6, dash: [6, 5], term: 'one' },
      );
      if (i) {
        pl.path(
          u,
          s.m.oob.slice(0, i + 1).map((e, k) => [k + 1, e]),
          { ink: 'green', w: 1.6, term: 'oob', alpha: 0.9, dash: [3, 3] },
        );
        pl.path(
          u,
          s.err.slice(0, i + 1).map((e, k) => [k + 1, e]),
          { ink: 'green', w: 3 },
        );
      }
    },
    read: (s, p, t) => {
      const i = Math.floor(t),
        bag = s.m.bags[i];
      return [
        ['Trees', i + 1],
        ['Left out of this bag', pct(bag.filter(c => !c).length / bag.length)],
        ['Out-of-bag error', pct(s.m.oob[i]), 'green'],
        ['Held-out error', pct(s.err[i]), 'green'],
        ['Average single tree', pct(s.solo), 'red'],
      ];
    },
    say: (s, p, t) =>
      t < 1
        ? 'One tree, trained on rows drawn with replacement. Big marks were drawn several times; faint ones were left out.'
        : `${Math.floor(t) + 1} trees now vote. The boundary settles, and the solid green error falls below the red line of a typical single tree.`,
  },
  {
    title: 'Why different trees help',
    params: [
      R('B', 'Trees B', 1, 60, 1, 10),
      R('rho', 'Correlation ρ', 0, 1, 0.05, 0.2),
      R('v', 'Variance of one tree', 1, 9, 0.5, 4),
    ],
    terms: [
      ['shared', 'shared part ρσ²', 'red'],
      ['own', 'part that averages away', 'blue'],
    ],
    draw(pl, s, p) {
      const v = pl.axes(pl.full(), [1, 60], [0, p.v * 1.08], {
          xl: 'number of trees B',
          yl: 'variance of the average',
        }),
        f = B => p.v * (p.rho + (1 - p.rho) / B),
        q = range(60).map(i => [i + 1, f(i + 1)]);
      pl.path(v, [[1, 0], ...q, [60, 0]], { w: 0, fill: 'blue', fa: 0.12, close: true, term: 'own' });
      pl.path(
        v,
        [
          [1, 0],
          [1, p.v * p.rho],
          [60, p.v * p.rho],
          [60, 0],
        ],
        { w: 0, fill: 'red', fa: 0.16, close: true },
      );
      pl.path(
        v,
        [
          [1, p.v * p.rho],
          [60, p.v * p.rho],
        ],
        { ink: 'red', w: 2, term: 'shared' },
      );
      pl.path(v, q, { ink: 'blue', w: 3 });
      pl.dot(v.X(p.B), v.Y(f(p.B)), { r: 8, ink: 'blue' });
    },
    live: (s, p) =>
      `${p.v}\\left(${fmt(p.rho)}+\\frac{1-${fmt(p.rho)}}{${p.B}}\\right)=${fmt(p.v * (p.rho + (1 - p.rho) / p.B))}`,
    read: (s, p) => [
      ['Ensemble variance', p.v * (p.rho + (1 - p.rho) / p.B), 'blue'],
      ['Floor as B grows', p.v * p.rho, 'red'],
    ],
    say: () =>
      'More trees remove only the blue part. The red part is what the trees have in common, so the forest must also make them different.',
  },
];

/* ---------- 16. PCA ---------- */
LABS.pca = [
  {
    title: 'Turn the axis, watch the spread',
    fps: 32,
    drags: true,
    params: [
      R('corr', 'Correlation', -0.95, 0.95, 0.05, 0.8),
      R('s2', 'Spread of feature 2', 0.3, 1.3, 0.05, 0.9),
      SEED,
    ],
    terms: [
      ['v', 'direction v', 'blue'],
      ['var', 'variance along v', 'blue'],
      ['err', 'what is lost', 'red'],
      ['l1', 'largest eigenvalue', 'green', 1],
    ],
    run(p) {
      const r = ML.rng(p.seed * 41),
        X = range(70).map(() => {
          const a = ML.gauss(r),
            b = ML.gauss(r);
          return [1.05 * a, 1.05 * p.s2 * (p.corr * a + Math.sqrt(1 - p.corr ** 2) * b)];
        }),
        m = ML.pcaFit(X);
      let th = Math.atan2(m.vectors[0][1], m.vectors[0][0]);
      th = (th + Math.PI) % Math.PI;
      return { X, m, th, S: ML.covariance(X) };
    },
    frames: () => 241,
    draw(pl, s, p, t) {
      const turn = Math.min(1, t / 170),
        th =
          turn < 0.72
            ? mix(0, Math.PI, turn / 0.72)
            : mix(Math.PI, s.th + (s.th < Math.PI / 2 ? Math.PI : 0), ease((turn - 0.72) / 0.28)),
        d = [Math.cos(th), Math.sin(th)],
        col = ease((t - 185) / 50),
        [A, B] = pl.split(0.6),
        b = pl.square(A),
        v = pl.axes(b, ...SQ, { xl: 'feature 1', yl: 'feature 2' }),
        mu = s.m.mu,
        va = a => {
          const d = [Math.cos(a), Math.sin(a)];
          return ML.dot(d, ML.matvec(s.S, d));
        };
      pl.clip(b, () => {
        pl.path(
          v,
          [-5, 5].map(k => mu.map((m, j) => m + k * d[j])),
          { ink: 'blue', w: 2.6, term: 'v' },
        );
        s.X.forEach((x, i) => {
          const z = ML.dot(
              x.map((a, j) => a - mu[j]),
              d,
            ),
            q = mu.map((m, j) => m + z * d[j]),
            c = x.map((a, j) => mix(a, q[j], col));
          pl.path(v, [x, q], { ink: 'red', w: 1.1, alpha: 0.55, term: i === 4 ? 'err' : null });
          pl.dot(v.X(q[0]), v.Y(q[1]), { r: 2.5, ink: 'blue' });
          pl.dot(v.X(c[0]), v.Y(c[1]), { r: 5, alpha: 1 });
        });
      });
      const top = s.m.values[0] * 1.25,
        w = pl.axes([B[0], B[1] + (B[3] - B[1]) * 0.22, B[2], B[3]], [0, 180], [0, top], {
          xl: 'angle of v (degrees)',
          yl: 'variance',
          nx: 4,
          ny: 4,
        });
      pl.path(
        w,
        [
          [0, s.m.values[0]],
          [180, s.m.values[0]],
        ],
        { ink: 'green', dash: [6, 5], w: 1.6, term: 'l1' },
      );
      const deg = ((th * 180) / Math.PI) % 180;
      pl.path(
        w,
        range(91).map(i => [2 * i, va((i * Math.PI) / 90)]),
        { w: 1.2, alpha: 0.35 },
      );
      pl.path(
        w,
        range(91)
          .filter(i => turn >= 0.72 || 2 * i <= deg)
          .map(i => [2 * i, va((i * Math.PI) / 90)]),
        { ink: 'blue', w: 2.4, term: 'var' },
      );
      pl.dot(w.X(deg), w.Y(va(th)), { r: 7, ink: 'blue' });
      s.now = { deg, va: va(th) };
    },
    read: s => [
      ['Angle', s.now ? fmt(s.now.deg, 0) + '°' : ''],
      ['Variance along v', s.now?.va, 'blue'],
      ['λ₁', s.m.values[0], 'green'],
      ['λ₂', s.m.values[1]],
      ['Explained by PC1', pct(s.m.ratio[0]), 'green'],
    ],
    say: (s, p, t) =>
      t < 122
        ? 'Project every point on to the blue axis and turn it. The curve records how spread out the projections are.'
        : t < 185
          ? 'The axis settles where the curve peaks: the first eigenvector of the covariance matrix.'
          : 'Keep only the position along the axis. Two numbers per point become one; the red segments are what is lost.',
  },
  {
    title: 'Rebuild a drawing from a few numbers',
    fps: 6,
    params: [R('q', 'Components kept', 0, 60, 1, 8, { live: true })],
    terms: [
      ['Z', 'rebuilt', 'blue'],
      ['evr', 'variance explained', 'green'],
    ],
    run() {
      const r = ML.rng(3),
        P = range(220).map(() => Faces.patch(r, 12, true));
      return { P, m: ML.pcaFit(P) };
    },
    draw(pl, s, p) {
      const { W, H } = pl,
        u = Math.min(W / 5.6, H * 0.27),
        x0 = (W - u * 4.6) / 2 + u * 0.3;
      [
        ['Original', i => s.P[i]],
        ['Rebuilt', i => s.m.reconstruct(s.P[i], p.q)],
      ].forEach(([l, f], k) => {
        const y = 24 + k * (u + 26);
        pl.text(l, x0, y - 10, { size: 14, weight: 600, term: k ? 'Z' : null });
        range(4).forEach(i => Faces.paint(pl, f(i * 3), 12, 12, [x0 + i * u * 1.08, y, u, u]));
      });
      const b = [x0 + 20, 24 + 2 * (u + 26) + 8, x0 + u * 4.24, H - 34],
        v = pl.axes(b, [0, 60], [0, 1], { xl: 'components kept', yl: 'variance explained', ny: 2, fy: pct }),
        c = [[0, 0]];
      s.m.ratio.slice(0, 60).forEach((a, i) => c.push([i + 1, c[i][1] + a]));
      pl.path(v, c, { ink: 'green', w: 2.4, term: 'evr' });
      pl.dot(v.X(p.q), v.Y(c[p.q][1]), { cls: 0, r: 6, ink: 'green' });
    },
    read: (s, p) => [
      ['Numbers per drawing', `${p.q} instead of 144`],
      ['Variance explained', pct(ML.sum(s.m.ratio.slice(0, p.q))), 'green'],
    ],
    say: (s, p) =>
      p.q === 0
        ? 'With no components, every drawing becomes the average drawing.'
        : `${p.q} numbers per drawing, instead of 144 pixel values. These small faces are drawn by code, not photographs.`,
  },
  {
    title: 'Scaling changes the answer',
    params: [
      O('scale', 'Columns are', ['raw amounts', 'standardised', 'logarithms, standardised']),
      R('q', 'Components kept', 1, 6, 1, 2, { live: true }),
    ],
    terms: [
      ['Z', 'customers', 'blue'],
      ['load', 'weight of each column', 'red'],
      ['evr', 'variance explained', 'green'],
    ],
    run(p) {
      const C = Real.customers(),
        raw = p.scale[0] === 'l' ? C.map(logSpend) : C.map(r => GOODS.map(g => r[g])),
        m = ML.colMeans(raw),
        s = p.scale[0] === 'r' ? GOODS.map(() => 1) : GOODS.map((_, j) => ML.sd(raw.map(r => r[j]))),
        X = raw.map(r => r.map((v, j) => (v - m[j]) / s[j])),
        M = ML.pcaFit(X);
      return { C, X, M, Z: X.map(x => M.project(x, 2)) };
    },
    draw(pl, s, p) {
      const [A, B] = pl.split(0.56),
        r = j => {
          const v = s.Z.map(z => z[j]).sort((a, b) => a - b),
            a = v[2],
            b = v.at(-3),
            e = (b - a) * 0.06;
          return [a - e, b + e];
        },
        v = pl.axes(A, r(0), r(1), { xl: 'component 1', yl: 'component 2' });
      pl.clip(A, () =>
        s.Z.forEach((z, i) =>
          pl.dot(v.X(z[0]), v.Y(z[1]), {
            cls: s.C[i].Channel === 'Retail' ? 1 : 0,
            r: 4,
            term: i === 9 ? 'Z' : null,
          }),
        ),
      );
      const h = B[3] - B[1],
        half = pl.small && !pl.thumb,
        [L, E] = pl.parts(B, B, [B[0] + 4, B[1] + h * 0.7, B[2], B[3]]),
        top = B[1] + 14,
        lw = half ? 74 : 92,
        bw = L[2] - L[0] - lw,
        row = (h * (half ? 0.95 : 0.52)) / 6,
        x0 = B[0] + lw + bw / 2;
      pl.text('Component 1 is built from', B[0], B[1] - 4, { size: 13, weight: 600 });
      GOODS.forEach((g, j) => {
        const y = top + j * row + 4,
          c = s.M.vectors[0][j] * Math.sign(ML.sum(s.M.vectors[0]));
        pl.text(g, B[0], y + row * 0.4, { size: 13 });
        pl.rect(x0, y, (c * bw) / 2, row * 0.72, { fill: 'red', fa: 0.55, lw: 0, term: 'load' });
        pl.line(
          [
            [x0, y],
            [x0, y + row * 0.72],
          ],
          { w: 1 },
        );
      });
      const w = pl.axes(E, [0, 6], [0, 1], {
          xl: 'components kept',
          yl: 'variance explained',
          nx: 6,
          ny: 2,
          fy: q => Math.round(q * 100) + '%',
        }),
        c = [[0, 0]];
      s.M.ratio.forEach((a, i) => c.push([i + 1, c[i][1] + a]));
      pl.path(w, c, { ink: 'green', w: 2.4, term: 'evr' });
      pl.dot(w.X(p.q), w.Y(c[p.q][1]), { cls: 0, ink: 'green', r: 6 });
    },
    read: (s, p) => {
      const j = s.M.vectors[0].map(Math.abs),
        e = ML.sum(s.M.ratio.slice(0, p.q));
      return [
        ['Kept', `${p.q} of 6 numbers`],
        ['Variance explained', pct(e), 'green'],
        ['Lost when rebuilding', pct(1 - e), 'red'],
        ['Largest weight in component 1', GOODS[j.indexOf(Math.max(...j))], 'red'],
      ];
    },
    say: (s, p) =>
      ({
        r: 'Real spending of 440 wholesale customers. In raw amounts, Fresh has by far the largest variance, so component 1 is almost only Fresh.',
        s: 'Every column now has variance 1. Component 1 becomes Grocery, Detergents and Milk together: the goods that shops buy as a set.',
        l: 'Spending is very skewed, so a few giants dominate. Logarithms calm them, and shops (circles) separate from restaurants (squares).',
      })[p.scale[0]],
  },
];

/* ---------- 17. Manifold learning ---------- */
LABS.manifold = [
  {
    title: 'Unrolling a sheet',
    three: true,
    fps: 26,
    cam: { az: -0.35, el: 0.35 },
    params: [
      O('method', 'Method', ['Isomap', 'MDS', 'LLE']),
      R('k', 'Neighbours k', 4, 20, 1, 7),
      R('n', 'Points', 80, 180, 20, 140),
      SEED,
    ],
    terms: [
      ['graph', 'neighbour graph', 'pencil'],
      ['geo', 'path along the sheet', 'blue'],
      ['euc', 'straight line', 'red', 1],
    ],
    run(p) {
      const r = ML.rng(p.seed * 43),
        t0 = (1.5 * Math.PI) ** 2,
        t1 = (3.7 * Math.PI) ** 2,
        T = range(p.n).map(i => Math.sqrt(t0 + ((t1 - t0) * (i + r())) / p.n)),
        X = T.map((t, i) => [
          (t * Math.cos(t)) / 4,
          (((i * 0.618034 + 0.3 * r()) % 1) - 0.5) * 2.4,
          (t * Math.sin(t)) / 4,
        ]),
        D = ML.pairwise(X),
        res =
          p.method === 'MDS'
            ? { Z: ML.classicalMDS(D), adj: ML.neighbourGraph(D, p.k).adj }
            : p.method === 'Isomap'
              ? ML.isomap(X, p.k)
              : ML.lle(X, p.k),
        m = Math.max(...res.Z.map(z => Math.abs(z[0]))),
        m2 = p.method === 'LLE' ? Math.max(...res.Z.map(z => Math.abs(z[1]))) / 1.4 : m,
        flip = res.Z[0][0] > res.Z.at(-1)[0] ? -1 : 1,
        Z = res.Z.map(z => [((flip * z[0]) / m) * 3.2, (z[1] / m2) * (p.method === 'LLE' ? 1.4 : 3.2), 1.3]),
        dj = ML.dijkstra(res.adj, 0),
        path = [];
      for (let i = p.n - 1; i >= 0; i = dj.prev[i]) path.push(i);
      const rank = a => {
          const o = range(a.length).sort((i, j) => a[i] - a[j]),
            q = [];
          o.forEach((i, k) => {
            q[i] = k;
          });
          return q;
        },
        ra = rank(T),
        rb = rank(Z.map(z => z[0])),
        ma = (p.n - 1) / 2;
      return {
        X: X.map(x => [x[0], x[1], x[2] + 1.3]),
        T,
        Z,
        adj: res.adj,
        path,
        geo: dj.d[p.n - 1],
        euc: D[0][p.n - 1],
        rho: ML.sum(ra.map((v, i) => (v - ma) * (rb[i] - ma))) / ML.sum(ra.map(v => (v - ma) ** 2)),
      };
    },
    frames: () => 91,
    draw(pl, s, p, t) {
      const f = ease((t - 15) / 65),
        S = pl.space(pl.full(), { cy: 0.6, scale: 1.3 }),
        q = i => s.X[i].map((v, j) => mix(v, s.Z[i][j], f)),
        P = s.X.map((_, i) => q(i));
      s.adj.forEach((m, i) => {
        for (const j of m.keys())
          if (j > i) S.seg(P[i], P[j], { w: 0.8, alpha: 0.3, term: i === 5 ? 'graph' : null });
      });
      for (let i = 1; i < s.path.length; i++)
        S.seg(P[s.path[i - 1]], P[s.path[i]], { ink: 'blue', w: 4, bias: 0.4, term: i === 3 ? 'geo' : null });
      S.seg(P[0], P.at(-1), { ink: 'red', w: 2, dash: [6, 5], bias: 0.3, term: 'euc' });
      P.forEach((x, i) => S.dot(x, { r: 5, ink: heat(i / P.length) }));
      S.label([P[0][0], P[0][1], P[0][2] + 0.45], 'inner end', { size: 13 });
      S.label([P.at(-1)[0], P.at(-1)[1], P.at(-1)[2] + 0.45], 'outer end', { size: 13 });
      S.flush();
    },
    read: s => [
      ['Straight line', s.euc, 'red'],
      ['Along the sheet', s.geo, 'blue'],
      ['Order kept (rank correlation)', fmt(Math.abs(s.rho), 3), 'green'],
    ],
    say: (s, p, t) =>
      t < 15
        ? 'The two ends look close in a straight line, but an ant on the sheet must walk the blue path.'
        : {
            Isomap: 'Isomap keeps the walking distances, so the sheet unrolls flat.',
            MDS: 'Classical MDS keeps straight-line distances, so the roll stays rolled: it is the same as PCA here.',
            LLE: 'LLE keeps each point’s recipe from its neighbours. Order along the sheet survives, but lengths do not.',
          }[p.method] +
          (Math.abs(s.rho) < 0.8 && p.method !== 'MDS'
            ? ' Here the neighbour graph has a short cut across layers, which spoils it. Try another k.'
            : ''),
  },
];

/* ---------- 18. k-means ---------- */
LABS.kmeans = [
  {
    title: 'Assign, move, repeat',
    fps: 2.2,
    params: [
      O('data', 'Data', ['round groups', 'two moons', 'two rings']),
      R('k', 'Clusters k', 1, 7, 1, 4),
      O('init', 'Starting centroids', ['random', 'k-means++', 'bad start'], 'bad start'),
      R('spread', 'Noise (spread)', 0.15, 1, 0.05, 0.45),
      R('true', 'Groups in the data', 2, 6, 1, 4),
      SEED,
    ],
    terms: [
      ['mu', 'centroids', 'blue'],
      ['r', 'assignment', 'blue'],
      ['J', 'inertia J', 'red'],
    ],
    run(p) {
      const X =
        p.data[0] === 'r'
          ? Gen.groups(140, p.true, p.spread, p.seed)
          : Gen[p.data.slice(4)](140, p.spread * 0.5, p.seed).X;
      return { X, m: ML.kmeansFit(X, p.k, { init: p.init, seed: p.seed }) };
    },
    frames: s => s.m.history.length,
    draw(pl, s, p, t) {
      const H = s.m.history,
        i = Math.min(H.length - 1, Math.floor(t)),
        n = H[Math.min(H.length - 1, i + 1)],
        f = ease(t - i),
        C = H[i].C.map((c, j) => c.map((v, d) => mix(v, n.C[j][d], f))),
        [A, B] = pl.split(0.66),
        b = pl.square(A),
        v = pl.axes(b, ...SQ, { xl: 'feature 1', yl: 'feature 2' }),
        lab = f > 0.5 ? n.lab : H[i].lab;
      if (p.k > 1)
        C.forEach((c, j) => {
          const F = {
            n: 40,
            Z: range(41).map(a =>
              range(41).map(e => {
                const q = [-3 + a * 0.15, -3 + e * 0.15];
                return Math.min(...C.filter((_, h) => h !== j).map(h => ML.dist(q, h))) - ML.dist(q, c);
              }),
            ),
          };
          pl.contour(v, F, 0, { w: 1.5, ink: 'pencil', alpha: 0.55 });
        });
      s.X.forEach((x, a) =>
        pl.path(v, [x, C[lab[a]]], { ink: CAT[lab[a]], w: 1.2, alpha: 0.35, term: a === 3 ? 'r' : null }),
      );
      s.X.forEach((x, a) => pl.dot(v.X(x[0]), v.Y(x[1]), { r: 5, ink: CAT[lab[a]] }));
      C.forEach((c, j) => {
        pl.clip(b, () => pl.path(v, [...H.slice(0, i + 1).map(h => h.C[j]), c], { ink: CAT[j], w: 2.6 }));
        pl.dot(v.X(c[0]), v.Y(c[1]), { cls: 3, r: 11, w: 6, ink: CAT[j], term: 'mu' });
        pl.text(String(j + 1), v.X(c[0]) + 14, v.Y(c[1]) - 12, { size: 16, weight: 600, halo: true });
      });
      const top = H[0].J * 1.08,
        w = pl.axes(
          [B[0] + 8, B[1] + (B[3] - B[1]) * 0.2, B[2], B[3]],
          [0, Math.max(4, H.length - 1)],
          [0, top],
          { xl: 'half-steps', yl: 'inertia J', nx: 4, ny: 4 },
        );
      pl.path(
        w,
        H.slice(0, i + 1).map((h, k) => [k, h.J]),
        { ink: 'red', w: 2.4 },
      );
      pl.dot(w.X(i), w.Y(H[i].J), { ink: 'red', r: 6, term: 'J' });
    },
    read: (s, p, t) => {
      const h = s.m.history[Math.round(t)];
      return [
        ['Now', h.phase === 'assign' ? 'assigning points' : 'moving centroids'],
        ['Inertia J', h.J, 'red'],
        ['Silhouette', p.k > 1 ? ML.silhouette(s.X, h.lab) : 'needs k ≥ 2', 'green'],
        ['Half-steps to finish', s.m.history.length - 1],
      ];
    },
    say: (s, p, t) =>
      t >= s.m.history.length - 1 && p.data[0] === 't'
        ? 'Finished, and wrong. k-means draws straight borders between centres, so it cuts moons and rings into pieces.'
        : t >= s.m.history.length - 1
          ? `Nothing moves any more. This is a resting point, not always the best one: compare J = ${fmt(s.m.J, 1)} with another start.`
          : s.m.history[Math.round(t)].phase === 'assign'
            ? 'Every point joins its nearest centroid. The borders are where two centroids are equally far.'
            : 'Every centroid moves to the mean of its points. J can only fall.',
  },
  {
    title: 'How many clusters?',
    params: [R('true', 'Groups in the data', 2, 6, 1, 4), R('spread', 'Spread', 0.15, 1, 0.05, 0.45), SEED],
    terms: [
      ['J', 'inertia J', 'red'],
      ['sil', 'silhouette', 'green'],
    ],
    run(p) {
      const X = Gen.groups(140, p.true, p.spread, p.seed);
      return {
        r: range(9).map(i => {
          let best = null;
          range(8).forEach(q => {
            const m = ML.kmeansFit(X, i + 1, { seed: q + 1 });
            if (!best || m.J < best.J) best = m;
          });
          return { k: i + 1, J: best.J, s: i ? ML.silhouette(X, best.labels) : null };
        }),
      };
    },
    draw(pl, s) {
      const [A, B] = pl.split(0.5),
        v = pl.axes(A, [1, 9], [0, s.r[0].J * 1.05], { xl: 'k', yl: 'inertia J', nx: 8 }),
        w = pl.axes(B, [1, 9], [0, 1], { xl: 'k', yl: 'mean silhouette', nx: 8 }),
        b = s.r.slice(1).reduce((a, q) => (q.s > a.s ? q : a));
      pl.path(
        v,
        s.r.map(q => [q.k, q.J]),
        { ink: 'red', w: 2.4, term: 'J' },
      );
      s.r.forEach(q => pl.dot(v.X(q.k), v.Y(q.J), { ink: 'red', r: 4.5 }));
      pl.path(
        w,
        s.r.slice(1).map(q => [q.k, q.s]),
        { ink: 'green', w: 2.4, term: 'sil' },
      );
      s.r.slice(1).forEach(q => pl.dot(w.X(q.k), w.Y(q.s), { ink: 'green', cls: 0, r: q === b ? 8 : 4.5 }));
      pl.text(`k = ${b.k}`, w.X(b.k), w.Y(b.s) - 18, { align: 'center', weight: 600 });
    },
    read: (s, p) => {
      const b = s.r.slice(1).reduce((a, q) => (q.s > a.s ? q : a));
      return [
        ['Highest silhouette at k', b.k, 'green'],
        ['Silhouette there', b.s, 'green'],
        ['Groups generated', p.true],
      ];
    },
    say: () =>
      'Inertia always falls as k grows, so its minimum is useless; look for the bend. Silhouette has a real peak. Best of eight starts for every k.',
  },
  {
    title: 'Clusters in three dimensions',
    three: true,
    fps: 2.4,
    cam: { az: -0.6, el: 0.36 },
    params: [
      O('data', 'Data', ['real customers', 'invented groups']),
      R('k', 'Clusters k', 1, 7, 1, 3),
      O('init', 'Starting centroids', ['random', 'k-means++', 'bad start']),
      R('noise', 'Noise added', 0, 1, 0.05, 0),
      SEED,
    ],
    terms: [
      ['mu', 'centroids', 'blue'],
      ['r', 'assignment', 'blue'],
    ],
    run(p) {
      const r = ML.rng(p.seed * 61),
        real = p.data[0] === 'r',
        G = ['Fresh', 'Grocery', 'Frozen'],
        X = real
          ? Real.customers().map(c => G.map(g => Math.log10(c[g])))
          : range(240).map(i =>
              [
                [-1.6, -1.2, 0.7],
                [1.5, -1, 1.2],
                [0, 1.6, 2.2],
                [1.6, 1.3, 0.5],
              ][i % 4].map(v => v + 0.38 * ML.gauss(r)),
            );
      let Z = X;
      if (real) {
        const m = ML.colMeans(X),
          s = [0, 1, 2].map(j => ML.sd(X.map(x => x[j])));
        Z = X.map(x => x.map((v, j) => clamp((v - m[j]) / s[j], -3, 3) * 0.95 + (j === 2 ? 1.5 : 0)));
      }
      Z = Z.map(x => x.map(v => v + 0.8 * p.noise * ML.gauss(r)));
      return { X: Z, real, m: ML.kmeansFit(Z, p.k, { init: p.init, seed: p.seed }) };
    },
    frames: s => s.m.history.length,
    draw(pl, s, p, t) {
      const H = s.m.history,
        i = Math.min(H.length - 1, Math.floor(t)),
        n = H[Math.min(H.length - 1, i + 1)],
        f = ease(t - i),
        C = H[i].C.map((c, j) => c.map((v, d) => mix(v, n.C[j][d], f))),
        lab = f > 0.5 ? n.lab : H[i].lab,
        S = pl.space(pl.full(), { cy: 0.63, scale: 0.86 });
      S.frame(3, -1, 3, s.real ? ['Fresh', 'Grocery', 'Frozen'] : ['feature 1', 'feature 2', 'feature 3']);
      s.X.forEach((x, a) => {
        if (a % 3 === 0)
          S.seg(x, C[lab[a]], { ink: CAT[lab[a]], w: 1, alpha: 0.22, term: a === 3 ? 'r' : null });
        S.dot(x, { r: 4.2, ink: CAT[lab[a]] });
      });
      C.forEach((c, j) => {
        S.path([...H.slice(0, i + 1).map(h => h.C[j]), c], { ink: CAT[j], w: 3, bias: 2 });
        S.dot(c, { cls: 3, r: 11, w: 6, ink: CAT[j], term: 'mu', bias: 3 });
        S.label([c[0], c[1], c[2] + 0.35], String(j + 1), { size: 17, weight: 700 });
      });
      S.flush();
    },
    read: (s, p, t) => {
      const h = s.m.history[Math.round(t)];
      return [
        ['Now', h.phase === 'assign' ? 'assigning points' : 'moving centroids'],
        ['Inertia J', h.J, 'red'],
        ['Silhouette', p.k > 1 ? (h.sil ??= ML.silhouette(s.X, h.lab)) : 'needs k ≥ 2', 'green'],
        [
          'Sizes',
          range(p.k)
            .map(j => h.lab.filter(l => l === j).length)
            .join(', '),
        ],
      ];
    },
    say: (s, p, t) =>
      s.real
        ? t < s.m.history.length - 1
          ? '440 real wholesale customers, placed by three kinds of spending (logarithms). Centroids walk to the middle of their own points.'
          : 'The customers form one cloud with a long tail, not islands. k-means still returns k groups: useful for planning, but not proof that kinds exist.'
        : 'Four invented groups. With k = 4 the centroids find them; with any other k they must split or merge some.',
  },
];

/* ---------- 19. Face detection ---------- */
const Faces = {
  /* Draws a cartoon face into a grey image, or a shape that only resembles one. */
  draw(img, W, H, cx, cy, s, r, face) {
    const tone = 0.62 + 0.3 * r(),
      dark = 0.08 + 0.14 * r(),
      k = face ? 0 : 1 + Math.floor(r() * 4),
      blob = (x, y, a, b, v) => {
        for (let j = Math.max(0, Math.floor(y - b - 1)); j <= Math.min(H - 1, y + b + 1); j++)
          for (let i = Math.max(0, Math.floor(x - a - 1)); i <= Math.min(W - 1, x + a + 1); i++) {
            const d = Math.hypot((i + 0.5 - x) / a, (j + 0.5 - y) / b),
              c = clamp((1 - d) * Math.min(a, b) + 0.5, 0, 1);
            img[j * W + i] = mix(img[j * W + i], v, c);
          }
      };
    if (k === 1) {
      blob(cx, cy, s * 0.42, s * 0.46, tone);
      return;
    }
    if (k === 2) {
      range(4).forEach(i => blob(cx, cy + (i - 1.5) * s * 0.25, s * 0.45, s * 0.08, i % 2 ? dark : tone));
      return;
    }
    if (k === 3) {
      range(4).forEach(() =>
        blob(
          cx + (r() - 0.5) * s * 0.8,
          cy + (r() - 0.5) * s * 0.8,
          s * 0.14,
          s * 0.14,
          r() < 0.5 ? dark : tone,
        ),
      );
      return;
    }
    if (k === 4) {
      blob(cx, cy, s * 0.42, s * 0.46, tone);
      blob(cx, cy - s * 0.16, s * 0.3, s * 0.06, dark);
      blob(cx - s * 0.05, cy + s * 0.14, s * 0.08, s * 0.2, dark);
      return;
    }
    blob(cx, cy, s * 0.41, s * 0.47, tone);
    const e = s * (0.15 + 0.02 * r()),
      up = s * (0.1 + 0.04 * r());
    blob(cx - e, cy - up, s * 0.07, s * 0.075, dark);
    blob(cx + e, cy - up, s * 0.07, s * 0.075, dark);
    blob(cx, cy + s * 0.21, s * (0.15 + 0.05 * r()), s * 0.045, dark);
  },
  patch(r, n, face) {
    const img = new Float64Array(n * n).fill(0.25 + 0.25 * r()),
      j = () => (r() - 0.5) * n * 0.1;
    if (face) this.draw(img, n, n, n / 2 + j(), n / 2 + j(), n * (0.88 + 0.16 * r()), r, true);
    else if (r() < 0.3) {
      const a = 2 * Math.PI * r();
      this.draw(img, n, n, n / 2 + Math.cos(a) * n * 0.42, n / 2 + Math.sin(a) * n * 0.42, n * 0.95, r, true);
    } else if (r() < 0.9) this.draw(img, n, n, n / 2 + j(), n / 2 + j(), n * (0.85 + 0.2 * r()), r, false);
    for (let i = 0; i < img.length; i++) img[i] = clamp(img[i] + 0.03 * ML.gauss(r), 0, 1);
    return Array.from(img);
  },
  paint(pl, v, w, h, b) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d'),
      d = g.createImageData(w, h);
    v.forEach((q, i) => {
      const k = clamp(q, 0, 1) * 235 + 12;
      d.data.set([k, k, k, 255], i * 4);
    });
    g.putImageData(d, 0, 0);
    pl.g.imageSmoothingEnabled = false;
    pl.g.drawImage(c, ...b);
  },
  model: null,
  train() {
    if (this.model) return this.model;
    const r = ML.rng(19),
      mk = n =>
        range(n).map(i => {
          const y = i % 2;
          return { y, f: ML.hog(this.patch(r, 16, !!y), 16, 16) };
        }),
      A = mk(700),
      T = mk(300),
      m = ML.logisticFit(
        A.map(a => a.f),
        A.map(a => a.y),
        { C: 1, maxIter: 12, tol: 1e-5 },
      );
    return (this.model = { m, acc: ML.mean(T.map(a => +(m.proba(a.f) >= 0.5 === !!a.y))) });
  },
};
LABS.face = [
  {
    title: 'Scan, score, suppress',
    fps: 45,
    params: [
      R('win', 'Window size (pixels)', 12, 28, 4, 16),
      R('th', 'Score threshold', 0.05, 0.99, 0.01, 0.8),
      R('iou', 'Overlap allowed by suppression', 0.05, 0.9, 0.05, 0.3),
      R('n', 'Faces in the picture', 0, 6, 1, 4),
      R('noise', 'Picture noise', 0, 0.15, 0.01, 0.03),
      SEED,
    ],
    terms: [
      ['R', 'window being scored', 'red'],
      ['keep', 'detection', 'blue'],
      ['G', 'true face', 'green', 1],
      ['hog', 'gradient directions', 'blue'],
    ],
    run(p) {
      const W = 112,
        H = 80,
        r = ML.rng(p.seed * 47),
        img = new Float64Array(W * H).fill(0.35),
        put = [];
      for (let i = 0; i < 12 && put.length < 12; i++) {
        let c,
          q = 0;
        do {
          c = [10 + r() * (W - 20), 10 + r() * (H - 20)];
        } while (put.some(a => Math.hypot(a[0] - c[0], a[1] - c[1]) < 19) && ++q < 400);
        if (q < 400) put.push(c);
      }
      const G = put.slice(0, p.n).map(c => {
        Faces.draw(img, W, H, ...c, 15.4, r, true);
        return { x: c[0] - 8, y: c[1] - 8, w: 16, h: 16 };
      });
      put.slice(p.n, p.n + 5).forEach(c => Faces.draw(img, W, H, ...c, 15.4, r, false));
      for (let i = 0; i < img.length; i++) img[i] = clamp(img[i] + p.noise * ML.gauss(r), 0, 1);
      const { m, acc } = Faces.train(),
        win = [];
      const z = p.win,
        px = (u, v) => {
          const a = Math.min(W - 1, Math.floor(u)),
            b = Math.min(H - 1, Math.floor(v)),
            c = Math.min(W - 1, a + 1),
            d = Math.min(H - 1, b + 1),
            f = u - a,
            g = v - b;
          return (
            (1 - f) * (1 - g) * img[b * W + a] +
            f * (1 - g) * img[b * W + c] +
            (1 - f) * g * img[d * W + a] +
            f * g * img[d * W + c]
          );
        };
      for (let y = 0; y <= H - z; y += 2)
        for (let x = 0; x <= W - z; x += 2) {
          const q = [];
          for (let j = 0; j < 16; j++)
            for (let i = 0; i < 16; i++)
              q.push(
                z === 16
                  ? img[(y + j) * W + x + i]
                  : px(
                      x + ((i + 0.5) * z) / 16 - 0.5 < x ? x : x + ((i + 0.5) * z) / 16 - 0.5,
                      y + ((j + 0.5) * z) / 16 - 0.5 < y ? y : y + ((j + 0.5) * z) / 16 - 0.5,
                    ),
              );
          /* every window is resized to the 16 × 16 the classifier was trained on */ win.push({
            x,
            y,
            w: z,
            h: z,
            s: m.proba(ML.hog(q, 16, 16)),
            q,
          });
        }
      const raw = win.filter(w => w.s >= p.th),
        keep = ML.nms(raw, p.iou),
        used = new Set();
      keep.forEach(k => {
        const g = G.findIndex((b, i) => !used.has(i) && ML.iou(k, b) >= 0.5);
        if (g >= 0) {
          used.add(g);
          k.hit = true;
        }
      });
      return {
        W,
        H,
        img: Array.from(img),
        G,
        win,
        raw,
        keep,
        tp: used.size,
        acc,
        scan: Math.ceil(win.length / 6),
      };
    },
    frames: s => s.scan + 60,
    draw(pl, s, p, t) {
      const [A, B] =
          pl.W / pl.H > 1.15
            ? [
                [14, 14, pl.W * 0.68, pl.H - 14],
                [pl.W * 0.72, 14, pl.W - 14, pl.H - 14],
              ]
            : [
                [10, 6, pl.W - 10, pl.H * 0.64],
                [10, pl.H * 0.69, pl.W - 10, pl.H - 6],
              ],
        k = Math.min((A[2] - A[0]) / s.W, (A[3] - A[1]) / s.H),
        x0 = (A[0] + A[2] - k * s.W) / 2,
        y0 = A[1],
        Bx = (b, o) => pl.rect(x0 + b.x * k, y0 + b.y * k, b.w * k, b.h * k, o);
      Faces.paint(pl, s.img, s.W, s.H, [x0, y0, k * s.W, k * s.H]);
      const i = Math.min(s.win.length - 1, Math.floor(t) * 6),
        cur = s.win[i],
        late = t - s.scan,
        f = ease((late - 18) / 25);
      if (late < 43)
        s.raw.filter(w => s.win.indexOf(w) <= i).forEach(b => Bx(b, { ink: 'blue', lw: 1.4, alpha: 1 - f }));
      if (late > 18) {
        s.keep.forEach(b => {
          Bx(b, { ink: b.hit ? 'blue' : 'red', lw: 3.5, term: 'keep' });
          pl.text(fmt(b.s, 2), x0 + b.x * k + 4, y0 + b.y * k - 8, { size: 13, weight: 600, halo: true });
        });
        s.G.forEach(b => Bx(b, { ink: 'green', lw: 2, dash: [5, 4], term: 'G' }));
      }
      const show = late >= 0 ? s.keep[0] || cur : cur;
      if (late < 0) Bx(cur, { ink: 'red', lw: 3, term: 'R' });
      const wide = pl.W / pl.H > 1.15,
        z = wide ? Math.min(B[2] - B[0], (B[3] - B[1]) * 0.46) : B[3] - B[1] - 18,
        px = B[0],
        py = B[1] + 16;
      pl.text(late < 0 ? 'Window now' : 'Best window', px, B[1] + 2, { size: 14, weight: 600 });
      Faces.paint(pl, show.q, 16, 16, [px, py, z, z]);
      const h = ML.hog(show.q, 16, 16),
        hx = wide ? px : px + z + 16,
        hy = wide ? py + z + 26 : py,
        hz = Math.min(z, wide ? B[3] - hy - 22 : z);
      pl.text('Gradient directions', hx, hy - 12, { size: 13 });
      pl.rect(hx, hy, hz, hz, { lw: 1, alpha: 0.5 });
      range(16).forEach(c =>
        range(8).forEach(b => {
          const a = ((b + 0.5) * Math.PI) / 8 + Math.PI / 2,
            v = h[c * 8 + b] * hz * 0.32,
            cx = hx + (((c % 4) + 0.5) * hz) / 4,
            cy = hy + ((Math.floor(c / 4) + 0.5) * hz) / 4;
          if (v > 1)
            pl.line(
              [
                [cx - v * Math.cos(a), cy - v * Math.sin(a)],
                [cx + v * Math.cos(a), cy + v * Math.sin(a)],
              ],
              { ink: 'blue', w: 1.8, term: 'hog' },
            );
        }),
      );
      const sx = wide ? hx : hx + hz + 16,
        sy = wide ? hy + hz + 14 : hy + 20;
      pl.text('Score ' + fmt(show.s, 3), sx, sy, {
        size: 15,
        weight: 600,
        ink: show.s >= p.th ? 'blue' : 'pencil',
      });
    },
    read: (s, p, t) =>
      t < s.scan + 18
        ? [
            ['Windows scored', Math.min(s.win.length, Math.floor(t) * 6)],
            ['of', s.win.length],
            ['Classifier, held-out patches', pct(s.acc), 'green'],
          ]
        : [
            ['Windows above threshold', s.raw.length],
            ['After suppression', s.keep.length, 'blue'],
            ['Faces found', `${s.tp} of ${s.G.length}`, 'green'],
            ['False alarms', s.keep.length - s.tp, 'red'],
            ['Classifier, held-out patches', pct(s.acc), 'green'],
          ],
    say: (s, p, t) =>
      t < s.scan
        ? `A trained logistic regression scores the gradient pattern of every ${p.win} × ${p.win} window. Pictures are drawn by code; no real faces are used.`
        : t < s.scan + 18
          ? 'Several overlapping windows fire on the same face.'
          : (p.win !== 16
              ? `The faces are about 16 pixels wide and the window is ${p.win}, so a face no longer fills it and scores drop. Real detectors scan at many sizes. `
              : 'Suppression keeps the best box and removes its overlapping rivals. ') +
            'A box counts as found when IoU with the true face is at least 0.5.',
  },
];
