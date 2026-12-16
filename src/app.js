/* Pages, navigation and the margin line that joins equations to the figure. */
const app = $('#page'),
  leader = $('#leader');
const rich = s =>
  s.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => tex(m, true)).replace(/\$([^$]+?)\$/g, (_, m) => tex(m));
let fig = null,
  active = null;
const doneMap = () => store.get('done', {});
const today = () =>
  new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const download = (name, text, type = 'text/plain') => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
const sourceOf = n => {
  const v = ML[n];
  if (typeof v === 'function') {
    const s = v.toString();
    return s.startsWith('function') ? s : `const ${n} = ${s};`;
  }
  return (
    `const ${n} = {\n` +
    Object.entries(v)
      .map(([k, f]) => `  ${k}: ${f}`)
      .join(',\n') +
    '\n};'
  );
};

/* ---------- home ---------- */
const scheme = id => LOOK[id][0];
const CHAPTERS = [
  { shape: 'cloud', s: 'paper', yaw: -0.5, pitch: 0.2 },
  { shape: 'bowl', s: 'blue', yaw: 0.4, pitch: 0.34 },
  { shape: 'clusters', s: 'yellow', yaw: 0, pitch: 0.25 },
  { shape: 'forest', s: 'green', yaw: -0.1, pitch: 0.08 },
  { shape: 'roll', s: 'pink', yaw: -0.7, pitch: 0.25 },
  { shape: 'face', s: 'ink', yaw: -0.35, pitch: 0.05 },
];
/* The home page: six bead scenes, the aims, the gallery, the tools and the last scene. */
function home() {
  const cards = MODULES.map(m => card(m));
  app.innerHTML =
    filmHTML(
      [
        [
          'h1',
          'Machines learn by being wrong.',
          'Nineteen experiments in machine learning that you can push, drag and break.',
          ['Start with the project', '#/project'],
        ],
        [
          'h2',
          'Stuck? Add a dimension.',
          'Two classes that no line can split. Lift them into a bowl, and one flat cut does it.',
          ['Open feature engineering', '#/m/features'],
        ],
        [
          'h2',
          'Find the crowds nobody named.',
          'Six groups, no labels. k-means coloured every bead.',
          ['Open k-means', '#/m/kmeans'],
        ],
        [
          'h2',
          'One tree guesses. A forest votes.',
          'Each tree sees different data. Their mistakes cancel.',
          ['Open random forests', '#/m/forest'],
        ],
        [
          'h2',
          'Unroll what looks tangled.',
          'Measure along the sheet, not through it, and the roll lies flat.',
          ['Open manifold learning', '#/m/manifold'],
        ],
        [
          'h2',
          'A face is just numbers.',
          'Brightness becomes height. A detector learns the pattern, never the person.',
          ['Open face detection', '#/m/face'],
        ],
      ],
      'Move to push the beads. Click to scatter them.',
      '<a class="btn jump" href="#gallery">Skip to the 19 experiments</a>',
    ) +
    `<section class="wrap goals"><h2 class="xl">Do not read about machine learning. Do it.</h2>
    <div class="two">
    <p class="lead">This site teaches the 19 topics of MATH 461 by letting you change things: the data, the settings, the rules. Each change is computed again in front of you. It was made by Zikra Haroon${ROLL ? ` (${ROLL})` : ''}, BS Mathematics, semester VII, CASPAM, Bahauddin Zakariya University.</p>
    <div><h3 style="margin-top:0">After your visit you can</h3><ul class="can">${[
      ['say what each method minimises, and derive it', '#/topic/foundations'],
      ['follow an algorithm step by step until it stops', '#/labs/animation'],
      ['predict what a setting will do, then check', '#/labs/what-if'],
      ['compare models fairly and choose one', '#/compare'],
      ['use a trained model, and say when not to trust it', '#/tools'],
      ['write the same thing in Python', '#/python'],
    ]
      .map(([t, h]) => `<li><a href="${h}">${t}</a></li>`)
      .join('')}</ul></div></div></section>
    <section class="wrap" id="gallery"><h2 class="xl">Nineteen experiments. All of them move.</h2>
    <div class="pills" role="group" aria-label="Filter experiments"><button aria-pressed="true" data-f="-1">All</button>${GROUPS.map((g, k) => `<button aria-pressed="false" data-f="${k}">${g}</button>`).join('')}</div>
    <div class="grid">${cards.join('')}</div></section>
    <section class="wrap" id="toolkit"><h2 class="xl">Now use it on something real.</h2>
    <div class="grid">${toolCards()}</div></section>
    <section class="close"><div class="finale"><canvas aria-hidden="true"></canvas>
    <h2 class="xl">649 students. 100 failed. Who would you have helped?</h2>
    <p>Every bead is one real student. Pink ones failed the course.</p><a class="btn" href="#/project">Open the project</a></div>
    <dl><div><dt>Made by</dt><dd>Zikra Haroon${ROLL ? ', ' + ROLL : ''}</dd></div><div>
    <dt>Course</dt><dd>MATH 461, Fundamentals of Machine Learning</dd></div><div><dt>Class</dt>
    <dd>BS Mathematics VII, Fall 2026</dd></div><div><dt>Submitted to</dt>
    <dd>Prof. Dr. Imran Javaid, CASPAM, BZU</dd></div></dl><small>Course order and notation follow the MATH 461 Machine Learning Studio by Prof. Dr. Imran Javaid. The site was developed with AI assistance; see <a href="${REPO}#ai-use" target="_blank" rel="noopener">how it was used and checked</a>. Sources of the <a href="#/data">five datasets</a>. <a href="${REPO}" target="_blank" rel="noopener">Code on GitHub</a>.</small></section>`;
  film($('.film'), CHAPTERS);
  $$('.cap h1,.cap h2').forEach(kinetic);
  const F = $('.finale'),
    B = (headBeads = new Beads($('canvas', F), {
      n: 700,
      size: 0.29,
      spin: 0.05,
      off: [0.48, 0.02],
      zoom: 0.76,
    }));
  B.bg = rgb(SCHEMES.blue.bg);
  B.yaw = -0.12;
  B.pitch = 0.03;
  B.sway = true;
  B.ease = 1.3;
  B.pair('closing', 'blue', 'fallen', 'blue');
  new IntersectionObserver(
    e => {
      B.target = e[0].isIntersecting ? 1 : 0;
    },
    { threshold: 0.7 },
  ).observe(F);
  const G = $('#gallery'),
    lay = f =>
      layout(
        $$('.card', G).filter(c => {
          c.hidden = f >= 0 && +c.dataset.g !== f;
          return !c.hidden;
        }),
      );
  lay(-1);
  $$('.pills button').forEach(
    b =>
      (b.onclick = () => {
        $$('.pills button').forEach(x => x.setAttribute('aria-pressed', x === b));
        lay(+b.dataset.f);
        const g = $('.grid', G);
        g.classList.remove('sift');
        void g.offsetWidth;
        g.classList.add('sift');
      }),
  );
  hang(G, MODULES.map(posterOf));
  const T = $('#toolkit');
  layout($$('.card', T));
  hang(
    T,
    TOOLS.map(t => [t.lab, t.s]),
  );
}

