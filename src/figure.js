/* The live figure: parameters, a timeline over the algorithm's real history, dragging, linked terms. */
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s =>
  String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const store = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem('m461-' + k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('m461-' + k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  },
};
/* \t{key}{tex} links part of an equation to the matching part of the figure. */
const tex = (s, display = false) =>
  katex.renderToString(s.replace(/\\t\{(\w+)\}/g, '\\htmlData{term=$1}'), {
    displayMode: display,
    throwOnError: false,
    trust: true,
    strict: false,
  });

class Figure {
  constructor(el, labs, { onhi = () => {}, bare = false } = {}) {
    Object.assign(this, { el, labs, onhi, bare, hover: null, scrollTerm: null, raf: 0, states: [] });
    el.innerHTML = `${labs.length > 1 ? `<div class="figs" role="tablist" aria-label="Figures">${labs.map((l, i) => `<button role="tab" data-i="${i}">Figure ${i + 1}. ${esc(l.title)}</button>`).join('')}</div>` : ''}
      <div class="stage"><canvas tabindex="0" role="img"></canvas>
      <div class="zoom" role="group" aria-label="Zoom"><button data-z="1.25" aria-label="Zoom in">+</button><button data-z=".8" aria-label="Zoom out">−</button><button data-z="0" class="fit">Reset view</button></div></div>
      <div class="live" aria-hidden="true"></div>
      <div class="key" aria-label="Parts of the figure"></div>
      <p class="say" aria-live="polite"></p>
      <div class="transport" ${bare ? 'hidden' : ''}><button class="btn main" data-a="play">Play</button><button class="btn" data-a="back">Back</button><button class="btn" data-a="step">Step</button><button class="btn reset" data-a="reset">Reset</button><input type="range" data-a="scrub" min="0" step="any" aria-label="Position in the algorithm's history"><select data-a="speed" aria-label="Speed"><option value=".25">¼×</option><option value=".5">½×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select><button class="btn more" data-a="more" aria-expanded="false">Controls</button></div>
      <div class="params"></div><div class="read" ${bare ? 'hidden' : ''}></div>`;
    this.q = s => $(s, el);
    this.canvas = this.q('canvas');
    this.plot = new Plot(this.canvas);
    $$('.figs button', el).forEach(b => (b.onclick = () => this.show(+b.dataset.i)));
    const on = (a, f) => {
      this.q(`[data-a=${a}]`).addEventListener(
        a === 'scrub' ? 'input' : a === 'speed' ? 'change' : 'click',
        f,
      );
    };
    on('play', () => this.play(!this.playing));
    on('step', () => {
      this.play(false);
      this.go(Math.floor(this.t + 1e-6) + 1);
    });
    on('back', () => {
      this.play(false);
      this.go(Math.ceil(this.t - 1e-6) - 1);
    });
    on('reset', () => {
      this.play(false);
      this.states[this.i] = null;
      this.show(this.i);
    });
    on('scrub', e => {
      this.play(false);
      this.go(+e.target.value);
    });
    on('speed', e => {
      this.speed = +e.target.value;
    });
    on('more', e => {
      const o = el.closest('.left')?.classList.toggle('open');
      e.target.setAttribute('aria-expanded', !!o);
      e.target.textContent = o ? 'Pin figure' : 'Controls';
      this.draw();
    });
    $$('.zoom button', el).forEach(b => (b.onclick = () => this.zoom(+b.dataset.z)));
    this.speed = 1;
    this.pointer();
    this.ro = new ResizeObserver(() => this.draw());
    this.ro.observe(this.canvas);
    this.show(0);
  }
  get lab() {
    return this.labs[this.i];
  }
  show(i) {
    this.play(false);
    this.i = i;
    const lab = this.lab;
    this.hover = null;
    if (!this.states[i]) {
      const p = {};
      (lab.params || []).forEach(d => {
        p[d.id] = d.value;
      });
      this.states[i] = { p, t: 0, cam: { az: -0.7, el: 0.5, ...lab.cam }, mem: {} };
    }
    $$('.figs button', this.el).forEach((b, j) => b.setAttribute('aria-selected', j === i));
    this.plot.cam = this.st.cam;
    this.plot.cache.clear();
    this.canvas.classList.toggle('scrolls', !lab.three && !lab.drags);
    this.q('.zoom').hidden = !lab.three;
    this.q('.params').innerHTML = (lab.params || [])
      .map(d =>
        d.options
          ? `<label>${d.label}<select data-p="${d.id}">${d.options.map(o => `<option${o === this.st.p[d.id] ? ' selected' : ''}>${o}</option>`).join('')}</select></label>`
          : `<label>${d.label}<output data-o="${d.id}">${(d.fmt || fmt)(this.st.p[d.id])}</output><input type="range" data-p="${d.id}" min="${d.min}" max="${d.max}" step="${d.step}" value="${this.st.p[d.id]}"></label>`,
      )
      .join('');
    $$('[data-p]', this.el).forEach(e =>
      e.addEventListener('input', () => this.set(e.dataset.p, e.type === 'range' ? +e.value : e.value, true)),
    );
    this.q('.key').innerHTML = (lab.terms || [])
      .map(
        ([k, l, c, dash]) =>
          `<button data-k="${k}"><i style="border-color:${c?.[0] === '#' ? c : `var(--${c || 'pencil'})`};${dash ? 'border-style:dashed' : ''}"></i>${l}</button>`,
      )
      .join('');
    $$('.key button', this.el).forEach(b => {
      const s = k => () => {
        this.hover = k;
        this.draw();
        this.onhi(this.term);
      };
      b.onpointerenter = b.onfocus = s(b.dataset.k);
      b.onpointerleave = b.onblur = s(null);
    });
    this.run();
    if (REDUCED.matches) this.go(this.N - 1);
    else if (this.st.t === 0 && lab.open) this.go(lab.open * (this.N - 1));
    else this.draw();
  }
  zoom(f) {
    const c = this.st.cam;
    if (f) c.zoom = clamp((c.zoom || 1) * f, 0.5, 5);
    else Object.assign(c, { az: -0.7, el: 0.5, zoom: 1, ...this.lab.cam });
    this.draw();
  }
  get st() {
    return this.states[this.i];
  }
  get t() {
    return this.st.t;
  }
  get term() {
    return this.hover || this.scrollTerm;
  }
  set(k, v, fromUI) {
    const d = this.lab.params.find(x => x.id === k);
    if (!d) return;
    this.st.p[k] = v;
    const o = this.q(`[data-o="${k}"]`);
    if (o) o.textContent = (d.fmt || fmt)(v);
    if (!fromUI) {
      const e = this.q(`[data-p="${k}"]`);
      if (e) e.value = v;
    }
    if (d.live) this.draw();
    else {
      const f = this.N > 1 ? this.t / (this.N - 1) : 0;
      this.run();
      this.st.t = f * (this.N - 1);
      this.draw();
    }
  }
  run() {
    this.error = null;
    try {
      this.s = this.lab.run ? this.lab.run(this.st.p, this.st.mem) : {};
    } catch (e) {
      this.error = e.message;
      this.s = null;
    }
    this.N = this.s ? Math.max(1, this.lab.frames ? this.lab.frames(this.s, this.st.p) : 1) : 1;
    this.st.t = clamp(this.st.t, 0, this.N - 1);
    this.ver = (this.ver || 0) + 1;
    const r = this.q('[data-a=scrub]');
    r.max = this.N - 1;
    this.q('.transport').hidden = this.bare;
    $$('[data-a=play],[data-a=back],[data-a=step],[data-a=scrub],[data-a=speed]', this.el).forEach(b => {
      b.disabled = this.N < 2;
    });
  }
  go(t) {
    this.st.t = clamp(t, 0, this.N - 1);
    this.draw();
  }
  play(on) {
    if (on && this.N > 1) {
      if (this.t >= this.N - 1 - 1e-6) this.st.t = 0;
      this.last = 0;
    }
    this.playing = !!on && this.N > 1;
    const b = this.q('[data-a=play]');
    b.textContent = this.playing ? 'Pause' : 'Play';
    if (this.playing) this.draw();
    else if (this.st) this.talk();
  }
  draw() {
    if (!this.raf) this.raf = requestAnimationFrame(n => this.frame(n));
  }
  frame(now) {
    this.raf = 0;
    if (!this.canvas.isConnected) {
      this.ro.disconnect();
      return;
    }
    if (this.playing) {
      const dt = this.last ? Math.min(0.06, (now - this.last) / 1000) : 0;
      this.last = now;
      if (REDUCED.matches) {
        this.st.t = Math.floor(this.t) + 1;
      } else this.st.t += dt * (this.lab.fps || 10) * this.speed;
      if (this.t >= this.N - 1) {
        this.st.t = this.N - 1;
        this.play(false);
      }
    }
    const pl = this.plot;
    pl.hi = this.term;
    pl.begin();
    if (this.error) pl.text(this.error, 20, pl.H / 2, { ink: 'red', size: 16 });
    else {
      try {
        this.lab.draw(pl, this.s, this.st.p, this.t, { key: this.ver, mem: this.st.mem, fig: this });
      } catch (e) {
        console.error(this.lab.title, e);
      }
    }
    const tall = pl.twin && pl.small;
    if (tall !== this.tall) {
      this.tall = tall;
      this.el.closest('.left')?.classList.toggle('tall', tall);
      this.draw();
    } // on a phone, two charts stand one above the other and need a taller figure
    if (this.lab.three && !this.error)
      pl.text(
        pl.small
          ? 'Drag to turn, pinch to zoom'
          : document.activeElement === this.canvas
            ? 'Scroll to zoom'
            : 'Drag to turn, click then scroll to zoom',
        pl.W - 14,
        pl.small ? 16 : pl.H - 14,
        { align: 'right', size: 12, ink: 'faint' },
      );
    this.q('[data-a=scrub]').value = this.t;
    if (this.s) {
      const r = this.lab.read ? this.lab.read(this.s, this.st.p, this.t) : [],
        h = r
          .map(
            ([l, v, c]) =>
              `<span class="${c || ''}">${l} <b>${typeof v === 'number' ? fmt(v) : v}</b></span>`,
          )
          .join('');
      if (h !== this.lastRead) this.q('.read').innerHTML = this.lastRead = h;
      const x = this.lab.live ? this.lab.live(this.s, this.st.p, this.t) : '';
      if (x !== this.lastTex && (!this.playing || now - (this.texAt || 0) > 90)) {
        this.texAt = now;
        this.lastTex = x;
        const e = this.q('.live');
        e.innerHTML = x ? tex(x) : '';
        e.hidden = !x;
        this.bindTerms?.(e);
      }
      if (!this.playing) this.talk();
    }
    const u = this.term;
    $$('.key button', this.el).forEach(b => b.classList.toggle('on', b.dataset.k === u));
    this.onhi(u);
    if (this.playing) this.draw();
  }
  talk() {
    const s = this.error || (this.lab.say && this.s ? this.lab.say(this.s, this.st.p, this.t) : ''),
      e = this.q('.say');
    if (e.textContent !== s) {
      e.textContent = s;
      this.canvas.setAttribute('aria-label', this.lab.title + '. ' + s);
    }
  }
  snapshot() {
    return {
      figure: this.lab.title,
      params: Object.fromEntries(
        (this.lab.params || []).map(d => [d.label.replace(/<[^>]+>/g, ''), this.st.p[d.id]]),
      ),
      results: Object.fromEntries(
        (this.s && this.lab.read ? this.lab.read(this.s, this.st.p, this.t) : []).map(r => [r[0], r[1]]),
      ),
    };
  }
  pointer() {
    const c = this.canvas,
      touch = new Map();
    let d = null,
      gap = 0;
    const at = e => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const near = ([x, y], m) =>
      (this.plot.handles || [])
        .map(h => ({ h, d: Math.hypot(h.x - x, h.y - y) }))
        .filter(o => o.d < m)
        .sort((a, b) => a.d - b.d)[0]?.h;
    const spread = () => {
      const [a, b] = [...touch.values()];
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    };
    c.addEventListener(
      'wheel',
      e => {
        if (!this.lab.three || (!e.ctrlKey && document.activeElement !== c)) return;
        e.preventDefault();
        this.zoom(Math.exp(-clamp(e.deltaY, -120, 120) * 0.0022));
      },
      { passive: false },
    );
    c.addEventListener('focus', () => this.draw());
    c.addEventListener('blur', () => this.draw());
    c.addEventListener('pointerdown', e => {
      const p = at(e),
        h = near(p, e.pointerType === 'touch' ? 34 : 20);
      if (h) {
        d = { fn: h.fn };
        this.canvas.setPointerCapture(e.pointerId);
        e.preventDefault();
      } else if (this.lab.three) {
        d = { cam: p };
        c.setPointerCapture(e.pointerId);
        touch.set(e.pointerId, p);
        if (touch.size === 2) gap = spread();
      } else if (this.lab.click) {
        this.lab.click(this.plot, this.s, this.st.p, p, this);
      }
    });
    c.addEventListener('pointermove', e => {
      const p = at(e);
      if (touch.has(e.pointerId)) touch.set(e.pointerId, p);
      if (touch.size === 2) {
        const n = spread();
        if (gap > 0) this.zoom(n / gap);
        gap = n;
        if (d) d.cam = p;
        return;
      }
      if (!d) {
        c.style.cursor = near(p, 20) ? 'grab' : this.lab.three ? 'move' : 'default';
        return;
      }
      if (d.fn) {
        d.fn(...p, this);
        this.draw();
      } else {
        this.plot.cam.az += (p[0] - d.cam[0]) * 0.008;
        this.plot.cam.el = clamp(this.plot.cam.el + (p[1] - d.cam[1]) * 0.008, -0.2, 1.5);
        d.cam = p;
        this.draw();
      }
    });
    const up = e => {
      touch.delete(e.pointerId);
      const [left] = touch.values();
      d = left ? { cam: left } : null;
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('keydown', e => {
      if (this.lab.three && /^[+=\-_0]$/.test(e.key)) {
        e.preventDefault();
        this.zoom(e.key === '0' ? 0 : /[+=]/.test(e.key) ? 1.25 : 0.8);
        return;
      }
      const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (e.key === ' ') {
        e.preventDefault();
        this.play(!this.playing);
        return;
      }
      if (!k) return;
      e.preventDefault();
      if (this.lab.three) {
        this.plot.cam.az += k[0] * 0.12;
        this.plot.cam.el = clamp(this.plot.cam.el + k[1] * 0.1, -0.2, 1.5);
        this.draw();
      } else if (k[0]) {
        this.play(false);
        this.go(Math.round(this.t) + k[0]);
      } else if (this.plot.handles.length) {
        const h = this.plot.handles[0];
        h.fn(h.x, h.y - k[1] * 8, this);
        this.draw();
      }
    });
  }
}

/* A poster that plays its figure by itself, in the colours of its experiment. */
class Poster {
  constructor(canvas, lab, scheme, delay = 0) {
    const S = SCHEMES[scheme],
      c = S.c;
    Object.assign(this, { c: canvas, lab, t: 0, hold: 0, fast: 1, delay });
    this.plot = new Plot(canvas);
    Object.assign(this.plot, {
      thumb: true,
      pal: {
        page: S.bg,
        pencil: S.ink,
        faint: S.ink,
        blue: S.ink,
        red: c[2],
        green: c[1],
        mark: c[0],
        c1: c[0],
        c0: c[1],
        c2: c[2],
      },
    });
    this.plot.cam = { az: -0.7, el: 0.5, ...lab.cam };
    this.io = new IntersectionObserver(
      e => {
        this.on = e[0].isIntersecting;
        if (this.on) this.loop();
      },
      { rootMargin: '60px' },
    );
    this.io.observe(canvas);
    const k = canvas.closest('a');
    k.addEventListener('pointerenter', () => {
      this.fast = 2.6;
    });
    k.addEventListener('pointerleave', () => {
      this.fast = 1;
    });
  }
  loop() {
    if (!this.raf && this.on) this.raf = requestAnimationFrame(n => this.frame(n));
  }
  frame(now) {
    this.raf = 0;
    if (!this.c.isConnected) {
      this.io.disconnect();
      return;
    }
    if (!this.on) return;
    const dt = now - (this.last || now);
    if (this.last && dt < 34) return this.loop();
    this.last = now;
    if (!this.s) {
      this.p = Object.fromEntries((this.lab.params || []).map(d => [d.id, d.value]));
      Object.assign(this.p, this.lab.poster);
      try {
        this.s = this.lab.run ? this.lab.run(this.p, {}) : {};
      } catch {
        return;
      }
      this.N = this.lab.frames ? this.lab.frames(this.s, this.p) : 1;
      if (REDUCED.matches) this.t = (this.N - 1) * 0.6;
    } else if (!REDUCED.matches) {
      const s = Math.min(0.1, dt / 1000) * this.fast;
      this.plot.cam.az += s * 0.35;
      if (this.hold > 0) {
        this.hold -= s;
        if (this.hold <= 0) this.t = 0;
      } else {
        this.t += s * Math.max((this.lab.fps || 10) * 0.8, this.N / 9);
        if (this.t >= this.N - 1) {
          this.t = this.N - 1;
          this.hold = 1.6;
        }
      }
    }
    this.plot.begin();
    try {
      this.lab.draw(this.plot, this.s, this.p, this.t, {
        key: 1,
        mem: {},
        fig: { set() {}, run() {}, st: {} },
      });
    } catch (e) {
      console.error(this.lab.title, e);
    }
    if (!REDUCED.matches) this.loop();
  }
}
