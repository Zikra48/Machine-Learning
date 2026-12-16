/* The comparison workbench: every model meets the same folds of the same rows. Runs in a Web Worker when possible. */
const Bench = (() => {
  const { range, mean, sum } = ML,
    pick = (a, I) => I.map(i => a[i]);
  const scaler = X => {
    const m = ML.colMeans(X),
      s = X[0].map((_, j) => ML.sd(X.map(r => r[j])) || 1);
    return x => x.map((v, j) => (v - m[j]) / s[j]);
  };
  const regression = (y, p) => {
    const m = mean(y),
      e = y.map((v, i) => v - p[i]);
    return {
      mae: mean(e.map(Math.abs)),
      rmse: Math.sqrt(mean(e.map(v => v * v))),
      r2: 1 - sum(e.map(v => v * v)) / sum(y.map(v => (v - m) ** 2)),
    };
  };
  const binary = (y, s, t) => {
    const q = ML.scores(ML.confusion(y, s, t));
    return { f1: q.f1 ?? 0, precision: q.precision ?? 0, recall: q.recall, ap: ML.averagePrecision(y, s) };
  };
  const onTop = (D, V, n) => {
    // the n words whose document frequency differs most between the classes, chosen on training rows only
    const c = [new Float64Array(V), new Float64Array(V)],
      N = [0, 0];
    D.X.forEach((d, i) => {
      N[D.y[i]]++;
      new Set(d).forEach(w => c[D.y[i]][w]++);
    });
    return range(V)
      .sort((a, b) => Math.abs(c[1][b] / N[1] - c[0][b] / N[0]) - Math.abs(c[1][a] / N[1] - c[0][a] / N[0]))
      .slice(0, n);
  };
  const TASKS = {
    houses: {
      score: regression,
      main: 'mae',
      low: true,
      models: [
        {
          name: 'Always the average price',
          fit: (X, y) => {
            const m = mean(y);
            return () => m;
          },
        },
        {
          name: 'Linear regression',
          fit: (X, y) => {
            const s = scaler(X),
              b = ML.leastSquares(X.map(s), y);
            return x => b[0] + ML.dot(b.slice(1), s(x));
          },
        },
        {
          name: 'k nearest neighbours, k = 10',
          fit: (X, y) => {
            const s = scaler(X),
              m = ML.knnFit(X.map(s), y, { k: 10 });
            return x => m.predict(s(x));
          },
        },
        {
          name: 'Regression tree, depth 4',
          fit: (X, y) => {
            const m = ML.treeFit(X, y, { depth: 4, minLeaf: 5, criterion: 'mse' });
            return x => m.proba(x);
          },
        },
        {
          name: 'Random forest, 100 trees',
          fit: (X, y) => {
            const m = ML.forestFit(X, y, {
              trees: 100,
              depth: 10,
              minLeaf: 2,
              features: 2,
              criterion: 'mse',
              seed: 461,
            });
            return x => m.proba(x);
          },
        },
      ],
    },
    spam: {
      score: (y, s, m) => binary(y, s, m.t ?? 0.5),
      main: 'f1',
      models: [
        { name: 'Never flag anything', fit: () => () => 0 },
        {
          name: 'Hand-written rule, no learning',
          fit: (X, y, o) => {
            const W = new Set(o.rule);
            return d => +d.some(w => W.has(w));
          },
        },
        {
          name: 'Multinomial naive Bayes, all words',
          fit: (X, y, o) => {
            const m = ML.textFit(X, y, o.V);
            return d => m.proba(d);
          },
        },
        {
          name: 'Logistic regression, 120 words',
          fit: (X, y, o) => {
            const T = onTop({ X, y }, o.V, 120),
              at = new Map(T.map((w, i) => [w, i])),
              row = d => {
                const r = Array(120).fill(0);
                for (const w of d) if (at.has(w)) r[at.get(w)] = 1;
                return r;
              },
              m = ML.logisticFit(X.map(row), y, { maxIter: 10, tol: 1e-4 });
            return d => m.proba(row(d));
          },
        },
      ],
    },
    digits: {
      score: (y, p) => ({
        accuracy: mean(y.map((v, i) => +(v === p[i]))),
        worst: Math.min(
          ...range(10).map(c => {
            const I = range(y.length).filter(i => y[i] === c);
            return I.length ? mean(I.map(i => +(p[i] === c))) : 1;
          }),
        ),
      }),
      main: 'accuracy',
      models: [
        {
          name: 'Always the most common digit',
          fit: (X, y) => {
            const c = range(10).map(k => y.filter(v => v === k).length),
              b = c.indexOf(Math.max(...c));
            return () => b;
          },
        },
        {
          name: 'Nearest average digit',
          fit: (X, y) => {
            const C = range(10).map(c => ML.colMeans(X.filter((_, i) => y[i] === c)));
            return x => ML.nearest(C, x);
          },
        },
        { name: 'k nearest neighbours, k = 5', fit: vote(5) },
        {
          name: 'Nearest neighbours after PCA, 12 numbers',
          fit: (X, y) => {
            const P = ML.pcaFit(X),
              f = vote(5)(
                X.map(x => P.project(x, 12)),
                y,
              );
            return x => f(P.project(x, 12));
          },
        },
        {
          name: 'Logistic regression, one per digit',
          fit: (X, y) => {
            const Z = X.map(x => x.map(v => v / 16)),
              M = range(10).map(c =>
                ML.logisticFit(
                  Z,
                  y.map(v => +(v === c)),
                  { maxIter: 8, tol: 1e-3 },
                ),
              );
            return x => {
              const z = x.map(v => v / 16),
                s = M.map(m => m.score(z));
              return s.indexOf(Math.max(...s));
            };
          },
        },
      ],
    },
  };
  /* k nearest neighbours for many classes: keeps only the k closest rows while it looks through all of them. */
  function vote(k) {
    return (X, y) => {
      const n = X.length,
        d = X[0].length;
      return q => {
        const best = [];
        for (let i = 0; i < n; i++) {
          let s = 0;
          const x = X[i];
          for (let j = 0; j < d; j++) s += (x[j] - q[j]) ** 2;
          if (best.length < k || s < best.at(-1)[0]) {
            let p = best.length;
            while (p && best[p - 1][0] > s) p--;
            best.splice(p, 0, [s, y[i]]);
            if (best.length > k) best.pop();
          }
        }
        const c = {};
        let top = best[0][1];
        for (const [, v] of best) {
          c[v] = (c[v] || 0) + 1;
          if (c[v] > c[top]) top = v;
        }
        return top;
      };
    };
  }
  /* Runs every model of a task on the same folds and returns the score of each model in each fold. */
  function run({ task, X, y, folds = 5, share = 1, seed = 461, extra = {} }, progress = () => {}) {
    const T = TASKS[task],
      flat = task === 'houses' ? y.map(() => 0) : y,
      keep = share < 1 ? ML.stratifiedSplit(flat, [share, 1 - share], seed)[0] : range(y.length),
      F = ML.stratifiedFolds(pick(flat, keep), folds, seed).map(f => pick(keep, f));
    return {
      n: keep.length,
      main: T.main,
      low: !!T.low,
      models: T.models.map((m, i) => {
        let fit = 0,
          use = 0;
        const per = F.map((V, k) => {
          progress(m.name, (i + k / folds) / T.models.length);
          const tr = F.filter((_, j) => j !== k).flat(),
            t0 = performance.now(),
            f = m.fit(pick(X, tr), pick(y, tr), extra),
            t1 = performance.now(),
            p = V.map(v => f(X[v]));
          fit += t1 - t0;
          use += (performance.now() - t1) / V.length;
          return T.score(pick(y, V), p, m);
        });
        return { name: m.name, per, fit: fit / folds, use: use / folds };
      }),
    };
  }
  /* The house price tool: both models, and their errors on homes left out of training. Returns plain numbers, so a worker can send it. */
  function homes({ X, y }) {
    const Z = X.map(scaler(X)),
      fits = {
        forest: I => ({
          trees: ML.forestFit(pick(X, I), pick(y, I), {
            trees: 100,
            depth: 10,
            minLeaf: 2,
            features: 2,
            criterion: 'mse',
            seed: 461,
          }).trees.map(t => t.root),
        }),
        linear: I => ({ beta: ML.leastSquares(pick(Z, I), pick(y, I)) }),
      },
      F = ML.stratifiedFolds(
        y.map(() => 0),
        5,
        461,
      ),
      out = {};
    for (const k in fits) {
      const p = [];
      F.forEach((V, f) => {
        const m = fits[k](F.filter((_, j) => j !== f).flat());
        V.forEach(v => {
          p[v] = homePrice(m, X[v], Z[v]);
        });
      });
      const e = y.map((v, i) => v - p[i]).sort((a, b) => a - b),
        q = t => e[Math.floor(t * e.length)];
      out[k] = { ...fits[k](range(y.length)), lo: q(0.1), hi: q(0.9), ...regression(y, p) };
    }
    return out;
  }
  const homePrice = (m, x, z) =>
    m.beta
      ? m.beta[0] + ML.dot(m.beta.slice(1), z)
      : mean(
          m.trees.map(t => {
            while (t.L) t = x[t.j] <= t.s ? t.L : t.R;
            return t.p;
          }),
        );
  return { run, homes, homePrice, TASKS, vote, scaler, regression };
})();
if (typeof module !== 'undefined') module.exports = Bench;
