/* The sections named in the competition guide: topics, laboratories, practice, Python, data, applications, about. */
const bandHTML = (h, p, s, shape, extra = '') =>
  `<header class="band" data-shape="${shape}" data-s="${Object.keys(SCHEMES).find(k => SCHEMES[k] === s)}" style="background:${s.bg};color:${s.ink}"><canvas aria-hidden="true"></canvas><h1>${h}</h1>
  <p>${p}</p>${extra}</header>`;
const REPO = 'https://github.com/Zikra48/Machine-Learning';
const card = (m, href = '#/m/' + m.id) =>
  `<a class="card" data-g="${m.g}" href="${href}"><div class="mat">
  <div class="art" style="background:${SCHEMES[LOOK[m.id][0]].bg}"><canvas aria-hidden="true"></canvas></div></div>${doneMap()[m.id] ? '<em>Completed</em>' : ''}<b>${MODULES.indexOf(m) + 1}. ${m.t}</b><span>${m.short}</span></a>`;
const FACE = { math: 2, data: 1, linear: 1 },
  posterOf = m => [LABS[m.id][FACE[m.id] || 0], LOOK[m.id][0]];

/* ---------- evaluation and limits, shown on every experiment ---------- */
const CARE = {
  intro: [
    'Compare any model with the best constant answer. If it does not beat the mean (or the most common class), it has learned nothing.',
    'Examples from the past cannot warn about a future that behaves differently, and a pattern is not a cause.',
  ],
  math: [
    'Check gradients against finite differences and solutions against the equation they should satisfy. The tests page does both.',
    'Distances lose meaning when there are very many columns, and a gradient only describes the ground close by.',
  ],
  data: [
    'Check the shape, the units and one row by hand before any model sees the matrix.',
    'A table keeps only what somebody chose to measure. What was left out cannot be recovered by any algorithm.',
  ],
  pipeline: [
    'Cross-validate the whole pipeline, never the model alone.',
    'A pipeline prevents leaks between rows and folds. It cannot notice a column that contains the answer.',
  ],
  scrape: [
    'Report the number of records, the share of valid fields and the duplicates removed.',
    'Pages change their layout without warning, and a page shows only what its owner wanted to show.',
  ],
  prep: [
    'Compare the spread before and after filling gaps, and compare held-out error with and without each step.',
    'Filling a gap with the mean hides uncertainty and weakens real relationships.',
  ],
  features: [
    'Keep a new column only if the held-out score rises on the same folds.',
    'Every extra column gives noise another chance to look useful. With few rows, this happens quickly.',
  ],
  validation: [
    'Report the average and the spread over folds, then one score on a test set that was opened once.',
    'With few rows the estimate itself is uncertain: one student can move recall by several points.',
  ],
  knn: [
    'Accuracy or F1 for classes, mean absolute error for numbers. Choose k and the distance by cross-validation.',
    'Slow on large tables, because every prediction searches all rows. Weak with many irrelevant columns, and helpless with unscaled ones.',
    ['Two versions of it read handwritten digits in the workbench', '#/compare/digits'],
  ],
  nb: [
    'Precision and recall, because classes are often unequal. Check calibration before using its probabilities: they are usually too extreme.',
    'Counts related evidence twice. It cannot see that two features matter only together.',
    ['Watch it read your own message in the spam checker', '#/tools/spam'],
  ],
  linear: [
    'Mean absolute error in the units of the target, R² for the share of variation explained, and a plot of the residuals.',
    'Draws straight lines only, reacts strongly to outliers at the edge, and is unreliable outside the observed range.',
    ['Compare it with a forest on real house prices', '#/tools/houses'],
  ],
  logistic: [
    'Cross-entropy for the probabilities, then precision, recall and ROC AUC for the decisions. Choose the threshold from the costs.',
    'One straight border unless you add features. Weights of related columns cannot be read separately.',
    ['See it decide which students get help', '#/project'],
  ],
  svm: [
    'Accuracy, F1 or AUC on held-out rows, with C and γ chosen by cross-validation.',
    'Scores are distances, not probabilities. Training becomes slow beyond tens of thousands of rows, and columns must be scaled.',
    ['It is one of the seven models in the student project', '#/project'],
  ],
  tree: [
    'Compare training and held-out accuracy at every depth; the gap is the overfitting.',
    'Unstable: a few changed rows can change the first question and everything below it. Borders are always parallel to the axes.',
    ['A regression tree competes on house prices', '#/compare/houses'],
  ],
  forest: [
    'Out-of-bag error comes free. Confirm it on held-out rows.',
    'Nobody can read a hundred trees, and a forest cannot predict beyond the range of its training targets.',
    ['It prices homes in the estimator', '#/tools/houses'],
  ],
  pca: [
    'Variance explained, and the error after rebuilding. If a model follows, its held-out score decides how many components to keep.',
    'Sees only straight directions, depends on scaling, and may throw away a small direction that separates the classes.',
    ['Shrink your own handwriting in the digit studio', '#/tools/digits'],
  ],
  manifold: [
    'Do neighbours in the picture match neighbours in the data? Repeat with several k: real structure survives.',
    'Sizes and distances between groups in the picture may mean nothing. Ordinary versions cannot place new points, and cost grows with the cube of n.',
    ['Try Isomap and LLE on real digits', '#/tools/digits'],
  ],
  kmeans: [
    'Silhouette and stability over several starts. Inertia only compares solutions with the same k.',
    'Assumes round groups of similar size, always returns k groups, and is pulled by outliers.',
    ['Segment 440 real customers', '#/tools/segments'],
  ],
  face: [
    'Precision and recall of boxes, where a box counts if its IoU with the truth is at least 0.5.',
    'Trained on cartoons drawn by code and used at one window size, so it says nothing about photographs. Real detectors must also be tested on different skin tones, ages and light.',
    ['The same scoring idea reads digits in the studio', '#/tools/digits'],
  ],
};
const careHTML = id => {
  const [e, l, go] = CARE[id];
  return `<h2>Is it any good?</h2><dl class="five"><dt>Evaluation</dt><dd>${e}</dd><dt>Limits</dt>
  <dd>${l}</dd></dl>${go ? `<p><a href="${go[1]}">${go[0]}</a></p>` : ''}`;
};

