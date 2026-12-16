/* The early-warning project. The learning itself is in study.js. */
const DATA = (() => {
  const rows = Papa.parse($('#student-csv').textContent.trim(), {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
    }).data,
    grades = ['G1', 'G2', 'G3'];
  const cols = (extra = []) =>
    Object.keys(rows[0])
      .filter(k => !grades.includes(k) || extra.includes(k))
      .map(k => ({ name: k, type: typeof rows[0][k] === 'number' ? 'number' : 'category' }));
  return { rows, cols };
})();
const ABOUT = {
  school: 'School: GP (Gabriel Pereira) or MS (Mousinho da Silveira)',
  sex: 'F or M',
  age: 'Age in years',
  address: 'Home: U urban, R rural',
  famsize: 'Family: LE3 up to three, GT3 more',
  Pstatus: 'Parents: T together, A apart',
  Medu: 'Mother’s education, 0 to 4',
  Fedu: 'Father’s education, 0 to 4',
  Mjob: 'Mother’s job',
  Fjob: 'Father’s job',
  reason: 'Reason for choosing the school',
  guardian: 'Guardian',
  traveltime: 'Travel to school, 1 short to 4 long',
  studytime: 'Weekly study, 1 (under 2 h) to 4 (over 10 h)',
  failures: 'Past class failures',
  schoolsup: 'Extra school support',
  famsup: 'Family support',
  paid: 'Extra paid classes',
  activities: 'Activities',
  nursery: 'Attended nursery school',
  higher: 'Wants higher education',
  internet: 'Internet at home',
  romantic: 'In a relationship',
  famrel: 'Family relations, 1 to 5',
  freetime: 'Free time, 1 to 5',
  goout: 'Going out, 1 to 5',
  Dalc: 'Weekday alcohol, 1 to 5',
  Walc: 'Weekend alcohol, 1 to 5',
  health: 'Health, 1 to 5',
  absences: 'Absences',
  G1: 'First period grade, 0 to 20',
  G2: 'Second period grade, 0 to 20',
  G3: 'Final grade, 0 to 20',
};

const LABEL = {
  school: 'School',
  sex: 'Sex',
  age: 'Age',
  address: 'Home area',
  famsize: 'Family size',
  Pstatus: 'Parents together',
  Medu: 'Mother’s education',
  Fedu: 'Father’s education',
  Mjob: 'Mother’s job',
  Fjob: 'Father’s job',
  reason: 'Reason for school',
  guardian: 'Guardian',
  traveltime: 'Travel time',
  studytime: 'Study time',
  failures: 'Past failures',
  schoolsup: 'School support',
  famsup: 'Family support',
  paid: 'Paid classes',
  activities: 'Activities',
  nursery: 'Nursery school',
  higher: 'Wants higher education',
  internet: 'Internet at home',
  romantic: 'In a relationship',
  famrel: 'Family relations',
  freetime: 'Free time',
  goout: 'Going out',
  Dalc: 'Weekday alcohol',
  Walc: 'Weekend alcohol',
  health: 'Health',
  absences: 'Absences',
  G1: 'First period grade (G1)',
  G2: 'Second period grade (G2)',
  G3: 'Final grade (G3)',
};

/* Runs in a worker made from the page's own source, or on the page if the browser refuses. */
const runner = () => ({
  start(args, onstep, cmd = 'fit') {
    const local = () =>
      new Promise((ok, no) =>
        setTimeout(() => {
          try {
            const d = Study.handle(cmd, args);
            this.call = c => Promise.resolve(Study.handle(c));
            ok(d);
          } catch (e) {
            no(e);
          }
        }, 40),
      );
    this.w?.terminate();
    let w;
    try {
      w = new Worker(
        URL.createObjectURL(
          new Blob(
            ['ml', 'bench', 'study'].map(k => $('#src-' + k).textContent + '\n'),
            { type: 'text/javascript' },
          ),
        ),
      );
    } catch {
      return local();
    }
    this.w = w;
    const ask = (cmd, args) =>
      new Promise((ok, no) => {
        w.onmessage = e => {
          const d = e.data;
          if (d.done) ok(d.done);
          else if (d.error) no(new Error(d.error));
          else onstep(d.name, d.f);
        };
        w.onerror = e => {
          e.preventDefault();
          no(Object.assign(new Error('worker'), { worker: true }));
        };
        w.postMessage({ cmd, args });
      });
    this.call = ask;
    return ask(cmd, args).catch(e => {
      if (e.worker) return local();
      throw e;
    });
  },
});
/* One worker each: starting a comparison must not throw away the models trained for the project. */
const Runner = runner(),
  BenchRunner = runner(),
  HomeRunner = runner();
/* Reads a number field. A value outside its limits is marked and explained, and null comes back. */
const numberIn = e => {
  const v = e.value.trim() === '' ? NaN : +e.value,
    ok = v >= +e.min && v <= +e.max;
  let m = e.parentElement.querySelector('.fielderror');
  if (!m) {
    m = document.createElement('small');
    m.className = 'fielderror';
    m.id = 'err-' + Math.random().toString(36).slice(2);
    e.after(m);
  }
  e.setAttribute('aria-invalid', !ok);
  m.textContent = ok
    ? ''
    : `Enter a number from ${(+e.min).toLocaleString('en')} to ${(+e.max).toLocaleString('en')}.`;
  if (ok) e.removeAttribute('aria-describedby');
  else e.setAttribute('aria-describedby', m.id);
  return ok ? v : null;
};

