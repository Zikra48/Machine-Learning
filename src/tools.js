/* The digital tools. Each trains in the browser on a real dataset and explains its answer. */
const note = (who, how, limits) =>
  `<h2>About this tool</h2><dl class="five"><dt>For</dt><dd>${who}</dd><dt>Method</dt>
  <dd>${how}</dd><dt>Limits</dt><dd>${limits}</dd></dl>
  <p class="ui faint">This is a teaching demonstration, not a production system. <a href="#/tools">See the other tools</a> or <a href="#/data">read about the data</a>.</p>`;
const stage = (caps, shapes, opts) => {
  film($('.film'), shapes, opts);
  $$('.film h1,.film h2').forEach(kinetic);
};
const bars = (rows, unit = '') => {
  const mx = Math.max(1e-9, ...rows.map(r => Math.abs(r[1])));
  return `<table class="hb">
  <tbody>${rows
    .map(
      ([l, v, s]) => `<tr><td>${l}</td><td>
  <svg width="100%" height="18" role="img" aria-label="${fmt(v, 2)}">
  <rect x="${v < 0 ? 50 + (50 * v) / mx : 50}%" width="${(50 * Math.abs(v)) / mx}%" y="2" height="14" rx="7" fill="var(--${v > 0 ? 'red' : 'blue'})" fill-opacity=".8"/>
  <line x1="50%" x2="50%" y1="0" y2="18" stroke="var(--pencil)"/></svg></td>
  <td class="n">${s ?? (v > 0 ? '+' : '−') + Math.abs(v).toFixed(2) + unit}</td></tr>`,
    )
    .join('')}</tbody></table>`;
};
const words = w =>
  ({
    '<link>': 'any link',
    '<money>': 'a money sign',
    '<long-number>': 'a long number',
    '<number>': 'a short number',
  })[w] || w;

/* ---------- spam ---------- */
const SAMPLES = [
  [
    'A prize',
    'URGENT! You have won a £500 prize. Call 09061234567 now to claim, or reply WIN. T&Cs www.prize-claim.example',
  ],
  ['A friend', 'Are you coming to the library after class? I saved you a seat near the window.'],
  [
    'A sly one',
    'Hi, this is your bank. Your account is on hold. Please confirm your details here: www.secure-login.example',
  ],
  ['A delivery', 'Your parcel arrives today between 2 and 4. Please leave the gate open.'],
];
const Mail = lazy(() => {
  const S = Real.spam(),
    [tr, te] = ML.stratifiedSplit(S.y, [0.8, 0.2], 461),
    P = (a, I) => I.map(i => a[i]),
    m = ML.textFit(P(S.docs, tr), P(S.y, tr), S.words.length),
    yt = P(S.y, te),
    st = P(S.docs, te).map(d => m.proba(d));
  return {
    S,
    m,
    yt,
    st,
    tr: tr.length,
    read: t => {
      const T = ML.tokenise(t),
        d = T.map(q => S.id.get(q.word)),
        k = d.filter(i => i !== undefined);
      return {
        T: T.map((q, i) => ({ ...q, w: d[i] === undefined ? null : m.w[d[i]] })),
        p: m.proba(k),
        known: k.length,
      };
    },
  };
});
/* The spam checker page: the message, its words in colour, and the threshold. */
function spamTool() {
  app.innerHTML =
    filmHTML([
      [
        'h1',
        'Five thousand messages.',
        'Every bead is one real text message. Somewhere in here are the lies.',
      ],
      [
        'h2',
        'One in eight is spam.',
        'The filter learned to tell them apart by counting words. Nothing more.',
        ['Test it on a message', '#work'],
      ],
    ]) +
    `<div class="sheet" id="work"><h2 class="xl">Paste a message. See what gives it away.</h2>
    <div class="two">
    <div><label class="ui" for="msg">Your message</label><textarea id="msg" rows="6" style="min-height:170px;font-size:18px"></textarea>
    <div class="row">${SAMPLES.map(([n], i) => `<button class="btn" data-s="${i}">${n}</button>`).join('')}</div>
    <p class="ui faint">These samples were invented. Nothing you type leaves this page.</p></div>
    <div><p class="big" id="vd" role="status"></p><div class="marked" id="mk"></div>
    <p class="ui faint">Pink words argue for spam, blue words against. Stronger colour means stronger evidence. Underlined words were never seen in training, so the filter ignores them.</p></div></div>
    <div class="two"><div><h2>The evidence, word by word</h2><div id="ev"></div></div><div>
    <h2>How strict should it be?</h2><label class="ui">Block when the spam probability is at least <output id="tho"></output><input type="range" id="th" min=".01" max=".99" step=".01" value=".5"></label>
    <div id="cnt"></div><p class="ui" id="ths"></p></div></div>
    <h2>The words that count most</h2><div class="two"><div><h3 style="margin-top:0">For spam</h3>
    <div id="top1"></div></div><div><h3 style="margin-top:0">Against spam</h3>
    <div id="top0"></div></div></div>
    ${note('Anyone who wants to see why a message was blocked, and students who want to see naive Bayes at work on text.', 'Multinomial naive Bayes with add-one smoothing, trained here on 80% of 5,160 different messages. The other 20% give the counts above. It was compared with two rivals in the <a href="#/compare/spam">workbench</a>.', 'The messages are English texts from Britain and Singapore, collected before 2012. New tricks, other languages and polite fraud can pass. Try “A sly one” with its link removed.')}</div>`;
  stage(0, [
    { shape: 'mail', s: 'sky', yaw: -0.35, pitch: 0.1 },
    { shape: 'mailsorted', s: 'pink', yaw: -0.3, pitch: 0.2 },
  ]);
  const M = Mail(),
    tell = () => {
      const v = $('#msg').value,
        r = M.read(v),
        t = +$('#th').value,
        mx = 3.5;
      let h = '',
        at = 0;
      for (const q of r.T) {
        h += esc(v.slice(at, q.at));
        h +=
          q.w === null
            ? `<u>${esc(v.slice(q.at, q.end))}</u>`
            : `<mark title="${fmt(q.w, 2)}" style="background:color-mix(in srgb,var(--${q.w > 0 ? 'red' : 'blue'}) ${Math.round(70 * Math.min(1, Math.abs(q.w) / mx))}%,transparent)">${esc(v.slice(q.at, q.end))}</mark>`;
        at = q.end;
      }
      $('#mk').innerHTML = h + esc(v.slice(at)) || '<span class="faint">Type something on the left.</span>';
      $('#vd').textContent = !r.known
        ? 'No known words yet.'
        : (r.p >= t ? 'Spam. ' : 'Let it through. ') +
          (r.p > 0.999 ? 'More than 99.9%' : r.p < 0.001 ? 'Less than 0.1%' : pct(r.p)) +
          ' spam.';
      const g = {};
      r.T.filter(q => q.w !== null).forEach(q => {
        const k = words(q.word);
        g[k] = (g[k] || 0) + q.w;
      });
      $('#ev').innerHTML =
        bars([
          ['starting point (1 in 8 is spam)', M.m.bias],
          ...Object.entries(g)
            .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
            .slice(0, 8)
            .map(([k, w]) => [esc(k), w]),
        ]) +
        '<p class="ui faint">Numbers are log-odds. They add up, and the sigmoid turns the total into the probability.</p>';
    },
    strict = () => {
      const t = +$('#th').value,
        c = ML.confusion(M.yt, M.st, t),
        s = ML.scores(c);
      $('#tho').textContent = pct(t);
      $('#cnt').innerHTML = `<table class="cm"><tbody><tr><th></th><th>Blocked</th><th>Let through</th></tr>
        <tr><th>Spam</th><td><div><b>${c.tp}</b>caught</div></td><td>
        <div class="err"><b>${c.fn}</b>missed</div></td></tr><tr><th>Normal</th><td>
        <div class="err"><b>${c.fp}</b>wrongly blocked</div></td><td>
        <div><b>${c.tn}</b>delivered</div></td></tr></tbody></table>`;
      $('#ths').innerHTML =
        `On ${M.yt.length} messages it never saw: precision <b>${pct(s.precision)}</b>, recall <b>${pct(s.recall)}</b>. A wrongly blocked message may be important, so most filters accept a few misses to avoid that.`;
      tell();
    };
  const o = [...M.m.w]
      .map((w, i) => [w, i])
      .filter(([, i]) => M.m.n[0][i] + M.m.n[1][i] >= 8)
      .sort((a, b) => b[0] - a[0]),
    top = L =>
      bars(
        L.map(([w, i]) => [esc(words(M.S.words[i])), w, `${M.m.n[1][i]} in spam, ${M.m.n[0][i]} in normal`]),
      );
  $('#top1').innerHTML = top(o.slice(0, 8));
  $('#top0').innerHTML = top(o.slice(-8).reverse());
  $$('[data-s]').forEach(
    b =>
      (b.onclick = () => {
        $('#msg').value = SAMPLES[b.dataset.s][1];
        tell();
      }),
  );
  $('#msg').oninput = tell;
  $('#th').oninput = strict;
  $('#msg').value = SAMPLES[0][1];
  strict();
}