/* ---------- topics ---------- */
const TOPICS = {
  foundations: [
    'Foundations',
    'What learning means, the mathematics it needs, and how to test it honestly.',
    'blue',
    ['intro', 'math', 'pipeline', 'validation'],
    'stairs',
  ],
  data: [
    'Data laboratory',
    'Get the data, shape it, repair it, and describe it better than it came.',
    'yellow',
    ['scrape', 'data', 'prep', 'features'],
    'table',
  ],
  supervised: [
    'Supervised learning',
    'Examples with answers. Seven methods for classes and numbers, then one complete system.',
    'green',
    ['knn', 'nb', 'linear', 'logistic', 'svm', 'tree', 'forest', 'face'],
    'tick',
  ],
  unsupervised: [
    'Unsupervised learning',
    'No answers given. Three ways to find structure anyway.',
    'pink',
    ['pca', 'manifold', 'kmeans'],
    'clusters',
  ],
};
const TERMS = [
  ['Feature', 'A measured property of a case: one column.'],
  ['Target', 'The answer we want to predict.'],
  ['Model', 'A rule with adjustable numbers.'],
  ['Parameter', 'A number the training finds, such as a slope.'],
  ['Hyperparameter', 'A number you choose before training, such as k.'],
  ['Loss', 'What a wrong answer costs.'],
  ['Training', 'Choosing the parameters with the lowest loss on known examples.'],
  ['Generalisation', 'Doing well on cases the model has not seen.'],
  ['Overfitting', 'Learning the noise of the training rows.'],
  ['Validation set', 'Rows used to choose between models.'],
  ['Test set', 'Rows opened once, at the end.'],
  ['Leakage', 'Any way for held-out answers to reach the training.'],
];
/* One topic page: its experiments, and for the foundations a short glossary. */
function topic(k) {
  const T = TOPICS[k] || TOPICS.foundations,
    L = T[3].map(id => MODULES.find(m => m.id === id));
  app.innerHTML =
    bandHTML(T[0], T[1], SCHEMES[T[2]], T[4]) +
    `<section class="wrap tight">
    <div class="grid">${L.map(m => card(m)).join('')}</div>${
      k === 'foundations'
        ? `<h2>The words you need</h2>
    <dl class="terms">${TERMS.map(
      ([a, b]) => `<div><dt>${a}</dt>
    <dd>${b}</dd></div>`,
    ).join('')}</dl>`
        : ''
    }<h2>Other topics</h2>
    <div class="row">${Object.entries(TOPICS)
      .filter(q => q[0] !== k)
      .map(([i, t]) => `<a class="btn" href="#/topic/${i}">${t[0]}</a>`)
      .join('')}</div></section>`;
  openBand();
  layout($$('.card'));
  hang(app, L.map(posterOf));
}
/* rows of two or three cards, with no card left alone */
const layout = v => {
  const n = v.length,
    two = n === 1 ? 1 : n % 3 === 1 ? 4 : n % 3 === 2 ? 2 : 0;
  v.forEach((c, i) => {
    c.classList.toggle('wide', i < two);
    c.style.animationDelay = i * 35 + 'ms';
  });
};