const f3 = v => v.toFixed(3),
  pct0 = v => Math.round(100 * v) + '%';
/* ---------- small SVG charts ---------- */
function chart({
  w = 460,
  h = 330,
  x = [0, 1],
  y = [0, 1],
  xl,
  yl,
  series = [],
  marks = [],
  bars = [],
  fx = pct0,
  fy = pct0,
  title,
  nx = 4,
  ny = 4,
  band = null,
}) {
  const L = 58,
    B = h - 44,
    X = v => L + ((v - x[0]) / (x[1] - x[0])) * (w - L - 14),
    Y = v => B - ((v - y[0]) / (y[1] - y[0])) * (B - 18),
    t = (r, n) => range(n + 1).map(i => r[0] + ((r[1] - r[0]) * i) / n);
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
  <path d="M${L} 18V${B}H${w - 14}" fill="none" stroke="var(--pencil)" stroke-opacity=".6"/>${
    fx
      ? t(x, nx)
          .map(v => `<text class="t" x="${X(v)}" y="${B + 17}" text-anchor="middle">${fx(v)}</text>`)
          .join('')
      : ''
  }${t(y, ny)
    .map(v => `<text class="t" x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${fy(v)}</text>`)
    .join('')}<text x="${w - 14}" y="${h - 6}" text-anchor="end">${xl}</text>
    <text x="${L + 6}" y="14">${yl}</text>${band !== null ? `<path d="M${L} ${Y(band)}H${w - 14}" stroke="var(--pencil)" stroke-dasharray="4 4" stroke-opacity=".6"/>` : ''}
    ${bars.map(b => `<rect x="${X(b.x0) + 1}" y="${Y(b.v)}" width="${Math.max(1, X(b.x1) - X(b.x0) - 2)}" height="${Math.max(0, B - Y(b.v))}" fill="var(--${b.c || 'blue'})" fill-opacity="${b.o || 0.75}"><title>${esc(b.tip || '')}</title></rect>${b.l ? `<text x="${(X(b.x0) + X(b.x1)) / 2}" y="${B + 17}" text-anchor="middle">${esc(b.l)}</text>` : ''}${b.n ? `<text x="${(X(b.x0) + X(b.x1)) / 2}" y="${Y(b.v) - 6}" text-anchor="middle">${esc(b.n)}</text>` : ''}`).join('')}
    ${series.map(s => `<path d="${s.p.map((q, i) => (i ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('')}" fill="none" stroke="var(--${s.c})" stroke-width="${s.w || 2.4}" stroke-linejoin="round" ${s.d ? 'stroke-dasharray="6 5"' : ''} ${s.o ? `stroke-opacity="${s.o}"` : ''}/>`).join('')}${marks.map(m => `<circle cx="${X(m.x)}" cy="${Y(m.y)}" r="7" fill="var(--${m.c || 'blue'})" stroke="var(--page)" stroke-width="2"><title>${esc(m.tip || '')}</title></circle>${m.l ? `<text x="${X(m.x) + 11}" y="${Y(m.y) + (m.dy || 16)}">${esc(m.l)}</text>` : ''}`).join('')}</svg>`;
}
const settingText = h =>
  Object.entries(h)
    .filter(([k]) => k !== 'seed')
    .map(
      ([k, v]) =>
        ({
          C: 'C',
          k: 'k',
          smoothing: 'smoothing',
          depth: 'depth',
          minLeaf: 'smallest leaf',
          trees: 'trees',
        })[k] +
        ' = ' +
        v,
    )
    .join(', ') || 'none';

/* ---------- shared result view ---------- */
function Results(el, res, { rows, pos = 'at risk', neg = 'not at risk', show, sealText, saved }) {
  const st = saved || {
      id: [...res.models].filter(m => m.id !== 'base').sort((a, b) => b.cv.ap.mean - a.cv.ap.mean)[0].id,
      t: null,
      cell: null,
      test: null,
    },
    best = st.id,
    prev = ML.mean(res.yv);
  const M = () => res.models.find(m => m.id === st.id),
    listeners = [];
  el.innerHTML = `<h2>Compare the models</h2>
  <p>${pct(prev)} of the validation rows are ${pos}. A model that flags nobody already has ${pct(1 - prev)} accuracy, so rank by how well the models order cases. Average precision summarises the precision–recall curve; guessing scores ${fmt(prev, 2)}.</p>
  <div class="scroll"><table id="rt"><thead>
  <tr><th>Model</th><th>Setting chosen on validation</th>
  <th class="n">Average precision, validation</th><th class="n">Same, 5-fold on training rows</th>
  <th class="n">ROC AUC, validation</th><th class="n">On its own training rows</th>
  <th class="n">Time to fit</th></tr></thead>
  <tbody>${res.models
    .map(
      m => `<tr><td>${m.name}</td><td>${settingText(m.h)}</td>
  <td class="n">${f3(m.ap)}</td>
  <td class="n">${m.cv ? `${f3(m.cv.ap.mean)} ± ${f3(m.cv.ap.sd)}` : '—'}</td>
  <td class="n">${f3(m.auc)}</td><td class="n">${f3(m.train)}</td>
  <td class="n">${m.id === 'base' ? '—' : m.ms < 1 ? '<1 ms' : Math.round(m.ms) + ' ms'}</td></tr>`,
    )
    .join('')}</tbody></table></div>
    <p>The ± is the standard deviation over the five folds. Where two models differ by less than that, this table cannot say which is better. A large gap between the training column and the others is overfitting.</p>
    <h2>Drag the line. Change who gets help.</h2>
    <p>Each bead is one validation student, lined up from the lowest score to the highest. Everyone to the right of the line is flagged. Pink beads are mistakes.</p>
    <div class="row"><label class="ui">Model <select id="rm">${res.models
      .filter(m => m.id !== 'base')
      .map(m => `<option value="${m.id}" ${m.id === st.id ? 'selected' : ''}>${m.name}</option>`)
      .join(
        '',
      )}</select></label><label class="ui" style="flex:1;min-width:220px;max-width:440px">Flag when the score is at least <output id="rto"></output><input type="range" id="rth" min="0" max="1" step="any"></label></div>
      <div class="swarm" id="rsw"></div><div class="two three"><div><div id="rcm"></div>
      <p class="ui" id="rsc"></p></div><div id="rroc"></div><div id="rpr"></div></div>
      <div id="rlist"></div><div id="rx"></div>
    <h2>Open the test set</h2><div class="seal" id="seal">
    <p><b>The ${res.split.te.length} test rows are still sealed.</b> ${sealText}</p><button class="btn main" id="open">Open the test set once</button></div>`;
  const draw = () => {
    const m = M(),
      hi = Math.max(...m.val),
      lo = Math.min(...m.val);
    if (st.t === null) {
      const c = ML.rankCurve(res.yv, m.val).slice(1);
      st.t = c.reduce(
        (a, q) => {
          const f = (2 * q.precision * q.recall) / (q.precision + q.recall || 1);
          return f > a.f ? { f, t: q.t } : a;
        },
        { f: -1 },
      ).t;
    }
    const pos01 = (st.t - lo) / (hi - lo || 1);
    $('#rth', el).value = pos01;
    $('#rto', el).textContent = fmt(st.t) + (m.id === 'svm' ? ' (a squashed margin, not a probability)' : '');
    const c = ML.confusion(res.yv, m.val, st.t),
      s = ML.scores(c),
      cell = (k, n, l, e) =>
        `<button data-c="${k}" class="${e ? 'err' : ''}" aria-pressed="${st.cell === k}"><b>${n}</b>${l}</button>`,
      cv = ML.rankCurve(res.yv, m.val);
    $('#rcm', el).innerHTML = `<table class="cm"><tbody><tr><th></th><th>Flagged</th><th>Not flagged</th></tr>
      <tr><th>Really ${pos}</th><td>${cell('tp', c.tp, 'found', 0)}</td><td>${cell('fn', c.fn, 'missed', 1)}</td></tr>
      <tr><th>Really ${neg}</th><td>${cell('fp', c.fp, 'false alarm', 1)}</td>
      <td>${cell('tn', c.tn, 'rightly left', 0)}</td></tr></tbody></table>
      <p class="ui faint">Select a count to see who is in it.</p>`;
    $$('#rcm button', el).forEach(
      b =>
        (b.onclick = () => {
          st.cell = st.cell === b.dataset.c ? null : b.dataset.c;
          draw();
        }),
    );
    $('#rsc', el).innerHTML =
      `Precision <b>${pct(s.precision)}</b>, recall <b>${pct(s.recall)}</b>, F1 <b>${fmt(s.f1)}</b>, accuracy <b>${pct(s.accuracy)}</b>`;
    const W = 1100,
      order = m.val.map((v, i) => i).sort((a, b) => m.val[a] - m.val[b]),
      rank = [],
      K = 46,
      X = v => 30 + (m.val.filter(q => q < v).length / m.val.length) * (W - 60),
      count = {},
      at =
        (order.forEach((i, r) => {
          rank[i] = r;
        }),
        m.val.map((v, i) => {
          const y = res.yv[i],
            k = Math.min(K - 1, Math.floor((rank[i] / m.val.length) * K)),
            n = (count[k + '_' + y] = (count[k + '_' + y] || 0) + 1);
          return [k, y, n, v];
        })),
      tall = y => Math.max(1, ...at.filter(q => q[1] === y).map(q => q[2])),
      step = Math.min(22, 250 / (tall(1) + tall(0))),
      mid = 48 + tall(1) * step,
      H = mid + tall(0) * step + 44;
    $('#rsw', el).innerHTML =
      `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Each validation student placed by score">
      <defs>${['red', 'c0', 'c1']
        .map(
          k => `<radialGradient id="g-${k}" cx=".34" cy=".28" r=".8">
      <stop offset="0" stop-color="#fff" stop-opacity=".9"/>
      <stop offset=".34" stop-color="var(--${k})"/>
      <stop offset="1" stop-color="color-mix(in srgb,var(--${k}) 68%,#000)"/></radialGradient>`,
        )
        .join('')}</defs>
      <rect x="${X(st.t)}" width="${W - X(st.t)}" height="${H}" fill="var(--mark)" fill-opacity=".35"/>
      <line x1="${X(st.t)}" x2="${X(st.t)}" y1="0" y2="${H}" stroke="var(--pencil)" stroke-width="3"/>${at.map(([k, y, n, v]) => `<circle cx="${30 + ((k + 0.5) / K) * (W - 60)}" cy="${y ? mid - n * step : mid + n * step}" r="${step * 0.47}" fill="url(#g-${v >= st.t !== !!y ? 'red' : y ? 'c1' : 'c0'})"><title>${fmt(v)}</title></circle>`).join('')}<circle cx="${X(st.t)}" cy="${mid}" r="14" fill="var(--pencil)"/>
      <path d="M${X(st.t) - 6} ${mid}l4 -4m-4 4l4 4M${X(st.t) + 6} ${mid}l-4 -4m4 4l-4 4" stroke="var(--page)" stroke-width="2" fill="none"/>
      <text x="${W - 14}" y="24" text-anchor="end">Really ${pos}</text>
      <text x="${W - 14}" y="${H - 12}" text-anchor="end">Really ${neg}</text></svg>`;
    const me = { x: s.fpr, y: s.recall, c: 'green', tip: 'current threshold' };
    $('#rroc', el).innerHTML = chart({
      title: 'ROC curve on validation rows',
      xl: 'false alarms among ' + neg,
      yl: 'recall',
      series: [
        {
          p: [
            [0, 0],
            [1, 1],
          ],
          c: 'pencil',
          d: 1,
          w: 1.2,
          o: 0.6,
        },
        { p: cv.map(q => [q.fpr, q.tpr]), c: 'green' },
      ],
      marks: [me],
    });
    $('#rpr', el).innerHTML = chart({
      title: 'Precision–recall curve on validation rows',
      xl: 'recall',
      yl: 'precision',
      band: prev,
      series: [{ p: cv.slice(1).map(q => [q.recall, q.precision]), c: 'green' }],
      marks: s.precision === null ? [] : [{ x: s.recall, y: s.precision, c: 'green' }],
    });
    if (st.cell) {
      const I = range(res.yv.length)
        .filter(i => (m.val[i] >= st.t ? (res.yv[i] ? 'tp' : 'fp') : res.yv[i] ? 'fn' : 'tn') === st.cell)
        .sort((a, b) => m.val[b] - m.val[a]);
      $('#rlist', el).innerHTML =
        `<h3>${{ tp: 'Found', fn: 'Missed', fp: 'False alarms', tn: 'Rightly left' }[st.cell]}: ${I.length} rows${I.length > 12 ? ', the 12 with the highest scores' : ''}</h3>
        <div class="scroll"><table><thead>
        <tr><th class="n">Row</th><th class="n">Score</th>${show.map(k => `<th>${esc(LABEL[k] || k)}</th>`).join('')}</tr></thead>
        <tbody>${I.slice(0, 12)
          .map(i => {
            const r = rows[res.split.va[i]];
            return `<tr><td class="n">${res.split.va[i] + 1}</td>
            <td class="n">${fmt(m.val[i])}</td>${show.map(k => `<td>${esc(r[k] ?? '')}</td>`).join('')}</tr>`;
          })
          .join('')}</tbody></table></div>`;
    } else $('#rlist', el).innerHTML = '';
    listeners.forEach(f => f());
  };
  $('#rm', el).onchange = e => {
    st.id = e.target.value;
    st.t = null;
    draw();
  };
  $('#rth', el).oninput = e => {
    const v = M().val,
      lo = Math.min(...v),
      hi = Math.max(...v);
    st.t = lo + e.target.value * (hi - lo);
    draw();
  };
  const sw = $('#rsw', el),
    drag = e => {
      const b = sw.getBoundingClientRect(),
        v = [...M().val].sort((x, y) => x - y);
      st.t =
        v[
          clamp(
            Math.round(clamp((((e.clientX - b.left) / b.width) * 1100 - 30) / 1040, 0, 1) * v.length),
            0,
            v.length - 1,
          )
        ];
      draw();
    };
  sw.onpointerdown = e => {
    sw.setPointerCapture(e.pointerId);
    drag(e);
    sw.onpointermove = drag;
  };
  sw.onpointerup = sw.onpointercancel = () => {
    sw.onpointermove = null;
  };
  const opened = () => {
    // the test result belongs to the choice made when the seal was broken
    const T = st.test,
      m = res.models.find(q => q.id === st.sealed.id),
      t = st.sealed.t,
      s = ML.scores(ML.confusion(T.yt, T.scores[m.id], t)),
      v = ML.scores(ML.confusion(res.yv, m.val, t)),
      c = ML.confusion(T.yt, T.scores[m.id], t);
    $('#seal', el).innerHTML =
      `<h3 style="margin-top:0">${m.name}, threshold ${fmt(t)}</h3><div class="scroll"><table>
      <thead><tr><th></th><th class="n">Validation</th><th class="n">Test</th></tr></thead>
      <tbody>${[
        ['Average precision', f3(m.ap), f3(ML.averagePrecision(T.yt, T.scores[m.id]))],
        ['ROC AUC', f3(m.auc), f3(ML.rocAuc(T.yt, T.scores[m.id]))],
        ['Precision', pct(v.precision), pct(s.precision)],
        ['Recall', pct(v.recall), pct(s.recall)],
        ['Accuracy', pct(v.accuracy), pct(s.accuracy)],
      ]
        .map(r => `<tr><td>${r[0]}</td><td class="n">${r[1]}</td><td class="n good">${r[2]}</td></tr>`)
        .join('')}</tbody></table></div>
        <p>On ${T.yt.length} rows that no choice ever touched, the model found ${c.tp} of ${c.tp + c.fn} that were ${pos} and raised ${c.fp} false alarm${c.fp === 1 ? '' : 's'}. With so few positive rows, one case moves recall by ${pct(1 / (c.tp + c.fn))}.</p>
        <p style="margin:0">This is the number to report. If you change the model now and look again, it is no longer a test.</p>`;
  };
  $('#open', el).onclick = async () => {
    const b = $('#open', el),
      sealed = { id: st.id, t: st.t };
    b.disabled = true;
    try {
      st.test = await Runner.call('test');
      st.sealed = sealed;
      if (!b.isConnected) return;
      opened();
      listeners.forEach(f => f());
    } catch (e) {
      b.disabled = false;
      b.insertAdjacentHTML('afterend', `<p class="error">${esc(e.message)}</p>`);
    }
  };
  if (st.test) opened();
  draw();
  return {
    st,
    M,
    draw,
    on: f => {
      listeners.push(f);
      f();
    },
  };
}
const busy = el => {
  el.innerHTML =
    '<p class="ui" role="status" id="ps">Starting…</p><div class="progress"><i id="pb"></i></div>';
  return (n, f) => {
    const a = $('#ps'),
      b = $('#pb');
    if (a) {
      a.textContent =
        n === 'Waiting for more grades'
          ? 'Measuring what waiting for grades would add'
          : 'Training and cross-validating: ' + n;
      b.style.width = 100 * f + '%';
    }
  };
};

/* ---------- the project ---------- */
const STAGES = [
  ['Before any grades', []],
  ['After the first period', ['G1']],
  ['After the second period', ['G1', 'G2']],
];
const Project = {
  kept: null, // the last trained models and the choices made with them, until the browser tab is closed or reloaded
  page() {
    const R = DATA.rows,
      risk = R.filter(r => r.G3 < 10).length,
      num = DATA.cols(['G1', 'G2'])
        .filter(c => c.type === 'number')
        .map(c => c.name),
      corr = k => {
        const a = R.map(r => r[k]),
          b = R.map(r => r.G3),
          m = ML.mean(a),
          n = ML.mean(b);
        return ML.mean(a.map((v, i) => (v - m) * (b[i] - n))) / (ML.sd(a) * ML.sd(b));
      },
      cs = num.map(k => [k, corr(k)]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    app.innerHTML = `${filmHTML([
      ['h1', '649 students.', 'Real records from a Portuguese language course. Every bead is one person.'],
      ['h2', `${risk} of them failed.`, 'In September, nobody knew which ones.'],
      [
        'h2',
        'Past failures say a lot. Not everything.',
        `Left to right: none, one, two, three or more. Of the ${risk} who failed, ${R.filter(r => r.G3 < 10 && !r.failures).length} had a clean record.`,
        ['Find them in time', '#work'],
      ],
    ])}<div class="sheet" id="work"><h2 class="xl">Who do you help first?</h2>
    <p class="lead">A school can offer extra teaching to a few students. Use the records of ${R.length} students to decide whom to ask, early enough to matter.</p>
      <p>A student is <b>at risk</b> when the final grade G3 is below 10 of 20. That is ${risk} students, ${pct(risk / R.length)} of the class. Missing one of them usually costs more than one unnecessary conversation.</p>
      <h2>Explore the records</h2><div class="two"><div><label class="ui">Column <select id="ex">${DATA.cols([
        'G1',
        'G2',
      ])
        .map(
          c =>
            `<option value="${c.name}" ${c.name === 'failures' ? 'selected' : ''}>${LABEL[c.name]}</option>`,
        )
        .join('')}</select></label><p class="ui faint" id="exa" style="margin:.5em 0"></p>
        <div id="exc"></div></div><div>
        <h3 style="margin-top:0">Correlation with the final grade</h3><div class="scroll"><table>
        <tbody>${cs
          .slice(0, 9)
          .map(
            ([k, v]) =>
              `<tr><td>${LABEL[k]}</td><td style="width:52%">
            <svg width="100%" height="16" role="img" aria-label="${fmt(v, 2)}">
            <rect x="${v < 0 ? 50 + 50 * v : 50}%" width="${50 * Math.abs(v)}%" y="2" height="12" fill="var(--${v < 0 ? 'red' : 'blue'})" fill-opacity=".75"/>
            <path d="M0 0" />
            <line x1="50%" x2="50%" y1="0" y2="16" stroke="var(--pencil)"/></svg></td>
            <td class="n">${v.toFixed(2).replace('-', '−')}</td></tr>`,
          )
          .join('')}</tbody></table></div>
        <p class="ui faint">Numeric columns only. Correlation shows association, not cause.</p></div></div>
        <details><summary>All ${Object.keys(ABOUT).length} columns, their meaning and their name in the file</summary>
        <div class="scroll"><table><tbody>${Object.entries(ABOUT)
          .map(([k, v]) => `<tr><td><b>${LABEL[k]}</b></td><td>${v}</td><td class="faint">${k}</td></tr>`)
          .join('')}</tbody></table></div></details>
      <h2>Choose what the model may know</h2>
      <p>G1 and G2 are earlier grades in the same course. With them the final grade is easy to predict, and late: by the second period little of the year is left. The project therefore starts without them.</p>
      <div class="row" id="stg" role="radiogroup" aria-label="When the prediction is made">${STAGES.map(([n], i) => `<button class="btn" role="radio" data-i="${i}" aria-checked="${!i}" aria-pressed="${!i}">${n}</button>`).join('')}</div>
      <p>The rows are split 60, 20 and 20 per cent, keeping the share at risk equal in each part. Means, scales and categories are learned from training rows only. Settings and thresholds are chosen on validation rows.</p><button class="btn main" id="go">Train the seven models</button>
      <div id="run" style="margin-top:1em"></div><div id="res"></div></div>`;
    film(
      $('.film'),
      [
        { shape: 'students', s: 'paper', yaw: 0, pitch: 0 },
        { shape: 'flagged', s: 'ink', yaw: -0.35, pitch: 0.12 },
        { shape: 'sorted', s: 'yellow', yaw: 0, pitch: 0 },
      ],
      { off: [0.46, 0], spin: 0.07, size: 0.86, zoom: 0.74 },
    );
    $$('.film h1,.film h2').forEach(kinetic);
    const ex = () => {
      const k = $('#ex').value,
        c = DATA.cols(['G1', 'G2']).find(c => c.name === k),
        v = R.map(r => r[k]);
      let b;
      if (c.type === 'number' && new Set(v).size > 8) {
        const lo = Math.min(...v),
          hi = Math.max(...v),
          n = 7,
          w = Math.ceil((hi - lo + 1) / n);
        b = range(n)
          .map(i => [lo + i * w, lo + (i + 1) * w - 1])
          .filter(q => q[0] <= hi)
          .map(([p, q]) => [w > 1 ? `${p}–${q}` : String(p), R.filter(r => r[k] >= p && r[k] <= q)]);
      } else
        b = [...new Set(v)].sort((a, b) => (a > b ? 1 : -1)).map(u => [String(u), R.filter(r => r[k] === u)]);
      b = b.filter(q => q[1].length);
      const s = b.map(q => q[1].filter(r => r.G3 < 10).length / q[1].length);
      $('#exa').textContent =
        ABOUT[k] + '. Height: share at risk. The number above a bar is how many students it describes.';
      $('#exc').innerHTML =
        chart({
          title: `Share at risk by ${LABEL[k]}`,
          x: [0, b.length],
          y: [0, 1],
          fx: null,
          xl: '',
          yl: 'at risk',
          band: risk / R.length,
          bars: b.map((q, i) => ({
            x0: i + 0.1,
            x1: i + 0.9,
            v: s[i],
            l: q[0],
            n: String(q[1].length),
            tip: `${LABEL[k]} = ${q[0]}: ${pct(s[i])} of ${q[1].length} students`,
            c: 'red',
            o: q[1].length < 15 ? 0.3 : 0.7,
          })),
        }) +
        '<p class="ui faint">The dashed line is the whole class. Pale bars describe fewer than 15 students, so do not trust them.</p>';
    };
    $('#ex').onchange = ex;
    ex();
    let stage = this.kept?.stage || 0;
    const mark = () =>
      $$('#stg button').forEach((x, i) => {
        x.setAttribute('aria-checked', i === stage);
        x.setAttribute('aria-pressed', i === stage);
      });
    mark();
    $$('#stg button').forEach(
      b =>
        (b.onclick = () => {
          stage = +b.dataset.i;
          mark();
          this.kept = null;
          $('#res').innerHTML = '';
          $('#run').innerHTML = '';
        }),
    );
    if (this.kept) this.results(this.kept.res, stage, this.kept);
    $('#go').onclick = async () => {
      const go = $('#go');
      go.disabled = true;
      this.kept = null;
      $('#res').innerHTML = '';
      const tick = busy($('#run')),
        cols = DATA.cols(STAGES[stage][1]);
      try {
        const res = await Runner.start(
          {
            rows: R,
            y: R.map(r => +(r.G3 < 10)),
            cols,
            seed: 461,
            stages: STAGES.map(([name, g]) => ({ name, cols: DATA.cols(g) })),
          },
          tick,
        );
        this.kept = { res, stage, st: null, cost: {} };
        if (!go.isConnected) return;
        $('#run').innerHTML = '';
        this.results(res, stage, this.kept);
      } catch (e) {
        if (go.isConnected) $('#run').innerHTML = `<p class="error">${esc(e.message)}</p>`;
      }
      go.disabled = false;
    };
  },
  results(res, stage, kept) {
    const el = $('#res'),
      R = DATA.rows,
      W = res.waiting;
    el.innerHTML = `<h2>What waiting would buy</h2><div class="two">
    <div>${chart({ title: 'Average precision of logistic regression at three moments', x: [0, 3], y: [0, 1], fx: null, ny: 5, fy: v => fmt(v, 1), xl: '', yl: 'average precision', band: res.yv.filter(Boolean).length / res.yv.length, bars: W.map((w, i) => ({ x0: i + 0.2, x1: i + 0.8, v: w.ap.mean, c: 'green', o: i === stage ? 0.85 : 0.4, l: ['no grades', 'with G1', 'with G1 and G2'][i], n: w.ap.mean.toFixed(2), tip: w.name })) })}</div>
    <div>
    <p>Logistic regression, five folds on the training rows. Waiting for the first grade raises average precision from ${W[0].ap.mean.toFixed(2)} to ${fmt(W[1].ap.mean, 2)}, and for the second to ${fmt(W[2].ap.mean, 2)}.</p>
    <p>A later warning is more accurate and less useful. You chose <b>${STAGES[stage][0].toLowerCase()}</b>.</p></div></div>
    <div id="shared"></div>`;
    const V = Results($('#shared'), res, {
      rows: R,
      show: ['G3', 'failures', 'absences', 'studytime', 'higher', 'schoolsup', 'school'],
      sealText:
        'Choose your model and threshold above first. Opening the seal shows how that single choice does on students nobody has looked at.',
      saved: kept.st,
    });
    kept.st = V.st;
    const X = $('#rx');
    X.innerHTML = `<h2>Decide whom to invite</h2>
    <p>A threshold is a decision about costs, not about statistics. State yours, and the site finds the cheapest threshold on the validation students.</p>
    <div class="two"><div>
    <div class="fields"><label>Cost of missing a student at risk<input type="number" id="cfn" min="0" max="1000" value="${kept.cost.cfn ?? 8}"></label><label>Cost of an unnecessary meeting<input type="number" id="cfp" min="0" max="1000" value="${kept.cost.cfp ?? 1}"></label><label>Places per 100 students<input type="number" id="cap" min="1" max="100" value="${kept.cost.cap ?? 30}"></label></div>
    <div id="dec" role="status" style="margin-top:1em"></div><button class="btn" id="use">Use this threshold</button></div>
    <div id="decc"></div></div>
      <h2>One student</h2>
      <p>Change the answers of a student and see how the logistic regression responds. Bars show how far each answer moves the log-odds from an average training student.</p>
      <div class="two"><div>
      <div class="row"><button class="btn" id="rnd">Load a validation student</button><span class="ui faint" id="who"></span></div>
      <div class="fields" id="st1"></div><details><summary>The other columns</summary>
      <div class="fields" id="st2"></div></details></div><div>
      <p class="big" id="sp" role="status"></p><div id="sc"></div>
      <p class="ui faint">These are associations in old records. Changing an answer on a form does not change a student’s life, and the model cannot say what would.</p></div></div>
      <h2>Who does it serve badly?</h2>
      <p>Recall by group, at the threshold chosen above. An equal overall score can hide a group whose students are missed more often.</p>
      <div class="scroll" id="fair"></div><h2>Limits</h2><ul>
      <li>The records come from two Portuguese schools, collected before 2008. Nothing here shows that the model works at our university. It would have to be retrained and tested on our own students, with their consent.</li>
      <li>Columns such as sex, parents’ jobs or alcohol use are sensitive. A real system should justify each of them or leave it out.</li>
      <li>The score should start a conversation with a teacher. It should never refuse, rank or punish anyone.</li></ul>`;
    let pick = null;
    const decide = () => {
      const [cfn, cfp, places] = ['cfn', 'cfp', 'cap'].map(i => numberIn($('#' + i)));
      if ([cfn, cfp, places].includes(null)) {
        $('#dec').innerHTML = '<p class="bad">Check the marked fields to see the decision.</p>';
        $('#use').disabled = true;
        return;
      }
      kept.cost = { cfn, cfp, cap: places };
      const m = V.M(),
        n = res.yv.length,
        cap = places / 100,
        pts = [{ t: Infinity, k: 0 }, ...ML.rankCurve(res.yv, m.val).slice(1)].map(q => {
          const c = ML.confusion(res.yv, m.val, q.t);
          return { t: q.t, c, k: c.tp + c.fp, cost: cfn * c.fn + cfp * c.fp };
        }),
        ok = pts.filter(p => p.k <= cap * n + 1e-9);
      pick = ok.reduce((a, p) => (p.cost < a.cost ? p : a));
      const s = ML.scores(pick.c),
        top = Math.max(...pts.map(p => p.cost), 1);
      $('#dec').innerHTML = pick.k
        ? `<p><b>Invite ${Math.round((100 * pick.k) / n)} of every 100 students</b>: those with a score of at least ${fmt(pick.t)}. Among ${n} validation students this finds ${pick.c.tp} of the ${pick.c.tp + pick.c.fn} at risk, with ${pick.c.fp} unnecessary meetings. Total cost ${fmt(pick.cost)}, against ${fmt(cfn * (pick.c.tp + pick.c.fn))} for doing nothing.</p>${pts.reduce((a, p) => (p.cost < a.cost ? p : a)).k > cap * n ? '<p class="bad">With more places, a lower threshold would cost even less. The limit is the number of places.</p>' : ''}`
        : '<p>At these costs the cheapest decision is to invite nobody.</p>';
      $('#use').disabled = !pick.k;
      $('#decc').innerHTML = chart({
        title: 'Total cost against number invited',
        x: [0, 1],
        y: [0, top],
        ny: 4,
        fy: v => fmt(v, 0),
        xl: 'share of students invited',
        yl: 'total cost',
        series: [
          { p: pts.map(p => [p.k / n, p.cost]), c: 'red' },
          {
            p: [
              [cap, 0],
              [cap, top],
            ],
            c: 'pencil',
            d: 1,
            w: 1.4,
          },
        ],
        marks: [
          {
            x: pick.k / n,
            y: pick.cost,
            c: 'blue',
            l: 'cheapest allowed',
            dy: pick.cost > top * 0.85 ? 20 : -12,
          },
        ],
      });
    };
    ['cfn', 'cfp', 'cap'].forEach(i => {
      $('#' + i).oninput = decide;
    });
    $('#use').onclick = () => {
      V.st.t = pick.t;
      V.draw();
      $('#rcm').scrollIntoView({ block: 'center' });
    };
    const groups = () => {
      const m = V.M(),
        T = V.st.test,
        rec = (I, y, s, f) => {
          const P = I.map((r, i) => i).filter(i => y[i] && f(R[I[i]]));
          return [P.filter(i => s[i] >= V.st.t).length, P.length];
        },
        line = ([a, b]) => (b ? `${a} of ${b} (${pct(a / b)})` : 'none at risk');
      $('#fair').innerHTML =
        `<table><thead><tr><th>Group</th><th>Found, validation</th><th>Found, test</th></tr></thead><tbody>${[
          ['Girls', r => r.sex === 'F'],
          ['Boys', r => r.sex === 'M'],
          ['School GP', r => r.school === 'GP'],
          ['School MS', r => r.school === 'MS'],
        ]
          .map(
            ([n, f]) =>
              `<tr><td>${n}</td><td>${line(rec(res.split.va, res.yv, m.val, f))}</td>
              <td>${T ? line(rec(res.split.te, T.yt, T.scores[m.id], f)) : 'sealed'}</td></tr>`,
          )
          .join('')}</tbody></table>
          <p class="ui faint">The groups are small. Treat a difference of one or two students as noise, and a repeated difference as a reason to investigate.</p>`;
    };
    V.on(() => {
      decide();
      groups();
    });
    /* the single student */
    const plan = res.plan,
      z = r => ML.prepRow(plan, r),
      tr = res.split.tr.map(i => z(R[i])),
      mu = ML.colMeans(tr),
      weight = {};
    res.names.forEach((n, j) => {
      weight[n.col] = (weight[n.col] || 0) + Math.abs(res.beta[j + 1]) * ML.sd(tr.map(r => r[j]));
    });
    const order = plan.map(c => c.name).sort((a, b) => weight[b] - weight[a]);
    let cur;
    const field = k => {
      const c = plan.find(c => c.name === k),
        v = cur[k];
      if (c.type === 'category')
        return `<label title="${esc(ABOUT[k])}">${LABEL[k]}<select data-s="${k}">${c.seen.map(l => `<option ${l === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
      const a = R.map(r => r[k]);
      return `<label title="${esc(ABOUT[k])}">${LABEL[k]}<output>${v}</output><input type="range" data-s="${k}" min="${Math.min(...a)}" max="${Math.max(...a)}" step="1" value="${v}"></label>`;
    };
    const calc = () => {
      const x = z(cur),
        s = res.beta[0] + ML.dot(res.beta.slice(1), x),
        by = {};
      res.names.forEach((n, j) => {
        by[n.col] = (by[n.col] || 0) + res.beta[j + 1] * (x[j] - mu[j]);
      });
      const top = Object.entries(by)
          .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
          .slice(0, 8),
        mx = Math.max(0.5, ...top.map(q => Math.abs(q[1])));
      $('#sp').textContent = pct(ML.sigmoid(s)) + ' chance of being at risk';
      $('#sc').innerHTML = `<table>
        <tbody>${top
          .map(
            ([k, v]) => `<tr><td>${LABEL[k]}: ${esc(cur[k])}</td>
        <td style="width:46%"><svg width="100%" height="16" role="img" aria-label="${fmt(v, 2)}">
        <rect x="${v < 0 ? 50 + (50 * v) / mx : 50}%" width="${(50 * Math.abs(v)) / mx}%" y="2" height="12" fill="var(--${v > 0 ? 'red' : 'blue'})" fill-opacity=".75"/>
        <line x1="50%" x2="50%" y1="0" y2="16" stroke="var(--pencil)"/></svg></td>
        <td class="n">${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}</td></tr>`,
          )
          .join('')}</tbody></table>`;
    };
    const load = i => {
      cur = { ...R[i] };
      $('#who').textContent = `Row ${i + 1}. The real final grade was ${R[i].G3}.`;
      $('#st1').innerHTML = order.slice(0, 8).map(field).join('');
      $('#st2').innerHTML = order.slice(8).map(field).join('');
      $$('[data-s]').forEach(e => {
        e.oninput = () => {
          cur[e.dataset.s] = e.type === 'range' ? +e.value : e.value;
          if (e.type === 'range') e.previousElementSibling.textContent = e.value;
          $('#who').textContent = `Started from row ${i + 1}, then changed.`;
          calc();
        };
      });
      calc();
    };
    let n = 0;
    const risky = res.split.va.filter((_, i) => res.yv[i]),
      fine = res.split.va.filter((_, i) => !res.yv[i]);
    $('#rnd').onclick = () => {
      n++;
      load(n % 2 ? fine[n % fine.length] : risky[n % risky.length]);
    };
    load(risky[0]);
  },
};
