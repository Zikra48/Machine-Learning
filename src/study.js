/* The held-out study behind the early-warning project.
   It uses the same algorithms as the experiments and runs in a Web Worker when the browser allows it. */
const Study = (() => {
  let kept = null;
  const MODELS = [
    {
      id: 'base',
      name: 'Always predict the majority',
      grid: [{}],
      fit: (X, y) => {
        const p = ML.mean(y);
        return () => p;
      },
    },
    {
      id: 'logit',
      name: 'Logistic regression',
      grid: [0.01, 0.1, 1].map(C => ({ C })),
      fit: (X, y, h) => {
        const m = ML.logisticFit(X, y, h);
        kept && (kept.lastBeta = m.beta);
        return x => m.proba(x);
      },
    },
    {
      id: 'knn',
      name: 'k nearest neighbours',
      grid: [5, 15, 31].map(k => ({ k })),
      fit: (X, y, h) => {
        const m = ML.knnFit(X, y, h);
        return x => m.proba(x);
      },
    },
    {
      id: 'nb',
      name: 'Gaussian naive Bayes',
      grid: [1e-9, 1e-2].map(smoothing => ({ smoothing })),
      fit: (X, y, h) => {
        const m = ML.naiveBayesFit(X, y, h);
        return x => m.proba(x);
      },
    },
    {
      id: 'svm',
      name: 'Linear SVM',
      grid: [0.01, 0.1, 1].map(C => ({ C })),
      fit: (X, y, h) => {
        const m = ML.svmFit(X, y, h);
        return x => m.proba(x);
      },
    },
    {
      id: 'tree',
      name: 'Decision tree',
      grid: [2, 3, 4, 6].map(depth => ({ depth, minLeaf: 5 })),
      fit: (X, y, h) => {
        const m = ML.treeFit(X, y, h);
        return x => m.proba(x);
      },
    },
    {
      id: 'forest',
      name: 'Random forest',
      grid: [4, 8].map(depth => ({ depth, trees: 100, seed: 461 })),
      fit: (X, y, h) => {
        const m = ML.forestFit(X, y, h);
        return x => m.proba(x);
      },
    },
  ];
  const pick = (a, I) => I.map(i => a[i]);
  function crossValidate(rows, y, cols, model, h, k, seed) {
    const folds = ML.stratifiedFolds(y, k, seed),
      res = folds.map((V, f) => {
        const T = folds.filter((_, g) => g !== f).flat(),
          P = ML.prepFit(pick(rows, T), cols),
          s = model.fit(P.transform(pick(rows, T)), pick(y, T), h),
          S = P.transform(pick(rows, V)).map(s),
          yv = pick(y, V);
        return { auc: ML.rocAuc(yv, S), ap: ML.averagePrecision(yv, S) };
      });
    const m = k => ({ mean: ML.mean(res.map(r => r[k])), sd: ML.sd(res.map(r => r[k])) });
    return { auc: m('auc'), ap: m('ap') };
  }
  /* The whole project: split, prepare, tune seven models on validation rows, cross-validate, keep the test set sealed. */
  function fit({ rows, y, cols, seed = 461, stages = [] }, progress = () => {}) {
    const [tr, va, te] = ML.stratifiedSplit(y, [0.6, 0.2, 0.2], seed),
      R = pick(rows, tr),
      yt = pick(y, tr),
      yv = pick(y, va),
      P = ML.prepFit(R, cols),
      X = P.transform(R),
      V = P.transform(pick(rows, va));
    kept = { rows, y, te, P, models: {}, lastBeta: null };
    const models = MODELS.map((m, i) => {
      progress(m.name, i / MODELS.length);
      let best = null;
      for (const h of m.grid) {
        const s = m.fit(X, yt, h),
          S = V.map(s),
          ap = ML.averagePrecision(yv, S);
        if (!best || ap > best.ap + 1e-12) best = { h, ap };
      }
      const t0 = performance.now(),
        s = m.fit(X, yt, best.h),
        ms = performance.now() - t0;
      kept.models[m.id] = s;
      if (m.id === 'logit') kept.beta = kept.lastBeta;
      const S = V.map(s),
        cv = m.id === 'base' ? null : crossValidate(R, yt, cols, m, best.h, 5, seed);
      return {
        id: m.id,
        name: m.name,
        h: best.h,
        ms,
        cv,
        val: S,
        auc: ML.rocAuc(yv, S),
        ap: ML.averagePrecision(yv, S),
        train: ML.averagePrecision(yt, X.map(s)),
      };
    });
    const beta = kept.beta,
      waiting = stages.map(st => {
        progress('Waiting for more grades', 0.97);
        const c = crossValidate(R, yt, st.cols, MODELS[1], { C: 0.1 }, 5, seed);
        return { name: st.name, ...c };
      });
    return { split: { tr, va, te }, yv, models, plan: P.plan, names: P.names, beta, waiting, n: rows.length };
  }
  const test = () => {
    const S = kept.P.transform(pick(kept.rows, kept.te));
    return {
      yt: pick(kept.y, kept.te),
      scores: Object.fromEntries(Object.entries(kept.models).map(([k, s]) => [k, S.map(s)])),
    };
  };
  return {
    MODELS,
    fit,
    test,
    crossValidate,
    handle: (cmd, a, p) =>
      cmd === 'fit'
        ? fit(a, p)
        : cmd === 'bench'
          ? Bench.run(a, p)
          : cmd === 'homes'
            ? Bench.homes(a)
            : test(),
  };
})();
if (typeof WorkerGlobalScope !== 'undefined' && typeof document === 'undefined')
  onmessage = e => {
    try {
      postMessage({ done: Study.handle(e.data.cmd, e.data.args, (name, f) => postMessage({ name, f })) });
    } catch (x) {
      postMessage({ error: x.message });
    }
  };