/* ---------- one experiment ---------- */
function experiment(id, go) {
  const i = MODULES.findIndex(m => m.id === id),
    m = MODULES[i];
  if (!m) return home();
  const opts = m.quiz[1],
    next = MODULES[i + 1],
    code =
      m.fns.map(sourceOf).join('\n\n') +
      (m.own === 'parseTable' ? parseTable.toString() + '\n\nconst toNumber = ' + toNumber.toString() : '');
  app.innerHTML =
    filmHTML(
      [
        ['h1', m.t, m.start],
        ['h2', m.short + '.', m.what, ['Open the laboratory', '#lab']],
      ],
      'Move to push the beads. Click to scatter them.',
    ) +
    `<div class="spread" id="lab"><section class="left" aria-label="Figure">
    <div class="fig"></div></section><div class="margin" aria-hidden="true"></div>
    <article class="right">
    <h2 style="margin-top:0">The idea</h2>
    <dl class="five"><dt>What</dt><dd>${m.what}</dd><dt>Why</dt><dd>${m.why}</dd><dt>How</dt>
    <dd>${m.how}</dd><dt>Where</dt><dd>${m.where}</dd><dt>When</dt><dd>${m.when}</dd></dl>
    <h2>Symbols used here</h2><dl class="notation">${m.notation
      .map(
        ([a, b]) => `<div>
    <dt>${rich(a)}</dt><dd>${rich(b)}</dd></div>`,
      )
      .join('')}</dl>
    <section data-sec="model"><h2>The model</h2>
    <p class="ui faint">Underlined symbols are linked to the figure. Point at one to find it there.</p>${rich(m.model)}</section>
    <section data-sec="derivation"><h2>Where it comes from</h2>${rich(m.derivation)}</section>
    <section data-sec="example"><h2>By hand</h2>${rich(m.example)}</section>
    <section data-sec="advanced"><h2>Going further</h2>${rich(m.advanced)}</section>
    <h2>In the laboratory</h2><p>${m.lab}</p>
    <section class="ab" id="ab"><h2>What if?</h2>
    <p>${m.whatif}</p><label class="ui" for="note">Write your prediction before you touch anything</label><textarea id="note" placeholder="I expect … because …"></textarea>
    <div class="row"><button class="btn" data-pin="A">Pin as A</button><button class="btn" data-pin="B">Pin as B</button><button class="btn" data-export>Export notes</button><span class="ui faint" role="status"></span></div>
    <div class="scroll" id="abt"></div><details><summary>Compare with our explanation</summary>
    <p>${m.explain}</p></details></section>
    ${careHTML(id)}
    <h2>Practice</h2>${m.practice
      .map(
        ([q, a], k) => `<p><b>${k + 1}.</b> ${rich(q)}</p>
    <details><summary>Show the solution</summary><p>${rich(a)}</p></details>`,
      )
      .join('')}
    <h2>The code behind this figure</h2>
    <details><summary>View our implementation, written without any ML library</summary><pre tabindex="0"><code>${esc(code)}</code></pre></details>
    <details><summary>The same idea in Python with scikit-learn</summary><pre tabindex="0"><code>${esc(pyFull(m))}</code></pre><button class="plain" data-copy>Copy the Python code</button></details>
    <section class="quiz"><h2>Check yourself</h2>
    <p>${m.quiz[0]}</p>${opts.map((o, k) => `<button class="btn" data-k="${k}">${o}</button>`).join('')}<p role="status" class="ui"></p></section>
    <div class="row" style="margin-top:2em"><button class="btn main" data-done></button></div>
    <h2>Further reading</h2><p>${m.read}</p>
    </article></div><a class="nextup" href="#/${next ? 'm/' + next.id : 'project'}" style="background:${SCHEMES[next ? scheme(next.id) : 'paper'].bg};color:${SCHEMES[next ? scheme(next.id) : 'paper'].ink}"><span>${next ? 'Next, experiment ' + (i + 2) : 'Next, the project'}</span>
    <div class="xl">${next ? next.t : 'Who needs help before the exam?'}</div></a>`;
  const right = $('.right'),
    labs = LABS[id];
  const bind = root =>
    $$('[data-term]', root).forEach(e => {
      const t = e.dataset.term,
        go = v => () => {
          if (v && !fig.lab.terms?.some(x => x[0] === t)) {
            const k = labs.findIndex(l => l.terms?.some(x => x[0] === t));
            if (k >= 0) fig.show(k);
          }
          fig.hover = v;
          fig.draw();
        };
      e.onpointerenter = e.onclick = go(t);
      e.onpointerleave = go(null);
    });
  fig = new Figure($('.fig'), labs, {
    onhi: t => {
      $$('.right [data-term]').forEach(e => e.classList.toggle('on', !!fig?.hover && e.dataset.term === t));
      drawLeader();
    },
  });
  fig.bindTerms = bind;
  bind(right);
  fig.draw();
  const L = LOOK[id],
    flat = {
      face: 1,
      scan: 1,
      markup: 1,
      table: 1,
      matrix: 1,
      moons: 1,
      query: 1,
      question: 1,
      signs: 1,
      pipe: 1,
      bell: 1,
      uneven: 1,
    },
    view = n => ({ yaw: flat[n] ? -0.3 : -0.55, pitch: flat[n] ? 0.08 : 0.34 });
  film($('.film'), [
    { shape: L[1], s: L[0], ...view(L[1]) },
    { shape: L[2], s: L[0], ...view(L[2]) },
  ]);
  $$('.cap h1,.cap h2').forEach(kinetic);
  if (!REDUCED.matches) {
    const f = fig,
      io = new IntersectionObserver(
        e => {
          if (e[0].isIntersecting) {
            io.disconnect();
            if (f === fig && f.N > 1 && !f.playing) {
              f.go(0);
              f.play(true);
            }
          }
        },
        { threshold: 0.55 },
      );
    io.observe($('.stage'));
  }
  /* what-if panel */
  const key = 'ab-' + id,
    rec = store.get(key, { A: null, B: null, note: '' }),
    status = $('#ab [role=status]'),
    note = $('#note');
  note.value = rec.note;
  const val = v => (typeof v === 'number' ? fmt(v) : v === undefined ? '' : v),
    table = () => {
      if (!rec.A && !rec.B) {
        $('#abt').innerHTML =
          '<p class="ui faint">Pin the present state as A, change one thing, then pin B.</p>';
        return;
      }
      const keys = k => [...new Set([...Object.keys(rec.A?.[k] || {}), ...Object.keys(rec.B?.[k] || {})])],
        row = k => n => {
          const a = rec.A?.[k][n],
            b = rec.B?.[k][n],
            d = typeof a === 'number' && typeof b === 'number' ? b - a : null;
          return k === 'params' && rec.A && rec.B && a === b
            ? ''
            : `<tr><td>${esc(n)}</td><td>${esc(val(a))}</td><td>${esc(val(b))}</td>
            <td>${d === null ? '' : (d > 0 ? '+' : '') + fmt(d)}</td></tr>`;
        },
        ch = keys('params').filter(n => rec.A && rec.B && rec.A.params[n] !== rec.B.params[n]);
      $('#abt').innerHTML = `<table><thead>
        <tr><th>${esc((rec.B || rec.A).figure)}</th><th>A</th><th>B</th><th>B − A</th></tr></thead>
        <tbody>${keys('params').map(row('params')).join('')}${keys('results').map(row('results')).join('')}</tbody></table>${rec.A && rec.B ? `<p class="ui">${ch.length === 1 ? `You changed only “${ch[0]}”, so every other difference comes from it.` : ch.length ? `You changed ${ch.length} things, so you cannot tell which one caused the difference.` : 'A and B have the same settings.'}</p>` : ''}`;
    };
  const keep = msg => {
    status.textContent = store.set(key, rec)
      ? msg
      : 'This browser blocks storage, so notes last until you leave the page.';
  };
  $$('[data-pin]').forEach(
    b =>
      (b.onclick = () => {
        rec[b.dataset.pin] = fig.snapshot();
        table();
        keep('Pinned ' + b.dataset.pin + '.');
      }),
  );
  note.oninput = () => {
    rec.note = note.value;
    keep('Saved in this browser.');
  };
  table();
  $('[data-export]').onclick = () => {
    const sh = k =>
      rec[k]
        ? `Figure: ${rec[k].figure}\n` +
          Object.entries({ ...rec[k].params, ...rec[k].results })
            .map(([a, b]) => `  ${a}: ${val(b)}`)
            .join('\n')
        : '  not pinned';
    download(
      `experiment-${i + 1}-notes.txt`,
      `MATH 461, experiment ${i + 1}: ${m.t}\nZikra Haroon, ${today()}\n\nQuestion\n${m.whatif}\n\nPrediction and observation\n${note.value || '(empty)'}\n\nScenario A\n${sh('A')}\n\nScenario B\n${sh('B')}\n`,
    );
    status.textContent = 'Notes exported.';
  };
  $('[data-copy]').onclick = async e => {
    try {
      await navigator.clipboard.writeText(pyFull(m));
      e.target.textContent = 'Copied';
    } catch {
      e.target.textContent = 'Select the code and copy it';
    }
  };
  $$('.quiz button').forEach(
    b =>
      (b.onclick = () => {
        const ok = +b.dataset.k === m.quiz[2];
        $$('.quiz button').forEach(x => x.classList.remove('right-answer', 'wrong-answer'));
        b.classList.add(ok ? 'right-answer' : 'wrong-answer');
        $('.quiz [role=status]').textContent =
          (ok ? 'Correct. ' : 'Not this one. ') +
          (ok ? m.quiz[3] : 'Look at the model and the figure again, then try another answer.');
      }),
  );
  const d = $('[data-done]'),
    lab = () => {
      d.textContent = doneMap()[id] ? `Completed on ${doneMap()[id]}. Undo` : 'Mark as completed';
    };
  lab();
  d.onclick = () => {
    const o = doneMap();
    if (o[id]) delete o[id];
    else o[id] = today();
    store.set('done', o);
    lab();
  };
  if (go) {
    const k = +go - 1;
    if (labs[k]) fig.show(k);
    setTimeout(() => $(go === 'what-if' ? '#ab' : '#lab')?.scrollIntoView({ behavior: 'instant' }), 30);
  }
}
/* The margin line: the equation being read is tied to its place in the figure. */
function readEquation() {
  if (!fig || !$('.right')) return;
  const H = innerHeight,
    small = innerWidth <= 900,
    eq =
      $$('.right section[data-sec] .katex-display, .right section[data-sec] p')
        .filter(e => $('[data-term]', e))
        .map(e => ({ e, r: e.getBoundingClientRect() }))
        .filter(o => o.r.bottom > H * (small ? 0.5 : 0.12) && o.r.top < H * 0.86)
        .sort(
          (a, b) =>
            Math.abs((a.r.top + a.r.bottom) / 2 - H * 0.45) - Math.abs((b.r.top + b.r.bottom) / 2 - H * 0.45),
        )[0]?.e || null;
  if (eq !== active) {
    active = eq;
    const has = (l, t) => l.terms?.some(x => x[0] === t);
    let term = null;
    if (eq) {
      const ts = $$('[data-term]', eq).map(e => e.dataset.term),
        sec = eq.closest('section'),
        mark = [...$$('[data-fig]', sec)].filter(e => e === eq || e.compareDocumentPosition(eq) & 4).at(-1),
        k = mark ? +mark.dataset.fig : fig.labs.findIndex(l => ts.some(t => has(l, t)));
      if (k >= 0 && k !== fig.i && k < fig.labs.length && !fig.playing) fig.show(k);
      term = ts.find(t => has(fig.lab, t)) || null;
    }
    fig.scrollTerm = term;
    fig.draw();
  } else drawLeader();
}
function drawLeader() {
  if (!leader) return;
  const m = $('.margin'),
    t = fig?.term,
    a = t && fig.plot.anchors?.[t];
  if (
    !m ||
    !a ||
    !active?.isConnected ||
    innerWidth <= 900 ||
    (fig.hover && !$(`[data-term="${t}"]`, active))
  ) {
    leader.innerHTML = '';
    return;
  }
  const el = $(`[data-term="${t}"]`, active),
    r = el.getBoundingClientRect(),
    c = fig.canvas.getBoundingClientRect(),
    x = m.getBoundingClientRect().left,
    y = active.getBoundingClientRect(),
    yy = clamp(r.bottom + 3, 60, innerHeight - 6);
  if (r.bottom < 60 || r.top > innerHeight) {
    leader.innerHTML = '';
    return;
  }
  leader.innerHTML = `<path d="M${r.left} ${yy} H${x} L${c.left + a[0]} ${c.top + a[1]}"/>
  <circle cx="${x}" cy="${yy}" r="5"/>
  <circle cx="${c.left + a[0]}" cy="${c.top + a[1]}" r="3.5"/>`;
}

