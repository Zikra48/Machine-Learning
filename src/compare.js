/* Our algorithms against scikit-learn on the same rows. Used by tests.html only. */
function compareReference() {
  const F = REFERENCE,
    rows = ROWS,
    P = i => i.map(k => rows[k]),
    tr = P(F.split.tr),
    va = P(F.split.va),
    y = tr.map(r => +(r.G3 < 10)),
    yv = va.map(r => +(r.G3 < 10)),
    prep = ML.prepFit(tr, COLS),
    X = prep.transform(tr),
    V = prep.transform(va),
    out = [],
    ap = f => ML.averagePrecision(yv, V.map(f)),
    auc = f => ML.rocAuc(yv, V.map(f));
  const lin = ML.leastSquares(
      X,
      tr.map(r => r.G3),
      1,
    ),
    L = ML.logisticFit(X, y, { C: 0.1 }),
    K = ML.knnFit(X, y, { k: 15 }),
    N = ML.naiveBayesFit(X, y, { smoothing: 1e-2 }),
    S = ML.svmFit(X, y, { C: 0.1, tol: 1e-5 }),
    T = ML.treeFit(X, y, { depth: 3, minLeaf: 5 }),
    R = ML.forestFit(X, y, { trees: 300, depth: 8, seed: 461 }),
    E = ML.pcaFit(X),
    M = ML.kmeansFit(X, 3, { centroids: [0, 1, 2].map(i => X[i]), maxIter: 300 });
  out.push(
    ['Ridge regression on G3 (λ = 1): intercept', lin[0], F.ridge_b0, 'Same linear system'],
    [
      'Ridge regression: largest coefficient gap',
      Math.max(...lin.slice(1).map((v, i) => Math.abs(v - F.ridge[i]))),
      0,
      'Same linear system',
    ],
    [
      'Logistic regression: largest coefficient gap',
      Math.max(...L.beta.map((v, i) => Math.abs(v - F.logit[i]))),
      0,
      'Same convex objective, different solver',
    ],
    ['Logistic regression: ROC AUC', auc(x => L.proba(x)), F.auc.logit, ''],
    ['kNN, k = 15: ROC AUC', auc(x => K.proba(x)), F.auc.knn, 'Ties in distance may be ordered differently'],
    ['Gaussian naive Bayes: ROC AUC', auc(x => N.score(x)), F.auc.nb, ''],
    ['Linear SVM: ROC AUC', auc(S.score), F.auc.svm, 'Both stop at a small tolerance'],
    ['Linear SVM: intercept', S.b, F.svm_b, ''],
    [
      'Decision tree, depth 3: average precision',
      ap(x => T.proba(x)),
      F.ap.tree,
      'Equal gains are broken in a different order',
    ],
    [
      'Random forest, 300 trees: ROC AUC',
      auc(x => R.proba(x)),
      F.auc.forest,
      'Different random draws; expect a gap of a few hundredths',
    ],
    ['PCA: largest eigenvalue', E.values[0], F.pca[0], 'Same matrix'],
    ['PCA: second eigenvalue', E.values[1], F.pca[1], 'Same matrix'],
    ['k-means, 3 clusters, same start: inertia', M.J, F.kmeans, 'Same steps from the same centroids'],
  );
  const N5 = (a, f) => a.filter((_, i) => (i % 5 === 0) === f),
    mae = (f, X, y) => ML.mean(X.map((x, i) => Math.abs(f(x) - y[i]))),
    G = F.more,
    hx = MORE.houses.map(r => [r.age, Math.log(r.mrt), r.stores, r.lat, r.lon]),
    hy = MORE.houses.map(r => r.price),
    zs = Bench.scaler(N5(hx, false)),
    hb = ML.leastSquares(N5(hx, false).map(zs), N5(hy, false)),
    ht = ML.treeFit(N5(hx, false), N5(hy, false), { depth: 4, minLeaf: 5, criterion: 'mse' }),
    tm = ML.textFit(N5(MORE.docs, false), N5(MORE.spam, false), MORE.V),
    td = N5(MORE.docs, true).map(d => tm.score(d)),
    vote = Bench.vote(5)(N5(MORE.px, false), N5(MORE.digit, false));
  out.push(
    [
      'House prices, linear regression: average error',
      mae(x => hb[0] + ML.dot(hb.slice(1), zs(x)), N5(hx, true), N5(hy, true)),
      G.house_linear,
      '',
    ],
    [
      'House prices, regression tree: average error',
      mae(x => ht.proba(x), N5(hx, true), N5(hy, true)),
      G.house_tree,
      'Equal gains are broken in a different order',
    ],
    ['Spam, multinomial naive Bayes: ROC AUC', ML.rocAuc(N5(MORE.spam, true), td), G.spam_auc, ''],
    ['Spam: largest log-odds', Math.max(...td), G.spam_max, 'Same counts, same smoothing'],
    [
      'Digits, 5 nearest neighbours: accuracy',
      ML.mean(N5(MORE.px, true).map((x, i) => +(vote(x) === N5(MORE.digit, true)[i]))),
      G.digits,
      'Tied votes are broken differently',
    ],
    ['Digits, PCA: largest eigenvalue', ML.pcaFit(MORE.px).values[0], G.digits_pca, ''],
  );
  return out;
}