/* ---------- laboratories: every figure, by what it lets you do ---------- */
const KINDS = {
  '2d': ['Visualization gallery', 'Flat figures you can drag, hover and change.', (l, f) => !l.three],
  '3d': [
    'Visualization gallery, 3D',
    'Turn them with a drag. Zoom with the buttons, a pinch or the wheel.',
    l => l.three,
  ],
  animation: [
    'Animation laboratory',
    'Algorithms one step at a time. Play, pause, step back, step forward, reset.',
    l => l.frames,
  ],
  simulation: [
    'Simulation laboratory',
    'Change an input and the algorithm runs again in front of you.',
    l => (l.params || []).length && l.read,
  ],
  'what-if': [
    'What-if playground',
    'Predict first. Then change one thing, compare A with B, and read why.',
    null,
  ],
};
/* The laboratories: every figure of the site, filtered by what it lets you do. */
function labs(kind) {
  if (!KINDS[kind]) kind = '2d';
  const K = KINDS[kind],
    F = MODULES.flatMap(m => LABS[m.id].map((l, i) => ({ m, l, i }))),
    L = K[2] ? F.filter(q => K[2](q.l)) : [],
    count = k => (KINDS[k][2] ? F.filter(q => KINDS[k][2](q.l)).length : MODULES.length),
    use = l =>
      [
        l.three && 'turn and zoom',
        l.frames && 'play by step',
        l.drags && 'drag',
        ...(l.params || [])
          .filter(p => p.id !== 'seed')
          .slice(0, 3)
          .map(p => p.label.replace(/<[^>]+>/g, '').toLowerCase()),
      ]
        .filter(Boolean)
        .slice(0, 4)
        .join(', ');
  app.innerHTML =
    bandHTML(
      K[0].replace(', 3D', ''),
      K[1],
      SCHEMES[
        { '2d': 'sky', '3d': 'ink', animation: 'pink', simulation: 'green', 'what-if': 'yellow' }[kind]
      ],
      { '2d': 'plot', '3d': 'cube', animation: 'play', simulation: 'sliders', 'what-if': 'question' }[kind],
    ) +
    `<section class="wrap tight"><div class="pills" role="group" aria-label="Kind of laboratory">${[
      ['2d', '2D figures'],
      ['3d', '3D figures'],
      ['animation', 'Animations'],
      ['simulation', 'Simulations'],
      ['what-if', 'What if?'],
    ]
      .map(
        ([k, n]) =>
          `<button aria-pressed="${k === kind}" data-k="${k}">${n} <small>${count(k)}</small></button>`,
      )
      .join('')}</div>
    ${
      kind === 'what-if'
        ? `<div class="ifs">${MODULES.map(m => `<a href="#/m/${m.id}/what-if" style="background:${SCHEMES[LOOK[m.id][0]].bg};color:${SCHEMES[LOOK[m.id][0]].ink}"><span>${m.t}</span><b>${m.whatif}</b></a>`).join('')}</div>`
        : `<div class="grid">${L.map(
            ({ m, l, i }) => `<a class="card" href="#/m/${m.id}/${i + 1}">
    <div class="mat">
    <div class="art" style="background:${SCHEMES[LOOK[m.id][0]].bg}"><canvas aria-hidden="true"></canvas></div></div><b>${esc(l.title)}</b><span>${m.t}: ${esc(use(l))}</span></a>`,
          ).join('')}</div>`
    }</section>`;
  openBand();
  layout($$('.card'));
  hang(
    app,
    L.map(q => [q.l, LOOK[q.m.id][0]]),
  );
  $$('[data-k]').forEach(
    b =>
      (b.onclick = () => {
        const y = scrollY;
        history.replaceState(history.state, '', '#/labs/' + b.dataset.k);
        labs(b.dataset.k);
        scrollTo({ top: Math.min(y, $('.wrap').offsetTop), behavior: 'instant' });
      }),
  );
}

/* ---------- practice ---------- */
const pickOf = (r, a) => a[Math.floor(r() * a.length)],
  whole = (r, a, b) => a + Math.floor(r() * (b - a + 1));