/* ---------- house prices ---------- */
const Homes = lazy(() => {
  const H = Real.houses(),
    X = H.map(houseRow),
    sc = Bench.scaler(X);
  return HomeRunner.start({ X, y: H.map(r => r.price) }, () => {}, 'homes').then(m => ({
    H,
    sc,
    Z: X.map(sc),
    m,
    price: (k, r) => Bench.homePrice(m[k], houseRow(r), sc(houseRow(r))),
  }));
});
/* The house price page: the map, the inputs, two models and what-if curves. */
function houseTool() {
  app.innerHTML =
    filmHTML([
      [
        'h1',
        '414 homes, one district.',
        'Every column stands where a home was really sold, in Xindian, New Taipei City.',
      ],
      [
        'h2',
        'Height is price.',
        'The tall ones crowd around the railway. Does that surprise you?',
        ['Price a home yourself', '#work'],
      ],
    ]) +
    `<div class="sheet" id="work"><h2 class="xl">Place a home. Watch its price.</h2>
    <div class="two"><div>
    <div class="map" id="map" tabindex="0" role="group" aria-label="Map of the homes. Use the arrow keys to move your home."></div>
    <p class="ui faint">Click, drag or use the arrow keys to move the home. Yellow homes sold cheaply, blue ones at high prices. North is up.</p></div>
    <div><p class="big" id="hp" role="status">Training…</p><p id="hr"></p>
    <div class="fields" id="hf"></div>
    <div class="row" style="margin-top:1.2em" id="hm" role="radiogroup" aria-label="Model"><button class="btn" role="radio" data-m="forest" aria-checked="true">Random forest</button><button class="btn" role="radio" data-m="linear" aria-checked="false">Linear regression</button></div></div></div>
    <h2>What if one thing changed?</h2>
    <div class="row" id="hw" role="radiogroup" aria-label="What to change"><button class="btn" role="radio" data-w="mrt" aria-checked="true">Distance to the station</button><button class="btn" role="radio" data-w="age" aria-checked="false">Age</button><button class="btn" role="radio" data-w="stores" aria-checked="false">Shops nearby</button></div>
    <div class="two"><div id="hc"></div><div><p id="hx"></p>
    <p class="ui faint">Everything else stays as you set it. Blue is the forest, pink the linear model, and the dot is your home.</p></div></div>
    <h2>The most similar homes that were sold</h2><div class="scroll" id="hs"></div>
    ${note('A buyer or seller who wants a starting figure, and students who want to compare a straight-line model with a forest.', 'Two models, both trained here: linear regression on the logarithm of the distance, and a random forest of 100 regression trees. The range comes from the errors each model made on homes it had not seen, in five folds. Compare four models in the <a href="#/compare/houses">workbench</a>.', 'These are 414 sales from 2012 and 2013 in one district. The figures say nothing about today, about another city or about Multan. Size, floor and condition are not in the data.')}</div>`;
  stage(
    0,
    [
      { shape: 'homesflat', s: 'green', yaw: -0.4, pitch: 0.7 },
      { shape: 'homes', s: 'yellow', yaw: 0.5, pitch: 0.42 },
    ],
    { off: [0.46, -0.04] },
  );
  const cur = { age: 12, mrt: 400, stores: 5, lat: 24.972, lon: 121.541, size: 80 },
    H = Real.houses(),
    st = { m: 'forest', w: 'mrt' },
    la = [24.93, 25.016],
    lo = [121.472, 121.568],
    W = 640,
    HH = 640,
    X = v => ((v - lo[0]) / (lo[1] - lo[0])) * W,
    Y = v => HH - ((v - la[0]) / (la[1] - la[0])) * HH;
  $('#map').innerHTML =
    `<svg viewBox="0 0 ${W} ${HH}" role="img" aria-label="Map of the 414 homes, coloured by price">${H.map(r => `<circle cx="${X(r.lon).toFixed(1)}" cy="${Y(r.lat).toFixed(1)}" r="8" fill="${heat((r.price - 10) / 55)}" fill-opacity=".85" stroke="var(--page)"><title>${r.price} (× NT$10,000 per ping), ${r.age} years old</title></circle>`).join('')}<g id="pin">
    <circle r="17" fill="none" stroke="var(--red)" stroke-width="6"/>
    <circle r="5" fill="var(--red)"/></g></svg>`;
  const F = [
    ['age', 'Age in years', 0, 44, 1],
    ['mrt', 'Distance to the nearest station, m', 20, 6500, 10],
    ['stores', 'Convenience stores in walking distance', 0, 10, 1],
    ['size', 'Size in m²', 20, 250, 5],
  ];
  $('#hf').innerHTML = F.map(
    ([k, l, a, b, s]) =>
      `<label>${l}<output data-o="${k}"></output><input type="range" data-h="${k}" min="${a}" max="${b}" step="${s}"></label>`,
  ).join('');
  let M = null;
  const twd = v => 'NT$' + Math.round(v / 1000) / 1000 + ' million',
    price = (k, c) => M.price(k, c),
    show = () => {
      $('#pin').setAttribute('transform', `translate(${X(cur.lon)} ${Y(cur.lat)})`);
      F.forEach(([k]) => {
        $(`[data-o="${k}"]`).textContent = cur[k];
        $(`[data-h="${k}"]`).value = cur[k];
      });
      if (!M) return;
      const m = M.m[st.m],
        p = price(st.m, cur),
        tot = v => (Math.max(0, v) * 1e4 * cur.size) / 3.3;
      $('#hp').textContent = twd(tot(p));
      $('#hr').innerHTML =
        `That is ${fmt(p, 1)} × NT$10,000 per ping, the local unit of 3.3 m². For homes the model had not seen, four in five real prices fell inside a range like this one: <b>${twd(tot(p + m.lo))} to ${twd(tot(p + m.hi))}</b>. Its average error is ${fmt(m.mae, 1)} per ping, and it explains ${Math.round(100 * m.r2)}% of the variation.`;
      const [, , a, b] = F.find(f => f[0] === st.w),
        xs = ML.range(61).map(i => (st.w === 'mrt' ? a * (b / a) ** (i / 60) : mix(a, b, i / 60))),
        c = k => xs.map(v => [v, price(k, { ...cur, [st.w]: v })]),
        A = c('forest'),
        B = c('linear'),
        top = Math.max(60, ...A.map(q => q[1]), ...B.map(q => q[1])) * 1.05;
      $('#hc').innerHTML = chart({
        title: 'Predicted price when one input changes',
        x: [a, b],
        y: [0, top],
        fx: v => fmt(v, 0),
        fy: v => fmt(v, 0),
        xl: F.find(f => f[0] === st.w)[1],
        yl: 'price per ping',
        series: [
          { p: B, c: 'red', d: 1 },
          { p: A, c: 'blue' },
        ],
        marks: [{ x: cur[st.w], y: p, c: st.m === 'forest' ? 'blue' : 'red' }],
      });
      const d = A.at(-1)[1] - A[0][1];
      $('#hx').textContent = {
        mrt: `From the station door to ${b} m away, the forest’s price moves by ${fmt(d, 1)} per ping. Most of that happens early: the first steps away cost the most, which is why distance entered as a logarithm.`,
        age: `From new to ${b} years old, the forest’s price moves by ${fmt(d, 1)}. The linear model must draw one straight slope; the forest is free to bend.`,
        stores: `From no shops to ten, the forest’s price moves by ${fmt(d, 1)}. Shops gather where people already want to live, so this is association, not proof that a shop raises prices.`,
      }[st.w];
      const z = M.sc(houseRow(cur)),
        near = M.Z.map((q, i) => [ML.dist(q, z), i])
          .sort((a, b) => a[0] - b[0])
          .slice(0, 5);
      $('#hs').innerHTML = `<table><thead>
        <tr><th class="n">Sold for, per ping</th><th class="n">Age</th>
        <th class="n">Distance to station</th><th class="n">Stores</th></tr></thead>
        <tbody>${near
          .map(
            ([, i]) => `<tr><td class="n">${M.H[i].price}</td>
        <td class="n">${M.H[i].age}</td><td class="n">${Math.round(M.H[i].mrt)} m</td>
        <td class="n">${M.H[i].stores}</td></tr>`,
          )
          .join('')}</tbody></table>`;
    };
  $$('[data-h]').forEach(
    e =>
      (e.oninput = () => {
        cur[e.dataset.h] = +e.value;
        show();
      }),
  );
  const radio = (id, k) =>
    $$(`#${id} button`).forEach(
      b =>
        (b.onclick = () => {
          st[k] = b.dataset[k];
          $$(`#${id} button`).forEach(x => x.setAttribute('aria-checked', x === b));
          show();
        }),
    );
  radio('hm', 'm');
  radio('hw', 'w');
  const map = $('#map'),
    move = (lon, lat) => {
      cur.lon = clamp(lon, ...lo);
      cur.lat = clamp(lat, ...la);
      const n = H.reduce((a, r) =>
        Math.hypot(r.lon - cur.lon, r.lat - cur.lat) < Math.hypot(a.lon - cur.lon, a.lat - cur.lat) ? r : a,
      );
      cur.mrt = Math.round(n.mrt / 10) * 10;
      cur.stores = n.stores;
      show();
    },
    put = e => {
      const b = $('svg', map).getBoundingClientRect();
      move(mix(...lo, (e.clientX - b.left) / b.width), mix(la[1], la[0], (e.clientY - b.top) / b.height));
    };
  map.onkeydown = e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key],
      k = e.shiftKey ? 0.006 : 0.0015;
    if (d) {
      e.preventDefault();
      move(cur.lon + d[0] * k, cur.lat + d[1] * k);
    }
  };
  map.onpointerdown = e => {
    map.setPointerCapture(e.pointerId);
    put(e);
    map.onpointermove = put;
  };
  map.onpointerup = map.onpointercancel = () => {
    map.onpointermove = null;
  };
  show();
  const page = $('#hp');
  Homes().then(
    m => {
      if (page.isConnected) {
        M = m;
        show();
      }
    },
    e => {
      if (page.isConnected)
        page.innerHTML = `<span class="error">The models could not be trained: ${esc(e.message)}</span>`;
    },
  );
}

