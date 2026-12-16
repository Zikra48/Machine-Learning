/* Every worked result from the course, plus gradient checks and edge cases. Runs in tests.html and in Node. */
function runTests(ML) {
  const out = [],
    { range, mean } = ML;
  const near = (group, name, got, want, tol = 1e-9) => {
    const g = [got].flat(9),
      w = [want].flat(9),
      ok =
        g.length === w.length &&
        g.every((v, i) => (typeof w[i] === 'number' ? Math.abs(v - w[i]) <= tol : v === w[i]));
    out.push({ group, name, ok, got: show(g), want: show(w) });
  };
  const show = a => a.map(v => (typeof v === 'number' ? String(+v.toFixed(6)) : String(v))).join(', ');
  const attempt = (group, name, f) => {
    try {
      f();
    } catch (e) {
      out.push({ group, name, ok: false, got: 'error: ' + e.message, want: 'no error' });
    }
  };
  const C = 'Worked results from the course';
  attempt(C, 'all', () => {
    const t = [8, 10, 12],
      mse = c => mean(t.map(v => (v - c) ** 2));
    near(C, '1. Best constant for 8, 10, 12 and its MSE', [mean(t), mse(10), mse(11)], [10, 8 / 3, 11 / 3]);
    near(
      C,
      '2. L2 and L1 distance from (1,2) to (4,6)',
      [ML.dist([1, 2], [4, 6]), ML.dist([1, 2], [4, 6], 1)],
      [5, 7],
    );
    near(
      C,
      '2. Covariance of (1,2), (3,4)',
      ML.covariance([
        [1, 2],
        [3, 4],
      ]),
      [
        [2, 2],
        [2, 2],
      ],
    );
    near(
      C,
      '2. Its eigenvalues',
      ML.eigSym([
        [2, 2],
        [2, 2],
      ]).values,
      [4, 0],
    );
    near(
      C,
      '3. Student scores Xw + b',
      ML.matvec(
        [
          [2, 70, 5],
          [4, 90, 8],
          [3, 80, 6],
        ],
        [2, 0.1, 1],
      ).map(v => v + 5),
      [21, 30, 25],
    );
    const sc = ML.prepFit([{ a: 2 }, { a: 6 }], [{ name: 'a', type: 'number' }]);
    near(C, '4. Scaler fitted on 2, 6 applied to 10', sc.row({ a: 10 }), [3]);
    const im = ML.prepFit([{ a: 2 }, { a: null }, { a: 6 }], [{ name: 'a', type: 'number' }]);
    near(C, '6. Impute and standardise 2, missing, 6', im.transform([{ a: 2 }, { a: null }, { a: 6 }]), [
      [-Math.sqrt(1.5)],
      [0],
      [Math.sqrt(1.5)],
    ]);
    const choose = (n, k) => (k ? (choose(n - 1, k - 1) * n) / k : 1);
    near(C, '7. Monomials for d = 3, degree 2', choose(5, 2), 10);
    const s = ML.scores({ tp: 30, fp: 10, fn: 20, tn: 40 });
    near(C, '8. Precision, recall, F1', [s.precision, s.recall, s.f1], [0.75, 0.6, 2 / 3]);
    near(
      C,
      '9. kNN regression on targets 4, 7, 10',
      ML.knnFit([[0], [1], [2], [9]], [4, 7, 10, 50], { k: 3 }).predict([1]),
      7,
    );
    near(
      C,
      '9. Query (0,0) with k = 3: class A wins 2 to 1',
      ML.knnFit(
        [
          [1, 0],
          [0, 2],
          [3, 0],
          [0, 4],
        ],
        [1, 1, 0, 0],
        { k: 3 },
      ).proba([0, 0]),
      2 / 3,
    );
    near(
      C,
      '10. Posterior from scores 0.24 and 0.048',
      ML.sigmoid(Math.log(0.6 * 0.8 * 0.5) - Math.log(0.4 * 0.3 * 0.4)),
      5 / 6,
    );
    near(C, '11. Line through (0,1), (1,3), (2,5)', ML.leastSquares([[0], [1], [2]], [1, 3, 5]), [1, 2]);
    const A = [
        [1, 1],
        [1, -1],
      ],
      y = [1, 0],
      h = ML.gradientDescent(
        [0, 0],
        w => ML.crossEntropyGrad(A, y, w),
        w => ML.crossEntropy(A, y, w),
        0.2,
        1,
      );
    near(
      C,
      '12. One logistic step: b, w, starting loss, p',
      [...h[1].w, h[0].loss, ML.sigmoid(0.1)],
      [0, 0.1, Math.log(2), 0.524979],
      1e-6,
    );
    near(C, '13. Hinge at signed score -0.4; margin when |w| = 4', [Math.max(0, 1 + 0.4), 2 / 4], [1.4, 0.5]);
    const X = range(8).map(i => [i]),
      lab = [1, 1, 1, 0, 1, 0, 0, 0];
    near(
      C,
      '14. Gini gain of the 4/4 to 3/1, 1/3 split',
      ML.impurity.gini(0.5) - 0.5 * ML.impurity.gini(0.75) - 0.5 * ML.impurity.gini(0.25),
      0.125,
    );
    near(
      C,
      '14. Gini at 0.8; entropy at 0.5 and 1',
      [ML.impurity.gini(0.8), ML.impurity.entropy(0.5), ML.impurity.entropy(1)],
      [0.32, 1, 0],
    );
    near(
      C,
      '15. Ensemble variance, B = 10 and B = 20',
      [4 * (0.2 + 0.8 / 10), 9 * (0.1 + 0.9 / 20)],
      [1.12, 1.305],
    );
    const E = ML.eigSym([
      [3, 1],
      [1, 3],
    ]);
    near(
      C,
      '16. Eigenvalues of [[3,1],[1,3]] and first share',
      [...E.values, E.values[0] / 6],
      [4, 2, 2 / 3],
    );
    const P = [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
      adj = [
        new Map([[1, 1]]),
        new Map([
          [0, 1],
          [2, 1],
        ]),
        new Map([[1, 1]]),
      ];
    near(
      C,
      '17. Graph and straight distance along the chain',
      [ML.dijkstra(adj, 0).d[2], ML.dist(P[0], P[2])],
      [2, Math.SQRT2],
    );
    near(
      C,
      '10. Word model: 2 spam and 2 normal messages, add-one smoothing',
      [...ML.textFit([[0, 0], [0, 1], [1], [1, 2]], [1, 1, 0, 0], 3).w],
      [
        Math.log(4 / 7) - Math.log(1 / 6),
        Math.log(2 / 7) - Math.log(3 / 6),
        Math.log(1 / 7) - Math.log(2 / 6),
      ],
    );
    const km = ML.kmeansFit([[1], [2], [8], [9]], 2, { centroids: [[1], [8]] });
    near(
      C,
      '18. J from 2 to 1, centroids 1.5 and 8.5',
      [km.history[0].J, km.J, ...km.C.flat()],
      [2, 1, 1.5, 8.5],
    );
    near(
      C,
      '19. IoU with areas 100, 100 and overlap 60',
      ML.iou({ x: 0, y: 0, w: 10, h: 10 }, { x: 4, y: 0, w: 10, h: 10 }),
      3 / 7,
    );
  });
  const D = 'Gradients against finite differences';
  attempt(D, 'all', () => {
    const r = ML.rng(5),
      A = range(30).map(() => [1, ML.gauss(r), ML.gauss(r)]),
      y = A.map(a => a[1] - a[2] + 0.3 * ML.gauss(r)),
      c = y.map(v => +(v > 0)),
      w = [0.3, -0.7, 0.4],
      e = 1e-6;
    const num = f =>
      w.map((_, j) => {
        const a = [...w],
          b = [...w];
        a[j] += e;
        b[j] -= e;
        return (f(a) - f(b)) / (2 * e);
      });
    near(
      D,
      'Half mean squared error',
      ML.halfMSEGrad(A, y, w),
      num(v => ML.halfMSE(A, y, v)),
      1e-7,
    );
    near(
      D,
      'Binary cross-entropy',
      ML.crossEntropyGrad(A, c, w),
      num(v => ML.crossEntropy(A, c, v)),
      1e-7,
    );
    const b = ML.leastSquares(
      A.map(a => a.slice(1)),
      y,
    );
    near(D, 'Gradient is zero at the least-squares solution', ML.halfMSEGrad(A, y, b), [0, 0, 0], 1e-10);
    const gd = ML.gradientDescent(
      [0, 0, 0],
      v => ML.halfMSEGrad(A, y, v),
      v => ML.halfMSE(A, y, v),
      0.5,
      400,
    );
    near(D, 'Gradient descent reaches the normal-equation answer', gd.at(-1).w, b, 1e-6);
  });
  const K = 'Solver conditions';
  attempt(K, 'all', () => {
    const r = ML.rng(9),
      X = range(60).map(i => [ML.gauss(r) + (i % 2 ? 1 : -1), ML.gauss(r)]),
      y = X.map((_, i) => i % 2),
      m = ML.svmFit(X, y, { C: 1, tol: 1e-6 });
    near(K, 'SVM: sum of alpha times y is zero', ML.sum(m.alpha.map((a, i) => a * (y[i] ? 1 : -1))), 0, 1e-9);
    near(
      K,
      'SVM: free support vectors sit on the margin',
      Math.max(
        ...range(60)
          .filter(i => m.alpha[i] > 1e-6 && m.alpha[i] < 1 - 1e-6)
          .map(i => Math.abs((y[i] ? 1 : -1) * m.score(X[i]) - 1)),
      ),
      0,
      1e-4,
    );
    const S = ML.covariance(X.map(v => [...v, v[0] * v[1]])),
      E = ML.eigSym(S);
    near(
      K,
      'Eigenvectors satisfy Sv = λv',
      E.vectors.map((v, k) => ML.matvec(S, v).map((a, i) => a - E.values[k] * v[i])),
      range(3).map(() => [0, 0, 0]),
      1e-9,
    );
    const h = ML.kmeansFit(X, 4, { seed: 3 }).history;
    near(K, 'k-means: J never increases', h.every((s, i) => !i || s.J <= h[i - 1].J + 1e-9) ? 1 : 0, 1);
    const b = ML.logisticFit(X, y, { C: 1 }).beta,
      A = ML.augment(X),
      g = ML.crossEntropyGrad(A, y, b).map((v, j) => v * 60 + (j ? b[j] : 0));
    near(K, 'Logistic regression: penalised gradient is zero', g, [0, 0, 0], 1e-7);
  });
  const J = 'Text and regression trees';
  attempt(J, 'all', () => {
    near(
      J,
      'Words, money, numbers and links',
      ML.tokenise('Don’t pay £50 to 09061234567, see www.a.example &amp; go')
        .map(q => q.word)
        .join(' '),
      "don't pay <money> <number> to <long-number> see <link> go",
    );
    const s = 'Win £5 now',
      t = ML.tokenise(s);
    near(J, 'Each word keeps its place', t.map(q => s.slice(q.at, q.end)).join('|'), 'Win|£|5|now');
    const r = ML.rng(3),
      x = range(40).map(() => [r()]),
      y = x.map(v => v[0] * 9 + r()),
      T = ML.treeFit(x, y, { depth: 1, criterion: 'mse' }).root,
      sse = a => ML.sum(a.map(v => (v - mean(a)) ** 2)),
      u = x.map(v => v[0]).sort((a, b) => a - b),
      best = Math.min(
        ...range(39).map(i => {
          const c = (u[i] + u[i + 1]) / 2;
          return sse(y.filter((_, k) => x[k][0] <= c)) + sse(y.filter((_, k) => x[k][0] > c));
        }),
      );
    near(
      J,
      'Regression tree finds the cut with the least squared error',
      sse(y.filter((_, k) => x[k][0] <= T.s)) + sse(y.filter((_, k) => x[k][0] > T.s)),
      best,
      1e-9,
    );
  });
  const G = 'Edge cases';
  attempt(G, 'all', () => {
    const e = ML.kmeansFit([[0], [1], [2]], 2, { centroids: [[1], [99]] });
    near(G, 'Empty k-means cluster keeps its centroid', e.C[1], [99]);
    near(
      G,
      'Zero-variance column scales to 0, not NaN',
      ML.prepFit([{ a: 4 }, { a: 4 }], [{ name: 'a', type: 'number' }]).row({ a: 4 }),
      [0],
    );
    const b = ML.logisticFit([[-2], [-1], [1], [2]], [0, 0, 1, 1], { C: 1 }).beta;
    near(G, 'Perfectly separable classes stay finite with a penalty', b.every(Number.isFinite) ? 1 : 0, 1);
    near(
      G,
      'kNN distance tie goes to the earlier row',
      ML.knnFit([[1], [-1]], [1, 0], { k: 1 }).proba([0]),
      1,
    );
    near(
      G,
      'Precision is undefined when nothing is flagged',
      ML.scores(ML.confusion([1, 0], [0.1, 0.2], 0.5)).precision,
      null,
    );
    near(G, 'Tied scores give an AUC of 0.5', ML.rocAuc([1, 0, 1, 0], [0.5, 0.5, 0.5, 0.5]), 0.5);
    let msg = '';
    try {
      ML.isomap([[0], [1], [100], [101]], 1);
    } catch (x) {
      msg = 'reported';
    }
    near(G, 'Isomap reports a disconnected graph', msg, 'reported');
    let sing = '';
    try {
      ML.leastSquares(
        [
          [1, 2],
          [2, 4],
          [3, 6],
        ],
        [1, 2, 3],
      );
    } catch (x) {
      sing = 'reported';
    }
    near(G, 'Dependent columns are reported, not hidden', sing, 'reported');
    near(G, 'Same seed, same numbers', ML.rng(7)(), ML.rng(7)());
  });
  return out;
}
if (typeof module !== 'undefined') module.exports = runTests;