/* Each maker returns a question with fresh numbers, its answer, a tolerance and the worked solution. */
const MAKERS = [
  [
    'intro',
    r => {
      const y = [0, 1, 2].map(() => whole(r, 2, 14)),
        c = ML.mean(y);
      return [
        `Targets are ${y.join(', ')}. What is the smallest mean squared error that a constant prediction can reach?`,
        ML.mean(y.map(v => (v - c) ** 2)),
        `The best constant is the mean, ${fmt(c)}. Average the squared distances from it.`,
      ];
    },
  ],
  [
    'math',
    r => {
      const a = [whole(r, -5, 5), whole(r, -5, 5)],
        b = [whole(r, -5, 5), whole(r, 6, 10)];
      return [
        `Find the L1 (Manhattan) distance between (${a}) and (${b}).`.replace(/,(?=\S)/g, ', '),
        ML.dist(a, b, 1),
        `Add the absolute differences: ${Math.abs(a[0] - b[0])} + ${Math.abs(a[1] - b[1])}.`,
      ];
    },
  ],
  [
    'data',
    r => {
      const x = [whole(r, 1, 6), whole(r, 60, 95), whole(r, 3, 9)];
      return [
        `A student has x = (${x.join(', ')}), the weights are (2, 0.1, 1) and the intercept is 5. What does the model predict?`,
        2 * x[0] + 0.1 * x[1] + x[2] + 5,
        `2·${x[0]} + 0.1·${x[1]} + ${x[2]} + 5.`,
      ];
    },
  ],
  [
    'pipeline',
    r => {
      const m = whole(r, 20, 60),
        s = whole(r, 2, 10),
        z = pickOf(r, [-2, -1.5, -0.5, 0.5, 1.5, 2, 2.5]);
      return [
        `A scaler learned mean ${m} and standard deviation ${s} from the training rows. What does it return for the test value ${m + z * s}?`,
        z,
        `(${m + z * s} − ${m})/${s}. The test row is never used to compute the mean.`,
      ];
    },
  ],
  [
    'scrape',
    r => {
      const n = pickOf(r, [40, 50, 80, 100, 200]),
        u = n - pickOf(r, [4, 5, 8, 10]);
      return [
        `A page gave ${n} records with ${u} different IDs. What percentage of the records are repeats?`,
        (100 * (n - u)) / n,
        `(${n} − ${u})/${n}, as a percentage.`,
        0.06,
      ];
    },
  ],
  [
    'prep',
    r => {
      const a = whole(r, 10, 30),
        b = a + pickOf(r, [20, 40, 50]),
        v = whole(r, a, b);
      return [
        `Min–max scaling was fitted on values from ${a} to ${b}. What becomes of ${v}?`,
        (v - a) / (b - a),
        `(${v} − ${a})/(${b} − ${a}).`,
      ];
    },
  ],
  [
    'features',
    r => {
      const d = whole(r, 2, 6);
      return [
        `How many terms does a full quadratic in ${d} variables have, counting the constant?`,
        ((d + 2) * (d + 1)) / 2,
        `C(${d} + 2, 2) = ${d + 2}·${d + 1}/2.`,
      ];
    },
  ],
  [
    'validation',
    r => {
      const c = { tp: whole(r, 10, 40), fp: whole(r, 5, 20), fn: whole(r, 5, 25) },
        k = r() < 0.5;
      return [
        `True positives ${c.tp}, false alarms ${c.fp}, misses ${c.fn}. Find the ${k ? 'recall' : 'precision'}.`,
        k ? c.tp / (c.tp + c.fn) : c.tp / (c.tp + c.fp),
        k
          ? `Recall looks at the real positives: ${c.tp}/(${c.tp} + ${c.fn}).`
          : `Precision looks at what was flagged: ${c.tp}/(${c.tp} + ${c.fp}).`,
      ];
    },
  ],
  [
    'validation',
    r => {
      const k = whole(r, 2, 12);
      return [
        `A miss costs ${k} times as much as a false alarm. Above which calibrated probability should you flag a case?`,
        1 / (1 + k),
        `c_FP/(c_FP + c_FN) = 1/(1 + ${k}).`,
      ];
    },
  ],
  [
    'knn',
    r => {
      const y = [0, 1, 2].map(() => whole(r, 5, 40));
      return [
        `The three nearest training targets are ${y.join(', ')}. What does 3-nearest-neighbour regression predict?`,
        ML.mean(y),
        'The average of the neighbours.',
      ];
    },
  ],
  [
    'nb',
    r => {
      const p = pickOf(r, [0.1, 0.2, 0.3, 0.4]),
        a = pickOf(r, [0.6, 0.7, 0.8, 0.9]),
        b = pickOf(r, [0.1, 0.2, 0.3]);
      return [
        `Class 1 has prior ${p}. The observed value has likelihood ${a} under class 1 and ${b} under class 0. Find the posterior of class 1.`,
        (p * a) / (p * a + (1 - p) * b),
        `${fmt(p * a)}/(${fmt(p * a)} + ${fmt((1 - p) * b)}).`,
      ];
    },
  ],
  [
    'linear',
    r => {
      const w = pickOf(r, [-3, -2, 2, 3, 4]),
        b = whole(r, -5, 5),
        x = whole(r, 1, 3),
        q = x + pickOf(r, [2, 4]);
      return [
        `A line passes through (${x}, ${w * x + b}) and (${q}, ${w * q + b}). What does it predict at x = 10?`,
        10 * w + b,
        `The slope is ${w} and the intercept ${b}.`,
      ];
    },
  ],
  [
    'logistic',
    r => {
      const o = pickOf(r, [2, 3, 4, 9, 19]);
      return [
        `The odds of passing are ${o} to 1. What is the probability?`,
        o / (o + 1),
        `p = odds/(1 + odds) = ${o}/${o + 1}.`,
      ];
    },
  ],
  [
    'svm',
    r => {
      const g = pickOf(r, [-1.5, -0.5, -0.2, 0.3, 0.6, 0.9]);
      return [
        `A point has y·g(x) = ${fmt(g)}. Find its hinge loss.`,
        Math.max(0, 1 - g),
        `max(0, 1 − ${g < 0 ? `(${fmt(g)})` : fmt(g)}).`,
      ];
    },
  ],
  [
    'tree',
    r => {
      const a = whole(r, 1, 9),
        p = a / 10;
      return [
        `A node holds ${a} positives and ${10 - a} negatives. Find its Gini impurity.`,
        2 * p * (1 - p),
        `1 − ${fmt(p)}² − ${fmt(1 - p)}².`,
      ];
    },
  ],
  [
    'forest',
    r => {
      const B = pickOf(r, [10, 20, 50]),
        s = pickOf(r, [2, 4, 5]),
        q = pickOf(r, [0.1, 0.2, 0.5]);
      return [
        `${B} trees each have variance ${s}, and every pair has correlation ${q}. Find the variance of their average.`,
        s * (q + (1 - q) / B),
        `${s}·(${q} + ${fmt(1 - q)}/${B}).`,
      ];
    },
  ],
  [
    'pca',
    r => {
      const e = [whole(r, 5, 9), whole(r, 2, 4), 1];
      return [
        `The eigenvalues of a covariance matrix are ${e.join(', ')}. What percentage of the variance do the first two components explain?`,
        (100 * (e[0] + e[1])) / ML.sum(e),
        `(${e[0]} + ${e[1]})/${ML.sum(e)}, as a percentage.`,
        0.06,
      ];
    },
  ],
  [
    'manifold',
    r => {
      const e = [0, 1, 2].map(() => whole(r, 1, 6));
      return [
        `In a neighbour graph, the only path between two points has edges ${e.join(', ')}. Which distance does Isomap use?`,
        ML.sum(e),
        'Add the edges along the shortest path.',
      ];
    },
  ],
  [
    'kmeans',
    r => {
      const a = whole(r, 1, 4),
        b = a + pickOf(r, [2, 4, 6]),
        c = b + pickOf(r, [2, 3]),
        y = [a, b, c],
        m = ML.mean(y);
      return [
        `One cluster holds the points ${y.join(', ')}. Find its inertia (sum of squared distances to the centroid).`,
        ML.sum(y.map(v => (v - m) ** 2)),
        `The centroid is ${fmt(m)}. Square each distance and add.`,
      ];
    },
  ],
  [
    'face',
    r => {
      const a = whole(r, 60, 100),
        b = whole(r, 60, 100),
        o = whole(r, 20, 50);
      return [
        `Two boxes have areas ${a} and ${b} and overlap in ${o}. Find their IoU.`,
        o / (a + b - o),
        `${o}/(${a} + ${b} − ${o}).`,
      ];
    },
  ],
];
const answerOf = s => {
  const t = s.trim().replace(/−/g, '-').replace(/,/g, '.').replace(/%$/, ''),
    f = /^(-?[\d.]+)\s*\/\s*([\d.]+)$/.exec(t);
  return f ? f[1] / f[2] : t === '' ? NaN : Number(t);
};
/* The assessment centre. A set of ten questions is kept in the browser until it is finished. */
function practice() {
  const total = MODULES.length + MAKERS.length + ML.sum(MODULES.map(m => m.practice.length));
  const size = 10,
    kept = store.get('practice', null);
  let seed = Math.floor(Math.random() * 1e6),
    Q = kept?.Q || [],
    at = kept?.at || 0,
    group = kept?.group || 'all';
  if (Q[at]?.ok !== undefined) at++;
  const keep = () => store.set('practice', { Q, at, group });
  app.innerHTML =
    bandHTML(
      'Find out what you actually know.',
      `${total} questions: ${MODULES.length} on ideas, ${MAKERS.length} calculations that change their numbers every time, and ${ML.sum(MODULES.map(m => m.practice.length))} longer exercises with solutions.`,
      SCHEMES.pink,
      'target',
    ) +
    `<div class="sheet tight">
    <div class="pills" role="group" aria-label="Topic">${[['all', 'Everything'], ...Object.entries(TOPICS).map(([k, t]) => [k, t[0]])].map(([k, t]) => `<button aria-pressed="${k === group}" data-t="${k}">${t}</button>`).join('')}</div>
    <div id="qz" aria-live="polite"></div>
    <h2>Longer exercises</h2>
    <p>Work on paper first, then open the solution.</p>${MODULES.map(
      m =>
        `<details><summary>${m.t}</summary><ol>${m.practice
          .map(
            ([q, a]) => `<li>${rich(q)}<details><summary>Show the solution</summary>
    <p>${rich(a)}</p></details></li>`,
          )
          .join('')}</ol></details>`,
    ).join('')}</div>`;
  openBand();
  const name = id => MODULES.find(m => m.id === id).t,
    start = () => {
      const r = ML.rng(++seed),
        ok = id => group === 'all' || TOPICS[group][3].includes(id),
        A = [
          ...MODULES.filter(m => ok(m.id)).map(m => ({
            id: m.id,
            q: m.quiz[0],
            opts: m.quiz[1],
            a: m.quiz[2],
            why: m.quiz[3],
          })),
          ...MAKERS.filter(k => ok(k[0])).map(([id, f]) => {
            const [q, a, why, tol] = f(r);
            return { id, q, a, why, tol: tol || Math.max(0.006, Math.abs(a) * 0.004) };
          }),
        ];
      Q = ML.shuffle(A, r).slice(0, size);
      at = 0;
      keep();
      show();
    };
  const beads = () =>
    `<div class="beads" role="img" aria-label="Question ${Math.min(at + 1, Q.length)} of ${Q.length}">${Q.map((q, i) => `<i class="${q.ok === undefined ? (i === at ? 'now' : '') : q.ok ? 'yes' : 'no'}"></i>`).join('')}</div>`;
  const show = () => {
    const el = $('#qz');
    if (at >= Q.length) {
      const n = Q.filter(q => q.ok).length,
        bad = [...new Set(Q.filter(q => !q.ok).map(q => q.id))];
      el.innerHTML =
        beads() +
        `<p class="xl">${n} of ${Q.length}.</p>
        <p>${bad.length ? 'Go back to: ' + bad.map(i => `<a href="#/m/${i}">${name(i)}</a>`).join(', ') + '.' : 'Nothing missed. Take another set: the numbers will be new.'}</p><button class="btn main" id="ag">Another ten</button>`;
      $('#ag').onclick = start;
      return;
    }
    const q = Q[at];
    el.innerHTML =
      beads() +
      `<p class="ui faint">${name(q.id)}</p>
      <p class="ask">${q.q}</p>${q.opts ? `<div class="quiz">${q.opts.map((o, k) => `<button class="btn" data-k="${k}">${o}</button>`).join('')}</div>` : `<form class="row"><input type="text" inputmode="text" id="an" aria-label="Your answer" placeholder="A number or a fraction, such as 2/3" autocomplete="off"><button class="btn main">Check</button></form>`}<div id="fb" role="status"></div>`;
    const done = (ok, extra = '') => {
      q.ok = ok;
      keep();
      $('.beads', el).outerHTML = beads();
      $('#fb').innerHTML =
        `<p><b class="${ok ? 'good' : 'bad'}">${ok ? 'Correct.' : 'Not this time.'}</b> ${extra}${esc(q.why)}</p><button class="btn main" id="nx">${at + 1 < Q.length ? 'Next question' : 'See the result'}</button>`;
      $('#nx').onclick = () => {
        at++;
        keep();
        show();
      };
      $('#nx').focus({ preventScroll: true });
    };
    $$('.quiz button', el).forEach(
      b =>
        (b.onclick = () => {
          if (q.ok !== undefined) return;
          const k = +b.dataset.k;
          $$('.quiz button', el)[q.a].classList.add('right-answer');
          if (k !== q.a) b.classList.add('wrong-answer');
          done(k === q.a);
        }),
    );
    const f = $('form', el);
    if (f)
      f.onsubmit = e => {
        e.preventDefault();
        if (q.ok !== undefined) return;
        const v = answerOf($('#an').value);
        if (!Number.isFinite(v)) {
          $('#fb').innerHTML =
            '<p class="bad">Please enter a number, such as 0.75, or a fraction, such as 3/4.</p>';
          return;
        }
        const ok = Math.abs(v - q.a) <= q.tol;
        $('#an').disabled = true;
        done(ok, ok ? '' : `The answer is ${fmt(q.a)}. `);
      };
  };
  $$('[data-t]').forEach(
    b =>
      (b.onclick = () => {
        group = b.dataset.t;
        $$('[data-t]').forEach(x => x.setAttribute('aria-pressed', x === b));
        start();
      }),
  );
  if (Q.length) show();
  else start();
}

