/* For each Python example: the lines that create its data, and what to notice. `node tests/python.js` runs them all and stores what they print. */
const MOONS =
  'from sklearn.datasets import make_moons\nfrom sklearn.model_selection import train_test_split\nX, y = make_moons(400, noise=0.3, random_state=0)\nX_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0)\n';
const PY = {
  intro: [
    '',
    'The mean gives the smallest average squared error, 8/3. Change c to 11 and run it again: the error rises.',
  ],
  math: [
    '',
    'L2 is 5 and L1 is 7. <code>rowvar=False</code> tells NumPy that columns, not rows, are the variables. The eigenvalues are 0 and 4.',
  ],
  data: ['', 'The symbol @ multiplies the matrix by the weights, so one line makes three predictions.'],
  pipeline: [
    MOONS,
    'The scaler is inside the pipeline, so each fold computes its own mean and scale. Scaling first and cross-validating afterwards would leak.',
  ],
  scrape: [
    'html = """<table><tr><th>id</th><th>item</th><th>price</th></tr>\n<tr><td>1</td><td>Notebook</td><td>Rs 450</td></tr>\n<tr><td>2</td><td>Bag</td><td>2,350</td></tr>\n<tr><td>2</td><td>Bag</td><td>2,350</td></tr>\n<tr><td>3</td><td>Pen</td><td>ninety</td></tr></table>"""\n',
    '<code>errors="coerce"</code> turns “ninety” into a missing value instead of a false number. One of three distinct rows has no price.',
    'lxml',
  ],
  prep: [
    'import numpy as np\nX_train = np.array([[2, 10.0], [np.nan, 30], [6, 50]])\nX_test = np.array([[np.nan, 70.0]])\n',
    '<code>fit_transform</code> is for training rows and <code>transform</code> for everything else. The missing test value becomes the training mean, which is 0 after scaling.',
  ],
  features: [
    'from sklearn.datasets import make_circles\nX, y = make_circles(300, noise=0.1, factor=0.4, random_state=0)\nX_test, y_test = make_circles(300, noise=0.1, factor=0.4, random_state=1)\nPhi_test = np.c_[X_test, (X_test ** 2).sum(axis=1)]\n',
    'Logistic regression is linear, yet it separates two rings, because one new column holds the squared radius.',
  ],
  validation: [
    'import numpy as np\nr = np.random.default_rng(0)\nX_train = r.uniform(-1, 1, (60, 1))\ny_train = np.sin(4 * X_train[:, 0]) + r.normal(0, 0.2, 60)\n',
    'The double underscore reaches inside the pipeline: step name, then setting. The grid tries 13 degrees with five folds, 65 fits and one refit.',
  ],
  knn: [
    MOONS,
    'The score is accuracy on rows the model has not seen. Remove the scaler when both columns share a unit; keep it otherwise.',
  ],
  nb: [
    MOONS,
    'Each row of probabilities adds to 1. <code>theta_</code> and <code>var_</code> are all the model remembers: a mean and a variance per class and feature.',
  ],
  linear: [
    '',
    'The points lie exactly on y = 2x + 1, so the slope is 2, the intercept 1 and the prediction at 3 is 7.',
  ],
  logistic: [
    MOONS,
    '<code>predict</code> always uses 0.5. Taking the probabilities and choosing 0.3 yourself finds more positives and raises more false alarms.',
  ],
  svm: [
    MOONS,
    '<code>n_support_</code> counts the support vectors of each class. Only those points define the boundary.',
  ],
  tree: [
    MOONS,
    '<code>export_text</code> prints the questions the tree asks. Compare the two accuracies: a large gap means overfitting.',
  ],
  forest: [
    MOONS,
    '<code>oob_score_</code> comes from the rows each tree did not draw, so it is an honest estimate without a separate validation set.',
  ],
  pca: [
    'from sklearn.datasets import load_wine\nX = load_wine().data\n',
    'The running total shows how many components are needed. Here eight of thirteen reach 90%.',
  ],
  manifold: [
    '',
    'The result has one row per point and two columns. Colour it by <code>t</code>, the position along the roll, to see whether the sheet was unrolled.',
  ],
  kmeans: [
    'from sklearn.datasets import make_blobs\nX, _ = make_blobs(300, centers=4, cluster_std=1.0, random_state=3)\n',
    'Inertia falls in every line. The silhouette has a highest value, and that k is the better choice.',
  ],
  face: [
    'import numpy as np\nr = np.random.default_rng(0)\ndef patch(face):                         # a bright disc; a face also has two dark eyes\n    g = np.add.outer((np.arange(16) - 7.5) ** 2, (np.arange(16) - 7.5) ** 2)\n    p = 0.3 + 0.4 * (g < 45) + r.normal(0, 0.03, (16, 16))\n    if face: p[5:7, 4:6] = p[5:7, 10:12] = 0.1\n    return p\nlabels = np.arange(200) % 2\npatches = [patch(k) for k in labels]\n',
    'HOG replaces 256 pixel values by the strength of edges in eight directions per cell, which changes little when the lighting does.',
    'scikit-image',
  ],
};
const PRINT = {
  prep: '\nprint(Z_train.round(2), Z_test.round(2))',
  logistic: '\nprint(y_hat.mean().round(3), (p >= 0.5).mean().round(3))   # share flagged at 0.3 and at 0.5',
  manifold: '\nprint(Z.shape)',
  face: '\nprint(len(F[0]), model.score(F, labels))',
  pipeline: '',
};
const pyFull = m => {
  const b = m.py + (PRINT[m.id] || '');
  return m.id === 'features'
    ? 'import numpy as np\n' + PY[m.id][0] + b.replace('import numpy as np\n', '')
    : PY[m.id][0] + b;
};
if (typeof module !== 'undefined') module.exports = { PY, pyFull };