/* ---------- customer segments ---------- */
const Groups = {
  on: null,
  ver: 0,
  lab: {
    title: 'Customer segments',
    three: true,
    fps: 2.4,
    cam: { az: -0.55, el: 0.34 },
    open: 1,
    params: [
      R('k', 'Number of segments', 2, 7, 1, 3),
      O('how', 'Compare customers by', ['what they buy and how much', 'the mix only']),
      O('init', 'Starting centroids', ['k-means++', 'random', 'bad start']),
      SEED,
    ],
    terms: [
      ['mu', 'centre of a segment', 'blue'],
      ['you', 'your customer', 'red'],
    ],
    run(p, m) {
      const C = Real.customers(),
        raw = C.map(r => logSpend(r)),
        A =
          p.how[0] === 't'
            ? raw.map(r => {
                const q = ML.mean(r);
                return r.map(v => v - q);
              })
            : raw,
        mu = ML.colMeans(A),
        s =
          p.how[0] === 't'
            ? GOODS.map(() => ML.mean(GOODS.map((_, j) => ML.sd(A.map(r => r[j])))))
            : GOODS.map((_, j) => ML.sd(A.map(r => r[j]))),
        z = r => {
          const l = p.how[0] === 't' ? r.map(v => v - ML.mean(r)) : r;
          return l.map((v, j) => (v - mu[j]) / s[j]);
        },
        X = raw.map(z),
        P = ML.pcaFit(X);
      let best = null;
      if (p.init === 'k-means++')
        ML.range(8).forEach(i => {
          const q = ML.kmeansFit(X, p.k, { seed: p.seed * 10 + i });
          if (!best || q.J < best.J) best = q;
        });
      else best = ML.kmeansFit(X, p.k, { init: p.init, seed: p.seed });
      return {
        C,
        X,
        z,
        P,
        m: best,
        pos: x => P.project(x, 3).map((v, j) => clamp(v * 0.82, -3.4, 3.4) + (j === 2 ? 1.5 : 0)),
        Z: null,
        mem: m,
      };
    },
    frames: s => s.m.history.length,
    draw(pl, s, p, t, { key }) {
      s.Z ||= s.X.map(s.pos);
      const H = s.m.history,
        i = Math.min(H.length - 1, Math.floor(t)),
        n = H[Math.min(H.length - 1, i + 1)],
        f = ease(t - i),
        lab = f > 0.5 ? n.lab : H[i].lab,
        S = pl.space(pl.full(), { cy: 0.64, scale: 0.88 });
      S.frame(3, -0.6, 3, ['component 1', 'component 2', 'component 3']);
      s.Z.forEach((x, a) => S.dot(x, { r: 4.6, ink: CAT[lab[a]] }));
      H[i].C.forEach((c, j) => {
        const q = s.pos(c.map((v, d) => mix(v, n.C[j][d], f)));
        S.dot(q, { cls: 3, r: 11, w: 6, ink: CAT[j], term: 'mu', bias: 3 });
        S.label([q[0], q[1], q[2] + 0.4], String(j + 1), { size: 18, weight: 700 });
      });
      const you = Groups.you;
      if (you && !pl.thumb) {
        const q = s.pos(s.z(you));
        S.dot(q, { cls: 2, r: 11, ink: 'red', term: 'you', bias: 4 });
        S.label([q[0], q[1], q[2] + 0.45], 'yours', { size: 15, weight: 700 });
      }
      S.flush();
      if (!pl.thumb && Groups.ver !== key) {
        Groups.ver = key;
        Groups.on?.(s, p);
      }
    },
    read: (s, p) => [
      ['Silhouette', (s.sil ??= ML.silhouette(s.X, s.m.labels)), 'green'],
      ['Inertia J', s.m.J, 'red'],
      ['Variation visible here', pct(ML.sum(s.P.ratio.slice(0, 3))), 'blue'],
    ],
    say: s =>
      `Each bead is one real customer, described by six kinds of spending and placed by its first three principal components. ${s.sil < 0.3 ? 'The low silhouette says these groups blend into each other: a useful division, not natural islands.' : ''}`,
  },
};
/* The customer segments page: the figure, one card per segment, and a new customer. */
function segmentTool() {
  app.innerHTML =
    filmHTML([
      ['h1', '440 customers.', 'A wholesaler in Portugal knows what each one spent in a year. Nothing else.'],
      [
        'h2',
        'Nobody labelled them.',
        'k-means looked at six numbers per customer and proposed these groups.',
        ['Make your own segments', '#work'],
      ],
    ]) +
    `<div class="sheet" id="work"><h2 class="xl">Who are your customers, really?</h2>
    <div class="figwrap"><div class="fig"></div></div>
    <h2>What each segment buys</h2>
    <p>Typical spending in the segment, compared with the typical customer. Pink means more, blue means less.</p>
    <div class="segs" id="sg"></div><button class="btn" id="csv">Download the customers with their segment</button>
    <h2>Where would a new customer belong?</h2>
    <p>Enter a year of spending. The customer joins the segment with the nearest centre, and appears in the figure as a red triangle.</p>
    <div class="fields" id="nw">${GOODS.map((g, j) => `<label>${g}<input type="number" min="1" max="200000" value="${[3000, 9000, 14000, 1200, 6000, 1400][j]}" data-g="${j}"></label>`).join('')}</div>
    <p class="big" id="ns" role="status" style="margin-top:.6em"></p><p id="nd"></p>
    ${note('A shop or wholesaler planning offers, delivery rounds or stock for different kinds of customer.', 'Logarithms of the six amounts, standardised, then k-means from eight starts. Switch to “the mix only” to ignore size and group by taste.', 'Amounts are in the “monetary units” of the source. k-means always returns the number of groups you ask for, whether or not they exist, so read the silhouette before trusting them. A segment describes past buying, not a person.')}</div>`;
  stage(
    0,
    [
      { shape: 'crowd', s: 'ink', yaw: -0.5, pitch: 0.2 },
      { shape: 'customers', s: 'blue', yaw: 0.3, pitch: 0.25 },
    ],
    { size: 1 },
  );
  let S = null,
    names = [];
  const med = a => {
      const b = [...a].sort((x, y) => x - y);
      return b[b.length >> 1];
    },
    you = () => {
      const v = $$('#nw input').map(numberIn);
      if (v.includes(null)) {
        Groups.you = null;
        $('#ns').textContent = 'Check the marked amounts.';
        $('#nd').textContent = 'A segment appears when all six are valid.';
        fig?.draw();
        return;
      }
      Groups.you = v.map(Math.log10);
      if (!S) return;
      const x = S.z(Groups.you),
        j = ML.nearest(S.m.C, x),
        d = S.m.C.map(c => ML.dist(c, x)).sort((a, b) => a - b);
      $('#ns').textContent = `Segment ${j + 1}. ${names[j]}.`;
      $('#nd').textContent =
        d[1] / d[0] < 1.25
          ? 'It is a close call: the next segment is almost as near.'
          : 'The next segment is clearly further away.';
      fig.draw();
    };
  Groups.ver = -1;
  Groups.on = (s, p) => {
    S = s;
    const all = GOODS.map(g => med(s.C.map(c => c[g]))),
      total = ML.sum(s.C.map(c => ML.sum(GOODS.map(g => c[g])))),
      I = ML.range(p.k).map(j => ML.range(s.C.length).filter(i => s.m.labels[i] === j));
    const L = I.map(r => GOODS.map((g, k) => Math.log2(med(r.map(i => s.C[i][g])) / all[k])));
    names = L.map(l => {
      const up = l
        .map((v, j) => [v, GOODS[j]])
        .filter(q => q[0] > 0.45)
        .sort((a, b) => b[0] - a[0]);
      return up.length >= 5
        ? 'Large buyers of nearly everything'
        : up.length
          ? 'Buys mostly ' +
            up
              .slice(0, 2)
              .map(q => q[1].toLowerCase())
              .join(' and ') +
            (Math.min(...l) < -1.2 ? ', little ' + GOODS[l.indexOf(Math.min(...l))].toLowerCase() : '')
          : l.filter(v => v < -0.45).length >= 4
            ? 'Small buyers' +
              (Math.max(...l) > -0.2
                ? ', but normal for ' + GOODS[l.indexOf(Math.max(...l))].toLowerCase()
                : ' all round')
            : 'Close to the average customer';
    });
    $('#sg').innerHTML = I.map(
      (r, j) =>
        `<article>
        <h3 style="margin-top:0"><i style="background:${CAT[j]}"></i>${j + 1}. ${names[j]}</h3>
        <p class="ui">${r.length} customers (${pct(r.length / s.C.length)}), ${pct(ML.sum(r.map(i => ML.sum(GOODS.map(g => s.C[i][g])))) / total)} of all spending. ${pct(ML.mean(r.map(i => +(s.C[i].Channel === 'Retail'))))} are shops; the others are hotels, restaurants and cafés.</p>${bars(GOODS.map((g, k) => [g, L[j][k], fmt(2 ** L[j][k], 1) + ' ×']))}</article>`,
    ).join('');
    you();
  };
  $$('#nw input').forEach(e => (e.oninput = you));
  $('#csv').onclick = () =>
    download(
      'customer-segments.csv',
      ['Segment', ...Object.keys(S.C[0])].join(',') +
        '\n' +
        S.C.map((c, i) => [S.m.labels[i] + 1, ...Object.values(c)].join(',')).join('\n'),
      'text/csv',
    );
  fig = new Figure($('.fig'), [Groups.lab]);
}

