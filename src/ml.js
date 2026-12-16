/* MATH 461: machine learning algorithms written from first principles.
   No library is used in this file. It runs in the page, in a Web Worker and in Node (for the tests). */
const ML = (() => {
  'use strict';
  /* ---------- seeded random numbers ---------- */
  function rng(seed) {
    // mulberry32: same seed, same data, every time
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  function shuffle(a, r) {
    a = [...a];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const range = n => Array.from({ length: n }, (_, i) => i);

  /* ---------- linear algebra ---------- */
  const sum = a => a.reduce((s, x) => s + x, 0);
  const mean = a => (a.length ? sum(a) / a.length : NaN);
  const sd = a => {
    const m = mean(a);
    return Math.sqrt(mean(a.map(x => (x - m) ** 2)));
  };
  const dot = (a, b) => {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += a[i] * b[i];
    return s;
  };
  const norm = a => Math.sqrt(dot(a, a));
  const transpose = A => A[0].map((_, j) => A.map(r => r[j]));
  const matvec = (A, v) => A.map(r => dot(r, v));
  const colMeans = X => X[0].map((_, j) => mean(X.map(r => r[j])));
  function dist(a, b, p = 2) {
    let s = 0;
    if (p === 1) {
      for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
      return s;
    }
    for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
    return Math.sqrt(s);
  }
  /* Solves Ax = b by Gaussian elimination, always using the largest pivot to limit rounding errors. */
  function solve(A, b) {
    // Gaussian elimination with partial pivoting
    const n = b.length,
      M = A.map((r, i) => [...r, b[i]]);
    for (let j = 0; j < n; j++) {
      let k = j;
      for (let i = j + 1; i < n; i++) if (Math.abs(M[i][j]) > Math.abs(M[k][j])) k = i;
      if (Math.abs(M[k][j]) < 1e-13)
        throw new Error('The system is singular: some columns are linearly dependent.');
      [M[j], M[k]] = [M[k], M[j]];
      for (let i = j + 1; i < n; i++) {
        const f = M[i][j] / M[j][j];
        if (f) for (let c = j; c <= n; c++) M[i][c] -= f * M[j][c];
      }
    }
    const x = Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let s = M[i][n];
      for (let c = i + 1; c < n; c++) s -= M[i][c] * x[c];
      x[i] = s / M[i][i];
    }
    return x;
  }
  function covariance(X, ddof = 1) {
    const m = colMeans(X),
      d = m.length,
      S = range(d).map(() => Array(d).fill(0));
    for (const r of X)
      for (let i = 0; i < d; i++) for (let j = i; j < d; j++) S[i][j] += (r[i] - m[i]) * (r[j] - m[j]);
    for (let i = 0; i < d; i++) for (let j = i; j < d; j++) S[j][i] = S[i][j] = S[i][j] / (X.length - ddof);
    return S;
  }
  /* Symmetric eigenproblem: Householder tridiagonalisation, then implicit QL iterations.
   Returns eigenvalues in descending order with unit eigenvectors. */
  function eigSym(A) {
    const n = A.length,
      V = A.map(r => [...r]),
      d = Array(n).fill(0),
      e = Array(n).fill(0);
    for (let j = 0; j < n; j++) d[j] = V[n - 1][j];
    for (let i = n - 1; i > 0; i--) {
      let scale = 0,
        h = 0;
      for (let k = 0; k < i; k++) scale += Math.abs(d[k]);
      if (scale === 0) {
        e[i] = d[i - 1];
        for (let j = 0; j < i; j++) {
          d[j] = V[i - 1][j];
          V[i][j] = 0;
          V[j][i] = 0;
        }
      } else {
        for (let k = 0; k < i; k++) {
          d[k] /= scale;
          h += d[k] * d[k];
        }
        let f = d[i - 1],
          g = f > 0 ? -Math.sqrt(h) : Math.sqrt(h);
        e[i] = scale * g;
        h -= f * g;
        d[i - 1] = f - g;
        for (let j = 0; j < i; j++) e[j] = 0;
        for (let j = 0; j < i; j++) {
          f = d[j];
          V[j][i] = f;
          g = e[j] + V[j][j] * f;
          for (let k = j + 1; k <= i - 1; k++) {
            g += V[k][j] * d[k];
            e[k] += V[k][j] * f;
          }
          e[j] = g;
        }
        f = 0;
        for (let j = 0; j < i; j++) {
          e[j] /= h;
          f += e[j] * d[j];
        }
        const hh = f / (h + h);
        for (let j = 0; j < i; j++) e[j] -= hh * d[j];
        for (let j = 0; j < i; j++) {
          f = d[j];
          g = e[j];
          for (let k = j; k <= i - 1; k++) V[k][j] -= f * e[k] + g * d[k];
          d[j] = V[i - 1][j];
          V[i][j] = 0;
        }
      }
      d[i] = h;
    }
    for (let i = 0; i < n - 1; i++) {
      V[n - 1][i] = V[i][i];
      V[i][i] = 1;
      const h = d[i + 1];
      if (h !== 0) {
        for (let k = 0; k <= i; k++) d[k] = V[k][i + 1] / h;
        for (let j = 0; j <= i; j++) {
          let g = 0;
          for (let k = 0; k <= i; k++) g += V[k][i + 1] * V[k][j];
          for (let k = 0; k <= i; k++) V[k][j] -= g * d[k];
        }
      }
      for (let k = 0; k <= i; k++) V[k][i + 1] = 0;
    }
    for (let j = 0; j < n; j++) {
      d[j] = V[n - 1][j];
      V[n - 1][j] = 0;
    }
    V[n - 1][n - 1] = 1;
    e[0] = 0;
    for (let i = 1; i < n; i++) e[i - 1] = e[i];
    e[n - 1] = 0;
    let f = 0,
      tst1 = 0;
    for (let l = 0; l < n; l++) {
      tst1 = Math.max(tst1, Math.abs(d[l]) + Math.abs(e[l]));
      let m = l;
      while (m < n - 1 && Math.abs(e[m]) > 2.2e-16 * tst1) m++;
      if (m > l) {
        let iter = 0;
        do {
          if (++iter > 200) break;
          let g = d[l],
            p = (d[l + 1] - g) / (2 * e[l]),
            r = Math.hypot(p, 1);
          if (p < 0) r = -r;
          d[l] = e[l] / (p + r);
          d[l + 1] = e[l] * (p + r);
          const dl1 = d[l + 1];
          let h = g - d[l];
          for (let i = l + 2; i < n; i++) d[i] -= h;
          f += h;
          p = d[m];
          let c = 1,
            c2 = c,
            c3 = c,
            s = 0,
            s2 = 0;
          const el1 = e[l + 1];
          for (let i = m - 1; i >= l; i--) {
            c3 = c2;
            c2 = c;
            s2 = s;
            g = c * e[i];
            h = c * p;
            r = Math.hypot(p, e[i]);
            e[i + 1] = s * r;
            s = e[i] / r;
            c = p / r;
            p = c * d[i] - s * g;
            d[i + 1] = h + s * (c * g + s * d[i]);
            for (let k = 0; k < n; k++) {
              h = V[k][i + 1];
              V[k][i + 1] = s * V[k][i] + c * h;
              V[k][i] = c * V[k][i] - s * h;
            }
          }
          p = (-s * s2 * c3 * el1 * e[l]) / dl1;
          e[l] = s * p;
          d[l] = c * p;
        } while (Math.abs(e[l]) > 2.2e-16 * tst1);
      }
      d[l] += f;
      e[l] = 0;
    }
    const o = range(n).sort((a, b) => d[b] - d[a]);
    return { values: o.map(i => d[i]), vectors: o.map(i => V.map(r => r[i])) };
  }

  /* ---------- regression ---------- */
  const augment = X => X.map(r => [1, ...r]);
  /* Half mean squared error, the objective used in the lectures. beta[0] is the intercept. */
  const halfMSE = (A, y, beta) => mean(A.map((r, i) => (dot(r, beta) - y[i]) ** 2)) / 2;
  function halfMSEGrad(A, y, beta) {
    const g = beta.map(() => 0);
    A.forEach((r, i) => {
      const e = dot(r, beta) - y[i];
      for (let j = 0; j < g.length; j++) g[j] += (e * r[j]) / A.length;
    });
    return g;
  }
  function gradientDescent(start, grad, loss, eta, steps) {
    let w = [...start];
    const history = [{ w, loss: loss(w) }];
    for (let k = 0; k < steps; k++) {
      const g = grad(w);
      w = w.map((v, j) => v - eta * g[j]);
      const L = loss(w);
      if (!Number.isFinite(L) || L > 1e9) {
        history.diverged = true;
        break;
      }
      history.push({ w, loss: L });
    }
    return history;
  }
  /* Normal equations with an optional ridge penalty; the intercept is not penalised. */
  function leastSquares(X, y, lambda = 0) {
    const A = augment(X),
      d = A[0].length,
      G = range(d).map(() => Array(d).fill(0)),
      b = Array(d).fill(0);
    A.forEach((r, i) => {
      for (let j = 0; j < d; j++) {
        b[j] += r[j] * y[i];
        for (let k = 0; k < d; k++) G[j][k] += r[j] * r[k];
      }
    });
    for (let j = 1; j < d; j++) G[j][j] += lambda;
    return solve(G, b);
  }
  const polyRow = (x, d) => range(d).map(j => (x / 3) ** (j + 1)); // x/3 keeps high powers small
  const polyFit = (xs, ys, d, lambda = 1e-9) =>
    d === 0
      ? [mean(ys)]
      : leastSquares(
          xs.map(x => polyRow(x, d)),
          ys,
          lambda,
        );
  const polyEval = (b, x) => b.reduce((s, c, j) => s + c * (x / 3) ** j, 0);

  /* ---------- logistic regression ---------- */
  const sigmoid = z => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));
  const softplus = z => Math.max(z, 0) + Math.log1p(Math.exp(-Math.abs(z)));
  const crossEntropy = (A, y, beta) =>
    mean(
      A.map((r, i) => {
        const z = dot(r, beta);
        return softplus(z) - y[i] * z;
      }),
    );
  function crossEntropyGrad(A, y, beta) {
    const g = beta.map(() => 0);
    A.forEach((r, i) => {
      const e = sigmoid(dot(r, beta)) - y[i];
      for (let j = 0; j < g.length; j++) g[j] += (e * r[j]) / A.length;
    });
    return g;
  }
  /* Newton's method on  sum(cross-entropy) + |w|^2 / (2C).  Same objective as scikit-learn. */
  function logisticFit(X, y, { C = 1, maxIter = 60, tol = 1e-10 } = {}) {
    const A = augment(X),
      d = A[0].length;
    let b = Array(d).fill(0);
    const obj = b =>
      sum(
        A.map((r, i) => {
          const z = dot(r, b);
          return softplus(z) - y[i] * z;
        }),
      ) +
      dot(b.slice(1), b.slice(1)) / (2 * C);
    let f = obj(b);
    for (let it = 0; it < maxIter; it++) {
      const g = b.map((v, j) => (j ? v / C : 0)),
        H = range(d).map(j => range(d).map(k => (j === k ? (j ? 1 / C : 1e-12) : 0)));
      A.forEach((r, i) => {
        const p = sigmoid(dot(r, b)),
          e = p - y[i],
          s = p * (1 - p);
        for (let j = 0; j < d; j++) {
          g[j] += e * r[j];
          const c = s * r[j];
          if (c) for (let k = 0; k < d; k++) H[j][k] += c * r[k];
        }
      });
      const step = solve(H, g);
      let t = 1,
        nb,
        nf;
      do {
        nb = b.map((v, j) => v - t * step[j]);
        nf = obj(nb);
        t /= 2;
      } while (nf > f + 1e-12 && t > 1e-8);
      const done = norm(step) < tol;
      b = nb;
      f = nf;
      if (done) break;
    }
    return {
      beta: b,
      score: x => b[0] + dot(b.slice(1), x),
      proba(x) {
        return sigmoid(this.score(x));
      },
    };
  }

  /* ---------- k nearest neighbours ---------- */
  function knnFit(X, y, { k = 5, p = 2 } = {}) {
    // Ties in distance go to the earlier training row; a tied vote goes to class 1 at threshold 0.5.
    const neighbours = q =>
      X.map((x, i) => ({ i, d: dist(q, x, p) }))
        .sort((a, b) => a.d - b.d || a.i - b.i)
        .slice(0, k);
    return {
      neighbours,
      proba: q => mean(neighbours(q).map(n => y[n.i])),
      predict: q => mean(neighbours(q).map(n => y[n.i])),
    };
  }

  /* ---------- Gaussian naive Bayes ---------- */
  function naiveBayesFit(X, y, { smoothing = 1e-9, prior = null } = {}) {
    const d = X[0].length,
      eps = smoothing * Math.max(...range(d).map(j => sd(X.map(r => r[j])) ** 2));
    const cls = [0, 1].map(c => {
      const R = X.filter((_, i) => y[i] === c);
      return {
        prior: prior === null ? R.length / X.length : c ? prior : 1 - prior,
        mu: range(d).map(j => mean(R.map(r => r[j]))),
        v: range(d).map(j => sd(R.map(r => r[j])) ** 2 + eps),
      };
    });
    const logLik = (x, c, j) =>
      -0.5 * (Math.log(2 * Math.PI * cls[c].v[j]) + (x[j] - cls[c].mu[j]) ** 2 / cls[c].v[j]);
    const joint = (x, c) => Math.log(cls[c].prior) + sum(range(d).map(j => logLik(x, c, j)));
    return {
      cls,
      logLik,
      joint,
      score: x => joint(x, 1) - joint(x, 0),
      proba(x) {
        return sigmoid(this.score(x));
      },
    };
  }

  /* ---------- text: words, then multinomial naive Bayes ---------- */
  function tokenise(text) {
    // each piece keeps its place in the message, so the page can colour it
    const out = [],
      re = /(?:https?:\/\/|www\.)\S+|&\w+;|[£$€]|\d[\d -]{4,}\d|\d+|[a-z]+(?:'[a-z]+)*/gi,
      s = text.replace(/’/g, "'");
    let m;
    while ((m = re.exec(s))) {
      const w = m[0].toLowerCase();
      if (w[0] === '&') continue;
      out.push({
        at: m.index,
        end: m.index + w.length,
        word: /^(http|www\.)/.test(w)
          ? '<link>'
          : /[£$€]/.test(w)
            ? '<money>'
            : /^\d/.test(w)
              ? w.replace(/\D/g, '').length > 4
                ? '<long-number>'
                : '<number>'
              : w,
      });
    }
    return out;
  }
  /* Multinomial naive Bayes: one number per word, the log of how much more often it appears in class 1. */
  function textFit(docs, y, V, alpha = 1) {
    // docs: lists of word numbers below V
    const n = [0, 1].map(() => new Float64Array(V)),
      T = [0, 0],
      N = [0, 0];
    docs.forEach((d, i) => {
      const c = y[i];
      N[c]++;
      for (const w of d) {
        n[c][w]++;
        T[c]++;
      }
    });
    const bias = Math.log(N[1] / N[0]),
      w = Float64Array.from(
        { length: V },
        (_, j) =>
          Math.log((n[1][j] + alpha) / (T[1] + alpha * V)) - Math.log((n[0][j] + alpha) / (T[0] + alpha * V)),
      );
    const score = d => {
      let s = bias;
      for (const j of d) s += w[j];
      return s;
    };
    return { bias, w, n, score, proba: d => sigmoid(score(d)) };
  }

  /* ---------- support vector machine, solved in the dual by SMO ---------- */
  const kernels = {
    linear: () => dot,
    rbf: g => (a, b) => {
      let s = 0;
      for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
      return Math.exp(-g * s);
    },
  };
  /* Sequential minimal optimisation: take the two multipliers that break the conditions most, solve for them exactly, repeat. */
  function svmFit(
    X,
    y01,
    { C = 1, kernel = 'linear', gamma = 1, tol = 1e-3, maxIter = 20000, record = 0 } = {},
  ) {
    const n = X.length,
      y = y01.map(v => (v ? 1 : -1)),
      K = kernels[kernel](gamma),
      Q = X.map((a, i) => X.map((b, j) => y[i] * y[j] * K(a, b)));
    const a = Array(n).fill(0),
      G = Array(n).fill(-1),
      history = [];
    let it = 0,
      b = 0;
    for (; it < maxIter; it++) {
      // Choose the pair that violates the KKT conditions the most.
      let i = -1,
        j = -1,
        up = -Infinity,
        low = Infinity;
      for (let t = 0; t < n; t++) {
        const v = -y[t] * G[t];
        if ((y[t] > 0 ? a[t] < C : a[t] > 0) && v > up) {
          up = v;
          i = t;
        }
        if ((y[t] > 0 ? a[t] > 0 : a[t] < C) && v < low) {
          low = v;
          j = t;
        }
      }
      b = (up + low) / 2;
      if (record && it % record === 0) history.push({ a: [...a], b, gap: up - low });
      if (i < 0 || j < 0 || up - low < tol) break;
      // Move along the direction that keeps sum(alpha * y) = 0, then clip to the box [0, C].
      const curve = Math.max(Q[i][i] + Q[j][j] - 2 * y[i] * y[j] * Q[i][j], 1e-12);
      let t = (up - low) / curve;
      t = Math.min(t, y[i] > 0 ? C - a[i] : a[i], y[j] > 0 ? a[j] : C - a[j]);
      const di = y[i] * t,
        dj = -y[j] * t;
      a[i] += di;
      a[j] += dj;
      for (const k of [i, j]) {
        if (a[k] < 1e-12) a[k] = 0;
        if (a[k] > C - 1e-12) a[k] = C;
      }
      for (let k = 0; k < n; k++) G[k] += Q[k][i] * di + Q[k][j] * dj;
    }
    // b from the free support vectors, as in LIBSVM
    const free = range(n).filter(t => a[t] > 0 && a[t] < C);
    if (free.length) b = mean(free.map(t => -y[t] * G[t]));
    if (record) history.push({ a: [...a], b, gap: 0 });
    const model = (a, b) => {
      const sv = range(n).filter(t => a[t] > 0);
      return x => {
        let s = b;
        for (const t of sv) s += a[t] * y[t] * K(X[t], x);
        return s;
      };
    };
    const score = model(a, b),
      w = kernel === 'linear' ? X[0].map((_, j) => sum(X.map((r, t) => a[t] * y[t] * r[j]))) : null;
    return {
      alpha: a,
      b,
      w,
      score,
      at: h => model(h.a, h.b),
      history,
      iterations: it,
      support: range(n).filter(t => a[t] > 1e-9),
      proba: x => sigmoid(score(x)),
    };
  }

  /* ---------- decision tree and random forest ---------- */
  const impurity = {
    mse: m => -m * m,
    /* the mean of y² is the same before and after a cut, so it cancels in the gain */ gini: p =>
      2 * p * (1 - p),
    entropy: p => (p > 0 ? -p * Math.log2(p) : 0) + (p < 1 ? -(1 - p) * Math.log2(1 - p) : 0),
  };
  /* Grows a tree greedily: try every cut of every feature and keep the one that lowers the impurity most. */
  function treeFit(
    X,
    y,
    {
      depth = 3,
      minLeaf = 1,
      criterion = 'gini',
      features = null,
      random = null,
      onScan = null,
      onSplit = null,
      idx = null,
    } = {},
  ) {
    const I = impurity[criterion],
      d = X[0].length;
    let count = 0;
    const grow = (rows, level, box) => {
      const ones = rows.reduce((s, i) => s + y[i], 0),
        n = rows.length,
        p = ones / n,
        node = { id: count++, n, p, level, box, impurity: I(p) };
      if (level >= depth || n < 2 * minLeaf || p === 0 || p === 1) return node;
      const cand = features && features < d ? shuffle(range(d), random).slice(0, features) : range(d);
      let best = null;
      for (const j of cand) {
        const o = [...rows].sort((a, b) => X[a][j] - X[b][j]);
        let left = 0;
        const scan = [];
        for (let k = 1; k < n; k++) {
          left += y[o[k - 1]];
          const lo = X[o[k - 1]][j],
            hi = X[o[k]][j];
          if (lo === hi || k < minLeaf || n - k < minLeaf) continue;
          const gain = node.impurity - (k / n) * I(left / k) - ((n - k) / n) * I((ones - left) / (n - k)),
            s = (lo + hi) / 2;
          if (onScan) scan.push({ s, gain });
          if (!best || gain > best.gain + 1e-12) best = { j, s, gain };
        }
        if (onScan) onScan({ node, j, scan });
      }
      if (!best || best.gain <= 1e-12) return node;
      Object.assign(node, best);
      const bl = box && box.map(b => [...b]),
        br = box && box.map(b => [...b]);
      if (box) {
        bl[best.j][1] = best.s;
        br[best.j][0] = best.s;
      }
      if (onSplit) onSplit(node);
      node.L = grow(
        rows.filter(i => X[i][best.j] <= best.s),
        level + 1,
        bl,
      );
      node.R = grow(
        rows.filter(i => X[i][best.j] > best.s),
        level + 1,
        br,
      );
      return node;
    };
    const root = grow(
      idx || range(X.length),
      0,
      d === 2
        ? [
            [-Infinity, Infinity],
            [-Infinity, Infinity],
          ]
        : null,
    );
    const leaf = x => {
      let t = root;
      while (t.L) t = x[t.j] <= t.s ? t.L : t.R;
      return t;
    };
    return { root, leaf, proba: x => leaf(x).p };
  }
  /* Many trees, each on rows drawn with replacement and with a random choice of features at every cut. */
  function forestFit(
    X,
    y,
    {
      trees = 100,
      depth = 8,
      minLeaf = 1,
      features = Math.max(1, Math.floor(Math.sqrt(X[0].length))),
      seed = 1,
      criterion = 'gini',
    } = {},
  ) {
    const n = X.length,
      r = rng(seed),
      T = [],
      bags = [],
      votes = Array(n).fill(0),
      seen = Array(n).fill(0),
      oob = [];
    for (let b = 0; b < trees; b++) {
      const idx = range(n).map(() => Math.floor(r() * n)),
        times = Array(n).fill(0);
      idx.forEach(i => times[i]++);
      const t = treeFit(X, y, { depth, minLeaf, features, random: r, criterion, idx });
      T.push(t);
      bags.push(times);
      for (let i = 0; i < n; i++)
        if (!times[i]) {
          votes[i] += t.proba(X[i]);
          seen[i]++;
        }
      const have = range(n).filter(i => seen[i]);
      oob.push(have.length ? mean(have.map(i => +(votes[i] / seen[i] >= 0.5 !== !!y[i]))) : NaN);
    }
    return {
      trees: T,
      bags,
      oob,
      proba: (x, B = trees) => {
        let s = 0;
        for (let b = 0; b < B; b++) s += T[b].proba(x);
        return s / B;
      },
    };
  }

  /* ---------- PCA and manifold learning ---------- */
  function pcaFit(X) {
    const mu = colMeans(X),
      E = eigSym(covariance(X)),
      values = E.values.map(v => Math.max(0, v)),
      total = sum(values) || 1;
    const project = (x, q) =>
      E.vectors.slice(0, q).map(v =>
        dot(
          v,
          x.map((a, j) => a - mu[j]),
        ),
      );
    return {
      mu,
      values,
      vectors: E.vectors,
      ratio: values.map(v => v / total),
      project,
      reconstruct: (x, q) => {
        const z = project(x, q),
          o = [...mu];
        z.forEach((c, k) =>
          E.vectors[k].forEach((v, j) => {
            o[j] += c * v;
          }),
        );
        return o;
      },
    };
  }
  const pairwise = X => X.map(a => X.map(b => dist(a, b)));
  /* Joins every point to its k nearest neighbours. */
  function neighbourGraph(D, k) {
    const n = D.length,
      near = D.map((r, i) =>
        range(n)
          .filter(j => j !== i)
          .sort((a, b) => r[a] - r[b])
          .slice(0, k),
      ),
      adj = range(n).map(() => new Map());
    near.forEach((l, i) =>
      l.forEach(j => {
        adj[i].set(j, D[i][j]);
        adj[j].set(i, D[i][j]);
      }),
    );
    return { near, adj };
  }
  /* Shortest paths from point s along the edges of a graph. */
  function dijkstra(adj, s) {
    const n = adj.length,
      d = Array(n).fill(Infinity),
      prev = Array(n).fill(-1),
      done = Array(n).fill(false);
    d[s] = 0;
    for (;;) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!done[i] && d[i] < Infinity && (u < 0 || d[i] < d[u])) u = i;
      if (u < 0) return { d, prev };
      done[u] = true;
      for (const [v, w] of adj[u])
        if (d[u] + w < d[v]) {
          d[v] = d[u] + w;
          prev[v] = u;
        }
    }
  }
  function classicalMDS(D, q = 2) {
    // double centring turns squared distances into inner products
    const n = D.length,
      S = D.map(r => r.map(v => v * v)),
      m = S.map(mean),
      g = mean(m),
      E = eigSym(S.map((r, i) => r.map((v, j) => -0.5 * (v - m[i] - m[j] + g))));
    return range(n).map(i => range(q).map(k => E.vectors[k][i] * Math.sqrt(Math.max(0, E.values[k]))));
  }
  function isomap(X, k) {
    const { adj } = neighbourGraph(pairwise(X), k),
      G = range(X.length).map(i => dijkstra(adj, i).d);
    if (G.some(r => r.some(v => v === Infinity)))
      throw new Error('The neighbour graph is in separate pieces. Use more neighbours.');
    return { Z: classicalMDS(G), G, adj };
  }
  /* Locally linear embedding: describe each point by its neighbours, then keep those descriptions in fewer dimensions. */
  function lle(X, k, reg = 1e-3) {
    const n = X.length,
      { near, adj } = neighbourGraph(pairwise(X), k),
      R = range(n).map(i => range(n).map(j => +(i === j)));
    for (let i = 0; i < n; i++) {
      // weights that rebuild each point from its neighbours
      const Z = near[i].map(j => X[j].map((v, h) => v - X[i][h])),
        C = Z.map(a => Z.map(b => dot(a, b))),
        tr = sum(C.map((r, j) => r[j]));
      C.forEach((r, j) => {
        r[j] += reg * (tr || 1);
      });
      const w = solve(C, Array(k).fill(1)),
        s = sum(w);
      near[i].forEach((j, h) => {
        R[i][j] -= w[h] / s;
      });
    }
    const M = range(n).map(() => Array(n).fill(0));
    for (const r of R)
      for (let i = 0; i < n; i++) if (r[i]) for (let j = 0; j < n; j++) M[i][j] += r[i] * r[j];
    const E = eigSym(M);
    return { Z: range(n).map(i => [E.vectors[n - 2][i], E.vectors[n - 3][i]]), adj };
  }

  /* ---------- k-means ---------- */
  const inertia = (X, C, lab) => sum(X.map((x, i) => dist(x, C[lab[i]]) ** 2));
  const nearest = (C, x) => {
    let b = 0,
      bd = Infinity;
    C.forEach((c, j) => {
      const d = dist(c, x);
      if (d < bd) {
        bd = d;
        b = j;
      }
    });
    return b;
  };
  /* Starting centroids: random points, k-means++ (far apart), or a deliberately bad start. */
  function kmeansInit(X, k, how, r) {
    if (how === 'bad start')
      return range(k).map(j =>
        X.reduce((a, x) => (x[0] + x[1] < a[0] + a[1] ? x : a)).map(v => v + 0.12 * j),
      ); // all in one corner
    if (how === 'random')
      return shuffle(range(X.length), r)
        .slice(0, k)
        .map(i => [...X[i]]);
    const C = [[...X[Math.floor(r() * X.length)]]]; // k-means++: far points are likelier
    while (C.length < k) {
      const w = X.map(x => Math.min(...C.map(c => dist(c, x) ** 2)));
      let t = r() * sum(w),
        i = 0;
      while (i < X.length - 1 && (t -= w[i]) > 0) i++;
      C.push([...X[i]]);
    }
    return C;
  }
  /* Alternates two steps until nothing changes: assign points to the nearest centroid, move centroids to the mean. */
  function kmeansFit(X, k, { init = 'k-means++', seed = 1, centroids = null, maxIter = 100 } = {}) {
    let C = centroids ? centroids.map(c => [...c]) : kmeansInit(X, k, init, rng(seed)),
      lab = X.map(x => nearest(C, x));
    const history = [{ phase: 'assign', C, lab, J: inertia(X, C, lab) }];
    for (let it = 0; it < maxIter; it++) {
      C = C.map((c, j) => {
        const R = X.filter((_, i) => lab[i] === j);
        return R.length ? colMeans(R) : c;
      }); // an empty cluster keeps its centroid
      history.push({ phase: 'update', C, lab, J: inertia(X, C, lab) });
      const nl = X.map(x => nearest(C, x)),
        same = nl.every((v, i) => v === lab[i]);
      lab = nl;
      if (same) break;
      history.push({ phase: 'assign', C, lab, J: inertia(X, C, lab) });
    }
    return { C, labels: lab, J: inertia(X, C, lab), history };
  }
  /* For each point, how much nearer its own cluster is than the next one; then the average. */
  function silhouette(X, lab) {
    const k = Math.max(...lab) + 1;
    return mean(
      X.map((x, i) => {
        const s = Array(k).fill(0),
          n = Array(k).fill(0);
        X.forEach((z, j) => {
          if (j !== i) {
            s[lab[j]] += dist(x, z);
            n[lab[j]]++;
          }
        });
        if (!n[lab[i]]) return 0; // a cluster of one scores zero by convention
        const a = s[lab[i]] / n[lab[i]],
          b = Math.min(
            ...range(k)
              .filter(j => j !== lab[i] && n[j])
              .map(j => s[j] / n[j]),
          );
        return Number.isFinite(b) && Math.max(a, b) > 0 ? (b - a) / Math.max(a, b) : 0;
      }),
    );
  }

  /* ---------- optimisers ---------- */
  const optimisers = {
    GD: (g, s, h) => g.map(v => h.eta * v),
    Momentum: (g, s, h) => {
      s.v = g.map((x, i) => h.beta * (s.v ? s.v[i] : 0) + x);
      return s.v.map(v => h.eta * v);
    },
    Nesterov: (g, s, h, w, grad) => {
      const v = s.v || [0, 0],
        ahead = grad(w.map((x, i) => x - h.eta * h.beta * v[i]));
      s.v = ahead.map((x, i) => h.beta * v[i] + x);
      return s.v.map(x => h.eta * x);
    },
    RMSProp: (g, s, h) => {
      s.s = g.map((x, i) => 0.9 * (s.s ? s.s[i] : 0) + 0.1 * x * x);
      return g.map((x, i) => (h.alpha * x) / (Math.sqrt(s.s[i]) + 1e-8));
    },
    Adam: (g, s, h) => {
      s.t = (s.t || 0) + 1;
      s.m = g.map((x, i) => h.beta * (s.m ? s.m[i] : 0) + (1 - h.beta) * x);
      s.s = g.map((x, i) => 0.999 * (s.s ? s.s[i] : 0) + 0.001 * x * x);
      return g.map(
        (_, i) =>
          (h.alpha * (s.m[i] / (1 - h.beta ** s.t))) / (Math.sqrt(s.s[i] / (1 - 0.999 ** s.t)) + 1e-8),
      );
    },
  };
  function optimise(name, grad, start, h, steps) {
    let w = [...start];
    const s = {},
      path = [w];
    for (let k = 0; k < steps; k++) {
      const d = optimisers[name](grad(w), s, h, w, grad);
      w = w.map((v, i) => v - d[i]);
      if (!w.every(v => Math.abs(v) < 1e4)) break;
      path.push(w);
    }
    return path;
  }

  /* ---------- evaluation ---------- */
  function confusion(y, s, t = 0.5) {
    const c = { tp: 0, fp: 0, fn: 0, tn: 0 };
    y.forEach((v, i) => {
      c[s[i] >= t ? (v ? 'tp' : 'fp') : v ? 'fn' : 'tn']++;
    });
    return c;
  }
  function scores({ tp, fp, fn, tn }) {
    // a ratio with a zero denominator is reported as null, never as a number
    const div = (a, b) => (b ? a / b : null);
    return {
      accuracy: div(tp + tn, tp + fp + fn + tn),
      precision: div(tp, tp + fp),
      recall: div(tp, tp + fn),
      f1: div(2 * tp, 2 * tp + fp + fn),
      fpr: div(fp, fp + tn),
    };
  }
  function rankCurve(y, s) {
    // one point per distinct score, from strictest to loosest threshold
    const o = range(y.length).sort((a, b) => s[b] - s[a]),
      P = sum(y),
      N = y.length - P,
      pts = [{ t: Infinity, tpr: 0, fpr: 0, precision: 1, recall: 0 }];
    let tp = 0,
      fp = 0;
    o.forEach((i, k) => {
      y[i] ? tp++ : fp++;
      if (k === o.length - 1 || s[o[k + 1]] !== s[i])
        pts.push({ t: s[i], tpr: tp / P, fpr: fp / N, precision: tp / (tp + fp), recall: tp / P });
    });
    return pts;
  }
  const rocAuc = (y, s) => {
    const c = rankCurve(y, s);
    let a = 0;
    for (let i = 1; i < c.length; i++) a += ((c[i].fpr - c[i - 1].fpr) * (c[i].tpr + c[i - 1].tpr)) / 2;
    return a;
  };
  const averagePrecision = (y, s) => {
    const c = rankCurve(y, s);
    let a = 0;
    for (let i = 1; i < c.length; i++) a += (c[i].recall - c[i - 1].recall) * c[i].precision;
    return a;
  };
  /* Splits the rows at random but keeps the share of each class equal in every part. */
  function stratifiedSplit(y, parts, seed) {
    const r = rng(seed),
      out = parts.map(() => []);
    for (const c of [...new Set(y)].sort()) {
      const I = shuffle(
        range(y.length).filter(i => y[i] === c),
        r,
      );
      let at = 0,
        cum = 0;
      parts.forEach((p, j) => {
        cum += p;
        const end = j === parts.length - 1 ? I.length : Math.round(cum * I.length);
        out[j].push(...I.slice(at, end));
        at = end;
      });
    }
    return out.map(a => a.sort((x, z) => x - z));
  }
  const stratifiedFolds = (y, k, seed) => stratifiedSplit(y, Array(k).fill(1 / k), seed);

  /* ---------- preprocessing: everything is learned from the training rows ---------- */
  const prepRow = (plan, r) =>
    plan.flatMap(c => {
      const v = r[c.name],
        miss = v === null || v === undefined || v === '';
      return c.type === 'number'
        ? [((miss ? c.mean : +v) - c.mean) / c.sd]
        : c.levels.map(l => +(!miss && String(v) === l));
    });
  /* Learns means, scales and categories from training rows only. */
  function prepFit(rows, cols) {
    // cols: [{name, type: 'number' | 'category'}]
    const plan = cols.map(c => {
      const v = rows.map(r => r[c.name]).filter(x => x !== null && x !== undefined && x !== '');
      if (c.type === 'number') {
        const n = v.map(Number),
          m = n.length ? mean(n) : 0,
          all = rows.map(r =>
            r[c.name] === null || r[c.name] === '' || r[c.name] === undefined ? m : +r[c.name],
          );
        return { ...c, mean: m, sd: sd(all) || 1 };
      }
      const levels = [...new Set(v.map(String))].sort();
      return { ...c, levels: levels.length === 2 ? [levels[1]] : levels, seen: levels };
    });
    const names = plan.flatMap(c =>
      c.type === 'number'
        ? [{ col: c.name, label: c.name }]
        : c.levels.map(l => ({ col: c.name, label: c.name + ' = ' + l })),
    );
    const row = r => prepRow(plan, r);
    return { plan, names, row, transform: R => R.map(row) };
  }

  /* ---------- image features and detection ---------- */
  function hog(img, w, h, { cell = 4, bins = 8 } = {}) {
    // histogram of oriented gradients with one global normalisation per block of cells
    const cx = w / cell,
      cy = h / cell,
      H = new Float64Array(cx * cy * bins),
      at = (x, y) => img[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const gx = (at(x + 1, y) - at(x - 1, y)) / 2,
          gy = (at(x, y + 1) - at(x, y - 1)) / 2,
          m = Math.hypot(gx, gy);
        if (!m) continue;
        const b = Math.floor((((Math.atan2(gy, gx) + Math.PI) % Math.PI) / Math.PI) * bins) % bins;
        H[(Math.floor(y / cell) * cx + Math.floor(x / cell)) * bins + b] += m;
      }
    let s = 0;
    for (const v of H) s += v * v;
    s = Math.sqrt(s) + 0.05;
    return Array.from(H, v => v / s);
  }
  function iou(a, b) {
    const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x),
      h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (w <= 0 || h <= 0) return 0;
    return (w * h) / (a.w * a.h + b.w * b.h - w * h);
  }
  function nms(boxes, limit) {
    const keep = [];
    for (const b of [...boxes].sort((p, q) => q.s - p.s)) {
      const by = keep.find(k => iou(k, b) > limit);
      if (!by) keep.push(b);
    }
    return keep;
  }

  return {
    rng,
    gauss,
    shuffle,
    range,
    sum,
    mean,
    sd,
    dot,
    norm,
    transpose,
    matvec,
    colMeans,
    dist,
    solve,
    covariance,
    eigSym,
    augment,
    halfMSE,
    halfMSEGrad,
    gradientDescent,
    leastSquares,
    polyRow,
    polyFit,
    polyEval,
    sigmoid,
    softplus,
    crossEntropy,
    crossEntropyGrad,
    logisticFit,
    knnFit,
    naiveBayesFit,
    tokenise,
    textFit,
    kernels,
    svmFit,
    impurity,
    treeFit,
    forestFit,
    pcaFit,
    pairwise,
    neighbourGraph,
    dijkstra,
    classicalMDS,
    isomap,
    lle,
    inertia,
    nearest,
    kmeansInit,
    kmeansFit,
    silhouette,
    optimisers,
    optimise,
    confusion,
    scores,
    rankCurve,
    rocAuc,
    averagePrecision,
    stratifiedSplit,
    stratifiedFolds,
    prepFit,
    prepRow,
    hog,
    iou,
    nms,
  };
})();
if (typeof module !== 'undefined') module.exports = ML;