/* ---------- Python ---------- */
function python() {
  const out = JSON.parse($('#py-out').textContent);
  app.innerHTML =
    bandHTML(
      'The same ideas, in Python.',
      `${MODULES.length} short programs with scikit-learn, pandas and NumPy. Each one was run, and what it printed stands beside it.`,
      SCHEMES.green,
      'snake',
      '<button class="btn" id="nbk">Download all as one notebook</button>',
    ) +
    `<div class="sheet tight">
    <p>Each program is complete: copy it into Google Colab or Jupyter and run it. The site itself does not run Python. Its figures use our own JavaScript, and the two were compared on the same rows.</p>
    <div class="pills" style="display:flex">${MODULES.map(m => `<button data-j="${m.id}">${m.t}</button>`).join('')}</div>${MODULES.map(
      (m, i) => `<section class="py" id="py-${m.id}">
    <h2>${i + 1}. ${m.t}</h2>
    <p>${PY[m.id][1]}${PY[m.id][2] ? ` <span class="faint">Also needs: pip install ${PY[m.id][2]}.</span>` : ''}</p>
    <div class="two">
    <div><pre tabindex="0"><code>${esc(pyFull(m))}</code></pre><button class="plain" data-copy="${m.id}">Copy the code</button></div>
    <div>
    <p class="ui faint" style="margin:.6em 0 0">It prints</p><pre class="out" tabindex="0"><code>${esc(out[m.id])}</code></pre>
    <p><a href="#/m/${m.id}">See it move</a></p></div></div></section>`,
    ).join('')}</div>`;
  openBand();
  $$('[data-j]').forEach(
    b =>
      (b.onclick = () =>
        $('#py-' + b.dataset.j).scrollIntoView({ behavior: REDUCED.matches ? 'auto' : 'smooth' })),
  );
  $$('[data-copy]').forEach(
    b =>
      (b.onclick = async () => {
        try {
          await navigator.clipboard.writeText(pyFull(MODULES.find(m => m.id === b.dataset.copy)));
          b.textContent = 'Copied';
        } catch {
          b.textContent = 'Select the code and copy it';
        }
      }),
  );
  $('#nbk').onclick = () => {
    const L = s => s.split('\n').map((l, i, a) => (i < a.length - 1 ? l + '\n' : l)),
      cell = (t, s) =>
        t === 'code'
          ? { cell_type: t, metadata: {}, execution_count: null, outputs: [], source: L(s) }
          : { cell_type: t, metadata: {}, source: L(s) };
    download(
      'MATH461_examples.ipynb',
      JSON.stringify(
        {
          cells: [
            cell('markdown', '# MATH 461: Python examples\nZikra Haroon. Run the cells from top to bottom.'),
            cell('code', '%pip install -q scikit-learn pandas lxml scikit-image'),
            ...MODULES.flatMap((m, i) => [
              cell('markdown', `## ${i + 1}. ${m.t}\n${PY[m.id][1].replace(/<\/?code>/g, '`')}`),
              cell('code', pyFull(m)),
            ]),
          ],
          metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' } },
          nbformat: 4,
          nbformat_minor: 4,
        },
        null,
        1,
      ),
      'application/json',
    );
  };
}

/* ---------- datasets ---------- */
const SETS = [
  {
    id: 'student',
    file: 'student-por.csv',
    t: 'Student performance',
    by: 'P. Cortez and A. Silva, 2008',
    doi: '10.24432/C5TG7T',
    n: () => [DATA.rows.length, 33],
    what: 'Students of a Portuguese language course in two secondary schools: home, habits, absences and three grades.',
    task: 'Who is at risk of failing?',
    did: 'Used unchanged. Rows are split 60/20/20 inside the page.',
    use: [
      ['Student project', '#/project'],
      ['Preprocessing', '#/m/prep'],
    ],
    rows: () => DATA.rows,
    text: () => $('#student-csv').textContent,
  },
  {
    id: 'spam',
    file: 'spam.txt',
    t: 'SMS Spam Collection',
    by: 'T. Almeida and J. M. Gómez Hidalgo, 2011',
    url: 'https://archive.ics.uci.edu/dataset/228/sms+spam+collection',
    n: () => [Real.spam().y.length, Real.spam().words.length],
    cols: 'words',
    what: 'English text messages, labelled spam or normal.',
    task: 'Is this message spam?',
    did: 'The original has 5,574 messages. Repeats were removed, so that no copy sits in both training and test. To protect the writers, only word counts are stored here: the messages cannot be read, and every long number became one sign.',
    use: [
      ['Spam checker', '#/tools/spam'],
      ['Workbench', '#/compare/spam'],
    ],
    rows: () => {
      const S = Real.spam();
      return S.docs.slice(0, 5).map((d, i) => ({
        label: S.y[i] ? 'spam' : 'normal',
        words: d.map(w => words(S.words[w])).join(', '),
      }));
    },
    text: () => $('#spam-txt').textContent,
  },
  {
    id: 'houses',
    file: 'houses.csv',
    t: 'Real estate valuation',
    by: 'I-Cheng Yeh, 2018',
    doi: '10.24432/C5J30W',
    n: () => [Real.houses().length, 7],
    what: 'Home sales in Xindian district, New Taipei City, in 2012 and 2013: age, distance to a station, shops, position and price per ping.',
    task: 'What is this home worth?',
    did: 'Columns renamed. Distance enters the models as a logarithm.',
    use: [
      ['House price estimator', '#/tools/houses'],
      ['Workbench', '#/compare/houses'],
    ],
    rows: () => Real.houses(),
    text: () => $('#houses-csv').textContent,
  },
  {
    id: 'customers',
    file: 'customers.csv',
    t: 'Wholesale customers',
    by: 'M. Cardoso, 2014',
    url: 'https://archive.ics.uci.edu/dataset/292/wholesale+customers',
    n: () => [Real.customers().length, 8],
    what: 'Yearly spending of a Portuguese wholesaler’s customers on six kinds of goods.',
    task: 'Which kinds of customer are there?',
    did: 'Codes for channel and region replaced by their names. Spending enters as a logarithm.',
    use: [
      ['Customer segments', '#/tools/segments'],
      ['PCA', '#/m/pca/3'],
      ['k-means', '#/m/kmeans/3'],
    ],
    rows: () => Real.customers(),
    text: () => $('#customers-csv').textContent,
  },
  {
    id: 'digits',
    file: 'digits.txt',
    t: 'Handwritten digits',
    by: 'E. Alpaydin and C. Kaynak, 1998',
    doi: '10.24432/C50P49',
    n: () => [Real.digits().y.length, 64],
    cols: 'pixels',
    what: 'Digits from 0 to 9, each reduced to 8 × 8 squares with 17 levels of ink.',
    task: 'Which digit is it?',
    did: 'The test part of the original, as included in scikit-learn. Each ink level is stored as one character.',
    use: [
      ['Digit studio', '#/tools/digits'],
      ['Workbench', '#/compare/digits'],
    ],
    rows: () => null,
    text: () => $('#digits-txt').textContent,
  },
];
/* The dataset repository: source, licence, changes, first rows and a download for each file. */
function datasets() {
  app.innerHTML =
    bandHTML(
      'Five real datasets. No mystery.',
      'Where each one comes from, what was changed, and where this site uses it. All are licensed CC BY 4.0 and stored inside the page, so nothing is downloaded while you work.',
      SCHEMES.yellow,
      'barrels',
    ) +
    `<div class="sheet tight">${SETS.map(s => {
      const [n, d] = s.n(),
        R = s.rows()?.slice(0, 5);
      return `<section class="set"><h2>${s.t}</h2><div class="two"><div>
      <p class="lead">${s.what}</p><dl class="five"><dt>Question</dt><dd>${s.task}</dd>
      <dt>Size</dt>
      <dd>${n.toLocaleString('en')} rows, ${d.toLocaleString('en')} ${s.cols || 'columns'}</dd>
      <dt>Source</dt>
      <dd>${s.by}. <a href="${s.doi ? 'https://doi.org/' + s.doi : s.url}" target="_blank" rel="noopener">UCI Machine Learning Repository</a>, CC BY 4.0</dd>
      <dt>Changes</dt><dd>${s.did}</dd><dt>Used in</dt>
      <dd>${s.use.map(([t, h]) => `<a href="${h}">${t}</a>`).join(', ')}</dd></dl>
      <p><button class="btn" data-d="${s.id}">Download ${s.file}</button></p></div><div>${
        R
          ? `<div class="scroll"><table class="peek"><thead><tr>${Object.keys(R[0])
              .slice(0, 8)
              .map(k => `<th>${k}</th>`)
              .join('')}</tr></thead><tbody>${R.map(
              r =>
                `<tr>${Object.values(r)
                  .slice(0, 8)
                  .map(v => `<td>${esc(v)}</td>`)
                  .join('')}</tr>`,
            ).join('')}</tbody></table></div>
            <p class="ui faint">The first five rows${Object.keys(R[0]).length > 8 ? ' and eight of the columns' : ''}.</p>`
          : '<div class="nb5 ten"></div><p class="ui faint">The first ten digits.</p>'
      }</div></div></section>`;
    }).join('')}<h2>Invented data</h2>
    <p>The moons, rings, blobs and swiss roll in the experiments are produced by code from a seed, because a known truth makes it easy to see whether an algorithm finds it. The faces in experiment 19 are cartoons drawn by code. Nothing invented is presented as real.</p></div>`;
  openBand();
  const D = Real.digits();
  $('.ten').innerHTML = ML.range(10)
    .map(i => `<figure><canvas class="px"></canvas><figcaption>${D.y[i]}</figcaption></figure>`)
    .join('');
  $$('.ten canvas').forEach((c, i) => paint8(c, D.X[i]));
  $$('[data-d]').forEach(
    b =>
      (b.onclick = () => {
        const s = SETS.find(q => q.id === b.dataset.d);
        download(s.file, s.text().trim() + '\n', 'text/csv');
      }),
  );
}

/* ---------- tools and applications ---------- */
const USES = [
  [
    'Which messages should never reach you?',
    'Naive Bayes',
    'Email and phone providers',
    'A wrongly blocked message may be the important one.',
    'Try the spam checker',
    '#/tools/spam',
  ],
  [
    'Who needs help before the exam?',
    'Logistic regression, forests',
    'Schools and universities',
    'A label can follow a student. The score should open a conversation, not close a door.',
    'Open the student project',
    '#/project',
  ],
  [
    'What is this home worth?',
    'Regression',
    'Buyers, banks, city planners',
    'Old sales do not know tomorrow’s market.',
    'Price a home',
    '#/tools/houses',
  ],
  [
    'What kinds of customer do we have?',
    'k-means',
    'Shops and wholesalers',
    'The groups may be a convenience, not a fact.',
    'Make segments',
    '#/tools/segments',
  ],
  [
    'Which number is written here?',
    'Nearest neighbours, SVM',
    'Post offices and banks',
    'A 1 read as a 7 sends money to the wrong place.',
    'Write a digit',
    '#/tools/digits',
  ],
  [
    'Which past case looks most like this one?',
    'k nearest neighbours',
    'Support desks, recommendation, medicine',
    'Similar in the data is not the same as similar in what matters.',
    'See kNN',
    '#/m/knn',
  ],
  [
    'Which rule can a person follow by hand?',
    'Decision trees',
    'Triage, credit rules, quality control',
    'A simple rule is easy to follow and easy to game.',
    'Grow a tree',
    '#/m/tree',
  ],
  [
    'Where in the picture is a face?',
    'Detection pipeline',
    'Cameras and photo tools',
    'Finding faces is the first step of watching people. Consent comes first.',
    'Scan a picture',
    '#/m/face',
  ],
];
/* The gallery of the six tools. */
function tools() {
  app.innerHTML =
    bandHTML(
      'Six tools that do a real job.',
      'Every one trains in your browser, on real data, and shows its reasons. No account, no server, no cost.',
      SCHEMES.ink,
      'gear',
    ) +
    `<section class="wrap tight"><div class="grid">${toolCards()}</div><h2>How they were built</h2>
    <div class="scroll"><table><thead>
    <tr><th>Tool</th><th>Method</th><th>What it helps you do</th></tr></thead>
    <tbody>${TOOLS.map(
      t => `<tr><td><a href="${t.href}">${t.t}</a></td><td>${t.algo}</td>
    <td>${t.short}</td></tr>`,
    ).join('')}</tbody></table></div>
    <p class="ui faint">They are teaching demonstrations. Each page names its limits, and none should be used for a real decision without new data and new tests.</p>
    <p><a class="btn" href="#/uses">See where such methods are used</a></p></section>`;
  openBand();
  layout($$('.card'));
  hang(
    app,
    TOOLS.map(t => [t.lab, t.s]),
  );
}
/* Real-world applications. */
function uses() {
  app.innerHTML =
    bandHTML(
      'Where this leaves the classroom.',
      'Eight questions people really ask, the method that fits, and what can go wrong.',
      SCHEMES.blue,
      'city',
    ) +
    `<div class="sheet tight uses">${USES.map(
      ([q, m, who, risk, b, h]) => `<a href="${h}">
    <h2>${q}</h2><dl><div><dt>Method</dt><dd>${m}</dd></div><div><dt>Used by</dt>
    <dd>${who}</dd></div><div><dt>Take care</dt>
    <dd>${risk}</dd></div></dl><span>${b}</span></a>`,
    ).join('')}</div>`;
  openBand();
}

/* ---------- about ---------- */
function about() {
  app.innerHTML =
    bandHTML(
      'Made by Zikra Haroon.',
      `BS Mathematics, semester VII${ROLL ? ', roll number ' + ROLL : ''}. Centre for Advanced Studies in Pure and Applied Mathematics, Bahauddin Zakariya University, Multan.`,
      SCHEMES.paper,
      'initials',
      `<a class="btn main" href="${REPO}" target="_blank" rel="noopener">See the code on GitHub</a>`,
    ) +
    `<div class="sheet tight about">
    <h2 style="margin-top:0">What this is</h2>
    <p>An entry for the Machine Learning Website Competition 2026 of MATH 461, Fundamentals of Machine Learning, taught by Prof. Dr. Imran Javaid. It covers the 19 topics of the revised course. Its aim is that a visitor leaves having changed something, seen what happened, and understood why.</p></div>`;
  openBand();
}

/* ---------- the menu ---------- */
const MENU = [
  [
    'Learn',
    [
      ['All 19 experiments', '#/experiments'],
      ['Foundations', '#/topic/foundations'],
      ['Data laboratory', '#/topic/data'],
      ['Supervised learning', '#/topic/supervised'],
      ['Unsupervised learning', '#/topic/unsupervised'],
      ['Python and scikit&#8209;learn', '#/python'],
    ],
  ],
  [
    'Play',
    [
      ['Visualization gallery', '#/labs/2d'],
      ['Animation laboratory', '#/labs/animation'],
      ['Simulation laboratory', '#/labs/simulation'],
      ['What-if playground', '#/labs/what-if'],
      ['Assessment centre', '#/practice'],
    ],
  ],
  [
    'Use',
    [
      ['Digital tools', '#/tools'],
      ['Comparison workbench', '#/compare'],
      ['Semester project', '#/project'],
      ['Real-world applications', '#/uses'],
      ['Dataset repository', '#/data'],
      ['About', '#/about'],
    ],
  ],
];
$('#menu').innerHTML =
  `<div class="mtop"><a class="name" href="#/">MATH 461</a><button class="btn" id="mx">Close</button></div><nav aria-label="All sections">${MENU.map(
    ([t, L]) => `<section>
  <h2>${t}</h2>
  <ul>${L.map(([n, h]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul></section>`,
  ).join('')}</nav>`;
$('#mb').onclick = () => $('#menu').showModal();
$('#mx').onclick = () => $('#menu').close();
$('#menu').addEventListener('click', e => {
  if (e.target.closest('a')) $('#menu').close();
});