/* ---------- digit studio ---------- */
const TEN = [
  '#2433E0',
  '#E2136A',
  '#0E9F6E',
  '#D97A00',
  '#1487C0',
  '#8A3FFC',
  '#A34B12',
  '#5B616C',
  '#B3008C',
  '#4E7A00',
];
const Digits = lazy(() => {
  const D = Real.digits(),
    [tr, te] = ML.stratifiedSplit(D.y, [0.8, 0.2], 461),
    P = ML.pcaFit(tr.map(i => D.X[i])),
    Z = D.X.map(x => P.project(x, 64));
  return {
    ...D,
    tr,
    te,
    P,
    Z,
    guess: (z, q) =>
      Bench.vote(5)(
        tr.map(i => Z[i].slice(0, q)),
        tr.map(i => D.y[i]),
      )(z.slice(0, q)),
  };
});
const paint8 = (c, v) => {
  const g = c.getContext('2d'),
    d = g.createImageData(8, 8),
    a = rgb(INK.page),
    b = rgb(INK.pencil);
  c.width = c.height = 8;
  v.forEach((q, i) => {
    const t = clamp(q / 16, 0, 1);
    d.data.set([...a.map((m, k) => 255 * mix(m, b[k], t)), 255], i * 4);
  });
  g.putImageData(d, 0, 0);
};
const DigitMap = {
  you: null,
  lab: {
    title: 'A map of handwriting',
    three: true,
    fps: 24,
    cam: { az: -0.6, el: 0.3 },
    open: 1,
    params: [
      O('how', 'Method', ['PCA', 'MDS', 'Isomap', 'LLE']),
      R('k', 'Neighbours (Isomap, LLE)', 4, 20, 1, 8),
      R('only', 'Highlight one digit (−1 for none)', -1, 9, 1, -1, { live: true }),
    ],
    terms: [['you', 'your drawing', 'red']],
    run(p) {
      const D = Digits(),
        n = p.how === 'PCA' ? 700 : 260,
        I = ML.stratifiedSplit(D.y, [n / D.y.length, 1 - n / D.y.length], 5)[0],
        X = I.map(i => D.X[i]);
      let Z;
      if (p.how === 'PCA') Z = I.map(i => D.Z[i].slice(0, 3));
      else if (p.how === 'MDS') Z = ML.classicalMDS(ML.pairwise(X));
      else Z = (p.how === 'Isomap' ? ML.isomap(X, p.k) : ML.lle(X, p.k)).Z;
      const m = ML.range(Z[0].length).map(j => ML.mean(Z.map(z => z[j]))),
        s = ML.range(Z[0].length).map(j => Math.max(...Z.map(z => Math.abs(z[j] - m[j])))),
        k = p.how === 'LLE' ? s : s.map(() => Math.max(...s)),
        at = z =>
          [
            (3.1 * (z[0] - m[0])) / k[0],
            (3.1 * (z[1] - m[1])) / k[1],
            z.length > 2 ? 1.5 + (3.1 * (z[2] - m[2])) / k[2] : 0,
          ].map((v, j, a) =>
            z.length > 2 ? v : [a[0], 0, 1.5 + 0.8 * a[1]][j],
          ); /* a flat map stands upright, facing you */
      return { D, I, Z: Z.map(at), raw: Z, at, X, y: I.map(i => D.y[i]) };
    },
    frames: () => 41,
    draw(pl, s, p, t) {
      const f = ease(t / 38),
        S = pl.space(pl.full(), { cy: 0.66, scale: 0.86 });
      S.frame(
        3,
        -1,
        3,
        p.how === 'PCA' ? ['component 1', 'component 2', 'component 3'] : ['direction 1', '', 'direction 2'],
      );
      const r = ML.rng(3);
      s.Z.forEach((z, i) => {
        const a = [6 * r() - 3, 6 * r() - 3, 3 * r()],
          q = z.map((v, j) => mix(a[j], v, f)),
          hi = p.only < 0 || s.y[i] === p.only;
        if (pl.thumb) S.dot(q, { r: 4, ink: TEN[s.y[i]] });
        else
          S.glyph(q, String(s.y[i]), {
            ink:
              document.documentElement.dataset.theme === 'dark'
                ? hexmix(TEN[s.y[i]], '#ffffff', 0.42)
                : TEN[s.y[i]],
            alpha: hi ? 1 : 0.16,
            size: hi && p.only >= 0 ? 19 : 15,
            weight: 700,
          });
      });
      const y = DigitMap.you;
      if (y && !pl.thumb) {
        const z =
          p.how === 'PCA'
            ? s.at(s.D.P.project(y, 3))
            : (N => ML.range(3).map(j => ML.mean(N.map(i => s.Z[i][j]))))(
                s.X.map((x, i) => [ML.dist(x, y), i])
                  .sort((a, b) => a[0] - b[0])
                  .slice(0, 3)
                  .map(q => q[1]),
              );
        S.dot(z, { cls: 2, r: 13, ink: 'red', term: 'you', bias: 5 });
      }
      S.flush();
    },
    read: (s, p) => {
      s.near ??= ML.mean(
        s.Z.map(
          (z, i) =>
            +(
              s.y[
                s.Z.map((q, j) => [j === i ? 9e9 : ML.dist(q, z), j]).reduce((a, b) =>
                  b[0] < a[0] ? b : a,
                )[1]
              ] === s.y[i]
            ),
        ),
      );
      return [
        ['Digits shown', s.Z.length],
        ['Nearest neighbour on the map is the same digit', pct(s.near), 'green'],
      ];
    },
    say: (s, p) =>
      ({
        PCA: 'Three numbers instead of 64. Zeros, fours and sixes already have their own corners, though the method never saw a label.',
        MDS: 'Classical MDS keeps straight-line distances. With two directions it gives the same picture as PCA.',
        Isomap: 'Isomap measures along chains of similar drawings, so one digit can stretch into an arm.',
        LLE: 'LLE keeps each drawing next to the few that resemble it. It often pulls a few digits far out and squeezes the rest.',
      })[p.how] + (p.how === 'PCA' ? '' : ' Your drawing is placed among its three most similar neighbours.'),
  },
};
/* The digit studio page: the drawing pad, the shrinking slider and the map of digits. */
function digitTool() {
  app.innerHTML =
    filmHTML([
      ['h1', 'Sixty-four numbers.', 'That is all a computer sees when you write a digit.'],
      [
        'h2',
        'Every bead, one digit.',
        '1,797 handwritten digits, arranged by three numbers each.',
        ['Write one yourself', '#work'],
      ],
    ]) +
    `<div class="sheet" id="work"><h2 class="xl">Write a digit. Shrink it. Is it still yours?</h2>
    <div class="two">
    <div class="pad"><canvas id="pad" width="560" height="560" tabindex="0" role="application" aria-label="Drawing pad. Draw with the mouse or a finger. With the keyboard, move with the arrow keys and press Space to put the pen down or lift it."></canvas>
    <p class="ui faint" style="margin:.5em 0 0">Keyboard: arrow keys move, Space lowers or lifts the pen.</p>
    <div class="row"><button class="btn main" id="clr">Clear</button><button class="btn" id="smp">Use a real digit</button><span class="ui faint" id="psrc"></span></div></div>
    <div><p class="big" id="dg" role="status"></p>
    <div class="trio"><figure><canvas class="px" id="d0"></canvas><figcaption>What the computer receives: 64 numbers</figcaption></figure><figure><canvas class="px" id="d1"></canvas><figcaption id="d1c"></figcaption></figure></div><label class="ui">Numbers kept <output id="qo"></output><input type="range" id="q" min="1" max="64" value="12"></label>
    <p id="qd"></p><h3>The five most similar digits</h3>
    <div class="nb5" id="nb5"></div></div></div>
    <h2>Where does it land?</h2><div class="figwrap"><div class="fig"></div></div>
    ${note('Anyone with data too wide to plot. Digits are used here because you can check the result by eye.', 'PCA fitted on 1,437 training digits, then a vote of the five nearest neighbours. The accuracy beside the slider is measured on the other 360. Four more methods meet in the <a href="#/compare/digits">workbench</a>.', 'The digits were written by 13 people on forms and reduced to 8 × 8 squares. A mouse drawing is a different kind of picture, so expect more mistakes on yours than the accuracy suggests. It reads single digits only.')}</div>`;
  stage(0, [
    { shape: 'eight', s: 'paper', yaw: -0.25, pitch: 0.05 },
    { shape: 'digits', s: 'ink', yaw: 0.4, pitch: 0.3 },
  ]);
  const pad = $('#pad'),
    g = pad.getContext('2d'),
    T = Digits();
  let strokes = [],
    img = null,
    acc = {},
    n = 0;
  const ink = () => {
    g.clearRect(0, 0, 560, 560);
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = 46;
    g.strokeStyle = INK.pencil;
    strokes.forEach(s => {
      g.beginPath();
      s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      if (s.length === 1) g.lineTo(s[0][0] + 0.1, s[0][1]);
      g.stroke();
    });
    if (!strokes.length) {
      g.fillStyle = INK.faint;
      g.font = `540 30px ${INK.font}`;
      g.textAlign = 'center';
      g.fillText('Draw a digit here', 280, 290);
    }
  };
  /* As in the original data: fit the writing into 32 × 32 dots, then count the dots in each 4 × 4 block. */
  const shrink = () => {
    const P = strokes.flat(),
      x = P.map(p => p[0]),
      y = P.map(p => p[1]),
      x0 = Math.min(...x),
      x1 = Math.max(...x),
      y0 = Math.min(...y),
      y1 = Math.max(...y),
      k = Math.min(27 / Math.max(1, y1 - y0), 21 / Math.max(1, x1 - x0)),
      c = document.createElement('canvas'),
      q = 4;
    c.width = c.height = 32 * q;
    const h = c.getContext('2d', { willReadFrequently: true });
    h.scale(q, q);
    h.lineWidth = 4.4;
    h.lineCap = h.lineJoin = 'round';
    h.translate(16, 16);
    strokes.forEach(s => {
      h.beginPath();
      s.forEach(([u, v], i) => {
        const a = (u - (x0 + x1) / 2) * k,
          b = (v - (y0 + y1) / 2) * k;
        i ? h.lineTo(a, b) : h.moveTo(a, b);
      });
      if (s.length === 1) h.lineTo(0.1, 0);
      h.stroke();
    });
    const d = h.getImageData(0, 0, 32 * q, 32 * q).data,
      o = Array(64).fill(0);
    for (let j = 0; j < 32 * q; j++)
      for (let i = 0; i < 32 * q; i++)
        o[Math.floor(j / 16) * 8 + Math.floor(i / 16)] += d[(j * 32 * q + i) * 4 + 3] / 255 / 16;
    return o;
  };
  const tell = () => {
    const q = +$('#q').value;
    $('#qo').textContent = q;
    acc[q] ??= ML.mean(T.te.map(i => +(T.guess(T.Z[i], q) === T.y[i])));
    const keep = ML.sum(T.P.ratio.slice(0, q));
    $('#qd').innerHTML =
      `${q} of 64 numbers keep <b>${pct(keep)}</b> of the variation and read <b>${pct(acc[q])}</b> of unseen digits correctly. ${q <= 3 ? 'Very little is left, and the reader starts guessing.' : q < 20 ? 'Far fewer numbers, and almost nothing lost.' : 'Beyond about 20 numbers, more detail hardly helps.'}`;
    if (!img) {
      $('#dg').textContent = 'Waiting for your digit.';
      $('#nb5').innerHTML = '';
      ['d0', 'd1'].forEach(k => paint8($('#' + k), Array(64).fill(0)));
      $('#d1c').textContent = 'Rebuilt from fewer numbers';
      DigitMap.you = null;
      fig?.draw();
      return;
    }
    const z = T.P.project(img, 64),
      a = T.guess(z, q);
    $('#dg').textContent = `I read ${a === 8 ? 'an' : 'a'} ${a}.`;
    paint8($('#d0'), img);
    paint8($('#d1'), T.P.reconstruct(img, q));
    $('#d1c').textContent = `Rebuilt from ${q}`;
    const N = T.tr
      .map(i => [ML.dist(T.Z[i].slice(0, q), z.slice(0, q)), i])
      .sort((a, b) => a[0] - b[0])
      .slice(0, 5);
    $('#nb5').innerHTML = N.map(
      ([, i]) => `<figure><canvas class="px"></canvas><figcaption>${T.y[i]}</figcaption></figure>`,
    ).join('');
    $$('#nb5 canvas').forEach((c, k) => paint8(c, T.X[N[k][1]]));
    DigitMap.you = img;
    fig?.draw();
  };
  const sample = () => {
    const i = T.te[(n++ * 37 + 11) % T.te.length];
    img = T.X[i];
    strokes = [];
    $('#psrc').textContent = `A real ${T.y[i]}, not used in training.`;
    const a = 560 / 8;
    g.clearRect(0, 0, 560, 560);
    g.fillStyle = INK.pencil;
    img.forEach((v, k) => {
      g.globalAlpha = v / 16;
      g.fillRect((k % 8) * a, Math.floor(k / 8) * a, a + 0.5, a + 0.5);
    });
    g.globalAlpha = 1;
    tell();
  };
  /* The same drawing with the keyboard: a small cross moves, and Space lowers or lifts the pen. */
  let key = null;
  const cross = () => {
    if (!key) return;
    g.strokeStyle = INK.red;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(key.x - 18, key.y);
    g.lineTo(key.x + 18, key.y);
    g.moveTo(key.x, key.y - 18);
    g.lineTo(key.x, key.y + 18);
    g.stroke();
    if (key.pen) {
      g.beginPath();
      g.arc(key.x, key.y, 26, 0, 7);
      g.stroke();
    }
  };
  pad.onkeydown = e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d && e.key !== ' ') return;
    e.preventDefault();
    key ||= { x: 280, y: 120, pen: null };
    if (!strokes.length) img = null;
    if (d) {
      key.x = clamp(key.x + d[0] * 20, 30, 530);
      key.y = clamp(key.y + d[1] * 20, 30, 530);
      key.pen?.push([key.x, key.y]);
    } else if (key.pen) {
      key.pen = null;
      img = shrink();
      tell();
    } else {
      key.pen = [[key.x, key.y]];
      strokes.push(key.pen);
      $('#psrc').textContent = '';
    }
    ink();
    cross();
  };
  pad.onblur = () => {
    if (key?.pen) {
      key.pen = null;
      img = shrink();
      tell();
    }
    if (key) {
      key = null;
      if (strokes.length) ink();
    }
  };
  let on = null;
  const at = e => {
    const b = pad.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width) * 560, ((e.clientY - b.top) / b.height) * 560];
  };
  pad.onpointerdown = e => {
    pad.setPointerCapture(e.pointerId);
    on = [at(e)];
    strokes.push(on);
    $('#psrc').textContent = '';
    ink();
  };
  pad.onpointermove = e => {
    if (on) {
      on.push(at(e));
      ink();
    }
  };
  pad.onpointerup = pad.onpointercancel = () => {
    if (on) {
      on = null;
      img = shrink();
      tell();
    }
  };
  $('#clr').onclick = () => {
    key = null;
    strokes = [];
    img = null;
    $('#psrc').textContent = '';
    ink();
    tell();
  };
  $('#smp').onclick = sample;
  $('#q').oninput = tell;
  fig = new Figure($('.fig'), [DigitMap.lab]);
  sample();
}