/* ---------- routing ---------- */
/* Every entry in the browser's history gets a key, and its scroll position is kept under that key, so Back returns to the same place. */
const places = { at: {}, key: null, y: 0 };
history.scrollRestoration = 'manual';
addEventListener(
  'scroll',
  () => {
    places.y = scrollY;
  },
  { passive: true },
);
function arrive() {
  // called on every page change; returns the saved position, or null for a new visit
  if (places.key) places.at[places.key] = places.y;
  const old = history.state?.key;
  places.key = old || Date.now() + '-' + Math.random();
  if (!old) history.replaceState({ key: places.key }, '');
  return places.at[places.key] ?? null;
}
function notFound() {
  app.innerHTML = bandHTML(
    'This page does not exist.',
    'The address may be mistyped, or the page may have moved. Nothing is broken.',
    SCHEMES.sky,
    'question',
    '<div class="row"><a class="btn main" href="#/">Go to the home page</a><a class="btn" href="#/experiments">See the 19 experiments</a></div>',
  );
  openBand();
}
/* True when the address names something that exists. */
const known = (p, a) =>
  !p ||
  p === 'experiments' ||
  (Object.hasOwn(PAGES, p) &&
    (p === 'm'
      ? MODULES.some(m => m.id === a)
      : !a || { tools: TOOLPAGES, compare: BENCH, labs: KINDS, topic: TOPICS }[p]?.[a] !== undefined));