/* ---------- the comparison workbench ---------- */
const BENCH = {
  houses: {
    t: 'House prices',
    sub: '414 sales, predict the price per ping',
    main: 'mae',
    cols: {
      mae: ['Average error', v => fmt(v, 2)],
      rmse: ['Root mean square error', v => fmt(v, 2)],
      r2: ['Variation explained, R²', v => fmt(v, 2)],
    },
    get: () => ({ X: Real.houses().map(houseRow), y: Real.houses().map(r => r.price) }),
    why: 'Price bends with distance and changes from street to street. A straight model must smooth that away, a forest can follow it, and one tree is too jumpy to do it well.',
  },
  spam: {
    t: 'Spam messages',
    sub: '5,160 messages, one in eight is spam',
    main: 'f1',
    cols: {
      f1: ['F1', v => fmt(v, 3)],
      precision: ['Precision', pct],
      recall: ['Recall', pct],
      ap: ['Average precision', v => fmt(v, 3)],
    },
    get: () => {
      const S = Real.spam();
      return {
        X: S.docs,
        y: S.y,
        extra: { V: S.words.length, rule: ['<link>', '<money>', '<long-number>'].map(w => S.id.get(w)) },
      };
    },
    why: 'Look at precision and recall separately. Naive Bayes counts every word as independent evidence, so it catches more and accuses more. Logistic regression weighs words against each other and is more careful. The hand-written rule flags any message with a link, a money sign or a long number, and shows how far common sense goes without learning.',
  },
  digits: {
    t: 'Handwritten digits',
    sub: '1,797 digits, ten classes',
    main: 'accuracy',
    cols: { accuracy: ['Accuracy', pct], worst: ['Accuracy on the hardest digit', pct] },
    get: () => ({ X: Real.digits().X, y: Real.digits().y }),
    why: 'Similar digits are close in all 64 numbers, which suits nearest neighbours. PCA keeps nearly all of that closeness in 12 numbers. Averages and straight borders cannot follow people who write a 1 or an 8 in several ways.',
  },
};
/* The comparison workbench: choose a problem, run all models on the same folds, read the result. */
function compare(task) {
  if (!BENCH[task]) task = 'houses';
  const B = BENCH[task],
    band = SCHEMES[{ houses: 'yellow', spam: 'sky', digits: 'pink' }[task]];
  let last = null,
    res = null,
    key = B.main;
  app.innerHTML =
    bandHTML(
      'Same rows. Same folds. Fair fight.',
      'Choose a problem and let several models meet exactly the same data. Every number below is computed when you press the button.',
      band,
      'podium',
    ) +
    `<div class="sheet tight"><div class="row" role="tablist" aria-label="Problem">${Object.entries(BENCH)
      .map(
        ([k, b]) =>
          `<a class="btn" role="tab" href="#/compare/${k}" aria-checked="${k === task}" aria-selected="${k === task}">${b.t}</a>`,
      )
      .join('')}<a class="btn" href="#/project">Students at risk</a></div><p class="lead">${B.sub}.</p>
    <div class="fields" style="max-width:820px"><label>Folds<select id="bf"><option>3</option><option selected>5</option><option>10</option></select></label><label>Share of the rows used<output id="bso">100%</output><input type="range" id="bs" min="10" max="100" step="5" value="100"></label><label>Random seed for the folds<output id="bdo">1</output><input type="range" id="bd" min="1" max="20" value="1"></label></div><button class="btn main" id="bg" style="margin-top:1em">Run the comparison</button>
    <div id="br" style="margin:1em 0"></div><div id="bo"></div>
    <h2>Why this is a fair comparison</h2>
    <p>Each model is trained and tested on the same folds, so a lucky split helps all of them equally. Scaling, word selection and PCA are learned again inside every training part. The first model in each list learns nothing; a method that cannot beat it is useless. Settings such as k = 10 were fixed in advance and not tuned here, so a tuned model might do better.</p></div>`;
  openBand();
  const avg = (m, k) => ML.mean(m.per.map(p => p[k])),
    low = k => res.low && k !== 'r2',
    draw = () => {
      const C = B.cols,
        [name, f] = C[key],
        all = res.models
          .slice(1)
          .flatMap(m =>
            m.per.map(p => p[key]),
          ) /* the model that learns nothing would squeeze all the others into a corner */,
        lo = Math.min(...all),
        hi = Math.max(...all),
        e = (hi - lo) * 0.05 || 0.1,
        W = innerWidth < 700 ? 520 : 1000,
        L = innerWidth < 700 ? 30 : 390,
        off = v => v < lo - e * 0.5 || v > hi + e * 0.5,
        rh = innerWidth < 700 ? 92 : 74,
        H = res.models.length * rh + 46,
        X = v => L + ((v - lo + e) / (hi - lo + 2 * e)) * (W - L - 40),
        Y = i => 22 + i * rh + (L < 100 ? 52 : 26),
        rank = res.models
          .map((m, i) => [avg(m, key), i])
          .sort((a, b) => (low(key) ? a[0] - b[0] : b[0] - a[0])),
        [b1, b2] = rank.map(r => res.models[r[1]]),
        wins = b1.per.filter((p, i) => (low(key) ? p[key] < b2.per[i][key] : p[key] > b2.per[i][key])).length,
        gap = Math.abs(rank[0][0] - rank[1][0]);
      $('#bo').innerHTML =
        `<h2>${wins === res.models[0].per.length ? `${b1.name.split(',')[0]} wins every fold.` : `${b1.name.split(',')[0]} leads.`}</h2>
        <p>${name}: ${f(rank[0][0])} on average, against ${f(rank[1][0])} for ${b2.name[0].toLowerCase() + b2.name.slice(1)}. It was better in ${wins} of ${b1.per.length} folds${wins < b1.per.length * 0.8 ? ', so the order could change with other data' : ''}. ${B.why}</p>
        <div class="pills" role="group" aria-label="Measure">${Object.entries(C)
          .map(([k, [n]]) => `<button aria-pressed="${k === key}" data-c="${k}">${n}</button>`)
          .join('')}</div>
      <div class="duel"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${name} of each model in each fold">${ML.range(
        b1.per.length,
      )
        .map(
          k =>
            `<path d="${res.models.map((m, i) => (!i ? '' : (i > 1 ? 'L' : 'M') + X(m.per[k][key]).toFixed(1) + ' ' + Y(i))).join('')}" fill="none" stroke="var(--pencil)" stroke-opacity=".13" stroke-width="2"/>`,
        )
        .join(
          '',
        )}${res.models.map((m, i) => `<text x="${L < 100 ? 8 : L - 22}" y="${L < 100 ? Y(i) - 28 : Y(i) + 6}" text-anchor="${L < 100 ? 'start' : 'end'}" class="${m === b1 ? 'on' : ''}">${m.name}</text>${!i && off(avg(m, key)) ? `<text class="t" x="${L}" y="${Y(i) + 6}">${f(avg(m, key))}, off this scale</text>` : m.per.map((p, k) => `<circle cx="${X(p[key])}" cy="${Y(i)}" r="13" fill="var(--${m === b1 ? 'c1' : 'c0'})" fill-opacity=".85" stroke="var(--mat)" stroke-width="2"><title>Fold ${k + 1}: ${f(p[key])}</title></circle>`).join('')}<line ${!i && off(avg(m, key)) ? 'visibility="hidden"' : ''} x1="${X(avg(m, key))}" x2="${X(avg(m, key))}" y1="${Y(i) - 21}" y2="${Y(i) + 21}" stroke="var(--pencil)" stroke-width="4"/>`).join('')}<text class="t" x="${L}" y="${H - 8}">${f(lo)}</text>
        <text class="t" x="${W - 40}" y="${H - 8}" text-anchor="end">${f(hi)}</text>
        <text class="t" x="${(L + W - 40) / 2}" y="${H - 8}" text-anchor="middle">${low(key) ? '← better' : 'better →'}</text></svg></div>
        <p class="ui faint">One bead per fold, joined by grey lines; the bar is the average. Parallel lines mean that a hard fold was hard for everyone.</p>
      <div class="scroll"><table><thead><tr><th>Model</th>${Object.values(C)
        .map(([n]) => `<th class="n">${n}</th>`)
        .join(
          '',
        )}${last ? '<th class="n">Change since your last run</th>' : ''}<th class="n">Training time per fold</th></tr></thead>
        <tbody>${res.models
          .map(
            (m, i) =>
              `<tr><td>${m.name}</td>${Object.entries(C)
                .map(
                  ([k, [, f]]) =>
                    `<td class="n">${f(avg(m, k))}${k === B.main ? ` ± ${f(ML.sd(m.per.map(p => p[k])))}` : ''}</td>`,
                )
                .join(
                  '',
                )}${last ? `<td class="n">${(d => (d > 0 ? '+' : d < 0 ? '−' : '') + f(Math.abs(d)))(avg(m, key) - avg(last.models[i], key))}</td>` : ''}<td class="n">${m.fit < 1 ? '<1 ms' : Math.round(m.fit) + ' ms'}</td></tr>`,
          )
          .join('')}</tbody></table></div>
        <p class="ui faint">${res.n} rows. The ± is the standard deviation over the folds. Change the share of the rows and run again: which model suffers most?</p>`;
      $$('#bo [data-c]').forEach(
        b =>
          (b.onclick = () => {
            key = b.dataset.c;
            draw();
          }),
      );
    };
  $('#bs').oninput = e => {
    $('#bso').textContent = e.target.value + '%';
  };
  $('#bd').oninput = e => {
    $('#bdo').textContent = e.target.value;
  };
  const go = async () => {
    const b = $('#bg');
    b.disabled = true;
    const tick = busy($('#br'));
    try {
      const r = await BenchRunner.start(
        {
          task,
          ...B.get(),
          folds: +$('#bf').value,
          share: +$('#bs').value / 100,
          seed: 460 + +$('#bd').value,
        },
        tick,
        'bench',
      );
      if (!b.isConnected) return;
      last = res;
      res = r;
      $('#br').innerHTML = '';
      draw();
    } catch (e) {
      if (b.isConnected) $('#br').innerHTML = `<p class="error">${esc(e.message)}</p>`;
    }
    b.disabled = false;
  };
  $('#bg').onclick = go;
  go();
}