const PAGES = {
  m: experiment,
  project: () => Project.page(),
  tools: a => (TOOLPAGES[a] || tools)(),
  compare,
  labs,
  topic,
  practice,
  python,
  data: datasets,
  uses,
  about,
};
const NAMES = {
    project: 'The student project',
    tools: 'Digital tools',
    compare: 'Comparison workbench',
    labs: 'Laboratories',
    practice: 'Assessment centre',
    python: 'Python and scikit-learn',
    data: 'Dataset repository',
    uses: 'Real-world applications',
    about: 'About',
  },
  BAND = {
    tools: 'ink',
    compare: 'yellow',
    labs: 'sky',
    topic: 'blue',
    practice: 'pink',
    python: 'green',
    data: 'yellow',
    uses: 'blue',
  };
function route() {
  const h = location.hash;
  if (h && !h.startsWith('#/') && route.ran) return;
  const back = arrive();
  const [p, a, b] = h.replace(/^#\/?/, '').split('/');
  $('#menu').open && $('#menu').close();
  if (fig) {
    fig.play(false);
    fig = null;
  }
  active = null;
  headBeads?.free();
  headBeads = null;
  leader.innerHTML = '';
  $('.bar').classList.remove('over');
  scrollTo({ top: 0, behavior: 'instant' });
  Groups.you = DigitMap.you = null;
  const ok = known(p, a);
  (ok ? PAGES[p] || home : notFound)(a, b);
  $('#foot').hidden = ok && (!p || p === 'experiments');
  $$('.bar nav a').forEach(x => x.removeAttribute('aria-current'));
  $(`.bar nav a[data-p="${['m', 'topic', 'labs'].includes(p) ? 'home' : p}"]`)?.setAttribute(
    'aria-current',
    'page',
  );
  $$('#menu nav a').forEach(x => {
    const t = x.getAttribute('href').slice(2).split('/');
    if (t[0] === (p === 'm' ? 'experiments' : p) && (!t[1] || t[1] === a))
      x.setAttribute('aria-current', 'page');
    else x.removeAttribute('aria-current');
  });
  document.title =
    (!ok
      ? 'Page not found'
      : p === 'm'
        ? MODULES.find(m => m.id === a)?.t
        : p === 'topic'
          ? (TOPICS[a] || TOPICS.foundations)[0]
          : NAMES[p] || 'Machines learn by being wrong') + ' | MATH 461';
  if (route.ran) app.focus({ preventScroll: true });
  route.ran = true;
  const go = y => scrollTo({ top: y, behavior: 'instant' });
  if (back) {
    go(back);
    setTimeout(() => go(back), 60);
  } else if (p === 'experiments') setTimeout(() => $('#gallery').scrollIntoView({ behavior: 'instant' }), 60);
}
/* Colour floods out from the place that was clicked, then the new page is underneath. */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const h = a.getAttribute('href');
  if (!h.startsWith('#/')) {
    e.preventDefault();
    const t = $(h);
    if (t) {
      t.scrollIntoView({ behavior: REDUCED.matches ? 'auto' : 'smooth' });
    }
    return;
  }
  if (h === '#/experiments') {
    e.preventDefault();
    const go = () => $('#gallery').scrollIntoView({ behavior: 'instant' });
    if ($('#gallery')) return go();
    location.hash = '#/';
    setTimeout(go, 60);
    return;
  }
  if (REDUCED.matches || h === location.hash) return;
  e.preventDefault();
  const id = h.split('/')[2],
    pg = h.split('/')[1],
    s =
      SCHEMES[
        pg === 'm' ? scheme(id) : pg === 'tools' && id ? TOOLS.find(t => t.id === id).s : BAND[pg] || 'paper'
      ],
    w = document.createElement('div');
  w.className = 'wipe';
  w.style.cssText = `background:${s.bg};--x:${e.clientX || innerWidth / 2}px;--y:${e.clientY || innerHeight / 2}px`;
  document.body.append(w);
  setTimeout(() => {
    location.hash = h;
    setTimeout(() => {
      w.classList.add('out');
      setTimeout(() => w.remove(), 420);
    }, 90);
  }, 450);
});
const setTheme = t => {
  document.documentElement.dataset.theme = t;
  store.set('theme', t);
  readInks();
  $('#theme').setAttribute('aria-label', t === 'dark' ? 'Use the light theme' : 'Use the dark theme');
  if (fig) {
    fig.plot.cache.clear();
    fig.draw();
  }
};
$('#theme').onclick = () => {
  setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
};
addEventListener('hashchange', route);
addEventListener(
  'scroll',
  () => {
    if (!readEquation.q)
      readEquation.q = requestAnimationFrame(() => {
        readEquation.q = 0;
        readEquation();
      });
  },
  { passive: true },
);
addEventListener('resize', drawLeader);
function boot() {
  setTheme(store.get('theme', 'light') === 'dark' ? 'dark' : 'light');
  document.fonts.load('900 92px "Mona Sans Variable"').finally(route);
  document.fonts.ready.then(() => {
    if (fig) fig.draw();
  });
}