/* ---------- posters for the tool gallery ---------- */
const TOOLS = [
  {
    id: 'spam',
    href: '#/tools/spam',
    s: 'pink',
    t: 'Spam checker',
    short: 'Paste a message and see which words give it away',
    algo: 'Naive Bayes',
    lab: {
      fps: 22,
      frames: () => 130,
      run: () => ({
        r: ML.range(46).map((_, i) => ({
          w: 0.5 + ((i * 37) % 23) / 16,
          v: (i * 53) % 11 < 4 ? ((i * 7) % 5) / 5 + 0.25 : 0,
        })),
      }),
      draw(pl, s, p, t) {
        const h = pl.H / 8,
          u = pl.W / 9;
        let x = u * 0.7,
          y = h * 1.1;
        s.r.forEach((q, i) => {
          const w = q.w * u;
          if (x + w > pl.W - u * 0.6) {
            x = u * 0.7;
            y += h * 1.12;
          }
          if (y > pl.H - h) return;
          const on = ease((t - 12 - i * 2) / 14);
          pl.g.fillStyle = pl.ink('pencil', 0.16);
          pl.g.beginPath();
          pl.g.roundRect(x, y, w, h * 0.62, h);
          pl.g.fill();
          if (q.v) {
            pl.g.fillStyle = pl.ink(q.v > 0.7 ? 'c1' : 'c0', on);
            pl.g.beginPath();
            pl.g.roundRect(x, y - 4 * on, w, h * 0.62 + 8 * on, h);
            pl.g.fill();
          }
          x += w + u * 0.16;
        });
      },
    },
  },
  {
    id: 'houses',
    href: '#/tools/houses',
    s: 'yellow',
    t: 'House price estimator',
    short: 'Place a home on the map and watch its price',
    algo: 'Random forest and linear regression',
    lab: {
      three: true,
      fps: 24,
      cam: { az: 0.5, el: 0.55 },
      frames: () => 90,
      run: () => ({ H: Real.houses().filter((_, i) => i % 3 === 0) }),
      draw(pl, s, p, t) {
        const S = pl.space(pl.full(), { cy: 0.68 }),
          f = ease(t / 60);
        s.H.forEach(r => {
          const x = (r.lon - 121.533) * 75,
            y = (r.lat - 24.969) * 75,
            z = (r.price / 26) * f,
            k = r.price > 45 ? 'c0' : r.price > 28 ? 'c1' : 'c2';
          if (Math.abs(x) > 3.4) return;
          S.seg([x, y, 0], [x, y, z], { w: 5, ink: k });
          S.dot([x, y, z], { r: 6, ink: k });
        });
        S.flush();
      },
    },
  },
  {
    id: 'segments',
    href: '#/tools/segments',
    s: 'blue',
    t: 'Customer segments',
    short: 'Find groups among 440 customers, then place a new one',
    algo: 'k-means and PCA',
    lab: Groups.lab,
  },
  {
    id: 'digits',
    href: '#/tools/digits',
    s: 'paper',
    t: 'Digit studio',
    short: 'Write a digit, shrink it, and see if it is still readable',
    algo: 'PCA, MDS, Isomap, LLE and nearest neighbours',
    lab: DigitMap.lab,
  },
  {
    id: 'student',
    href: '#/project',
    s: 'green',
    t: 'Early warning for students',
    short: 'Decide who gets help, and what a mistake costs',
    algo: 'Seven classifiers',
    lab: {
      fps: 26,
      frames: () => 130,
      run: () => ({ y: ML.range(170).map(i => +((i * 91 + 13) % 170 < 18 + i * 0.28)) }),
      draw(pl, s, p, t) {
        const C = 17,
          u = pl.W / (C + 2),
          v = pl.H / 12,
          cut = C * ease(t / 110);
        s.y.forEach((y, i) => {
          const c = i % C,
            r = Math.floor(i / C),
            on = c < cut;
          pl.dot(u * (c + 1.5), v * (r + 1.5), {
            cls: 1,
            r: on && y ? u * 0.42 : u * 0.3,
            ink: on && y ? 'c1' : 'c0',
            alpha: on ? 1 : 0.55,
          });
        });
        pl.line(
          [
            [u * (cut + 1), v * 0.6],
            [u * (cut + 1), pl.H - v * 0.6],
          ],
          { w: 4 },
        );
      },
    },
  },
  {
    id: 'compare',
    href: '#/compare',
    s: 'ink',
    t: 'Model workbench',
    short: 'Let five models fight over the same rows',
    algo: 'Cross-validation',
    lab: {
      fps: 24,
      frames: () => 110,
      run: () => {
        const r = ML.rng(4);
        return {
          m: ML.range(5).map(i => ML.range(5).map(k => 0.16 + 0.145 * i + 0.05 * k * 0.4 + 0.07 * r())),
        };
      },
      draw(pl, s, p, t) {
        const X = v => pl.W * v,
          Y = i => pl.H * (0.14 + 0.18 * i);
        ML.range(5).forEach(k =>
          pl.line(
            s.m.map((m, i) => [X(0.1 + (m[k] - 0.1) * ease((t - i * 8) / 34)), Y(i)]),
            { w: 1.6, alpha: 0.4 },
          ),
        );
        s.m.forEach((m, i) =>
          m.forEach(v =>
            pl.dot(X(0.1 + (v - 0.1) * ease((t - i * 8) / 34)), Y(i), {
              r: pl.W * 0.019,
              ink: i === 4 ? 'c1' : i ? 'c0' : 'c2',
            }),
          ),
        );
      },
    },
  },
];
const toolCards = () =>
  TOOLS.map(
    t =>
      `<a class="card" href="${t.href}"><div class="mat">
      <div class="art" style="background:${SCHEMES[t.s].bg}"><canvas aria-hidden="true"></canvas></div></div><b>${t.t}</b><span>${t.short}</span></a>`,
  ).join('');
const hang = (root, list) =>
  $$('.card', root).forEach((c, i) => {
    const [lab, s] = list[i];
    new Poster($('canvas', c), lab, s);
    const mat = $('.mat', c);
    c.onpointermove = e => {
      const r = c.getBoundingClientRect();
      mat.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 11 + 'deg');
      mat.style.setProperty('--rx', (0.5 - (e.clientY - r.top) / r.height) * 9 + 'deg');
    };
    c.onpointerleave = () => {
      mat.style.setProperty('--ry', '0deg');
      mat.style.setProperty('--rx', '0deg');
    };
  });
const TOOLPAGES = { spam: spamTool, houses: houseTool, segments: segmentTool, digits: digitTool };
