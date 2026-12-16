/* Data as beads: thousands of lit spheres that fly from one shape to the next.
   Plain WebGL, one draw call. Shapes come from the same algorithms as the figures wherever the shape is a result. */
const SCHEMES = {
  blue: {
    bg: '#2433E0',
    ink: '#FFFFFF',
    c: ['#FFB21A', '#FFFFFF', '#FF6A3D', '#93A0FF', '#FF9CC2', '#7CE0C3', '#FF3D8B'],
  },
  yellow: {
    bg: '#FFB81C',
    ink: '#14120A',
    c: ['#2433E0', '#FFFFFF', '#E2136A', '#14120A', '#007A52', '#FF6A1F'],
  },
  pink: {
    bg: '#FF4F7B',
    ink: '#1A0610',
    c: ['#FFFFFF', '#FFD23F', '#2433E0', '#5B0024', '#FFB3C8', '#00B37A'],
  },
  green: {
    bg: '#007A52',
    ink: '#FFFFFF',
    c: ['#FFD23F', '#FFFFFF', '#FF7A45', '#063B2A', '#8FF0C4', '#FF9CC2'],
  },
  sky: {
    bg: '#7CC7F2',
    ink: '#07202E',
    c: ['#FFFFFF', '#2433E0', '#FF5A36', '#FFD23F', '#07202E', '#E2136A'],
  },
  paper: {
    bg: '#F2F3F5',
    ink: '#0C0D10',
    c: ['#2433E0', '#FF8A00', '#E2136A', '#0E9F6E', '#1BA3DC', '#0C0D10'],
  },
  ink: {
    bg: '#111216',
    ink: '#FFFFFF',
    c: ['#FFB21A', '#FF4F7B', '#FFFFFF', '#5D6BFF', '#2FD39A', '#7CC7F2'],
  },
};
const LOOK = {
  // colour scheme, shape before, shape after
  intro: ['pink', 'question', 'clusters'],
  math: ['blue', 'valley', 'ellipsoid'],
  data: ['yellow', 'signs', 'matrix'],
  pipeline: ['sky', 'pipe', 'split'],
  scrape: ['ink', 'markup', 'table'],
  prep: ['pink', 'uneven', 'bell'],
  features: ['green', 'rings', 'bowl'],
  validation: ['blue', 'folds', 'wave'],
  knn: ['yellow', 'moons', 'query'],
  nb: ['sky', 'dice', 'twobells'],
  linear: ['blue', 'noisyplane', 'plane'],
  logistic: ['pink', 'step', 'sigmoid'],
  svm: ['ink', 'touching', 'street'],
  tree: ['green', 'sprout', 'tree'],
  forest: ['yellow', 'tree', 'forest'],
  pca: ['sky', 'tilted', 'flat'],
  manifold: ['pink', 'roll', 'sheet'],
  kmeans: ['blue', 'unnamed', 'clusters'],
  face: ['ink', 'scan', 'face'],
  project: ['paper', 'students', 'sorted'],
};
const Shapes = (() => {
  const g = ML.gauss,
    U = (r, a = -1, b = 1) => a + (b - a) * r(),
    many = f => (n, r) => Array.from({ length: n }, (_, i) => f(i, n, r));
  const ball = r => {
    let p;
    do p = [U(r), U(r), U(r)];
    while (ML.dot(p, p) > 1);
    return p;
  };
  const grid = (i, n, w = 1.5) => {
    const k = Math.ceil(Math.sqrt(n));
    return [(((i % k) / (k - 1)) * 2 - 1) * w, ((Math.floor(i / k) / (k - 1)) * 2 - 1) * w];
  };
  const raster = (draw, w = 220, h = 120) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = '#000';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff';
    draw(x, w, h);
    const d = x.getImageData(0, 0, w, h).data,
      o = [];
    for (let i = 0; i < w * h; i++)
      if (d[4 * i] > 120) o.push([((i % w) / w) * 2 - 1, 1 - (Math.floor(i / w) / h) * 2]);
    return o;
  };
  /* Grows a tree as a list of branches, each splitting into two shorter ones. */
  const branch = (r, depth, x0, s, w = 0.42) => {
    const L = [];
    const go = (p, a, b, len, d) => {
      const q = [
        p[0] + len * Math.sin(a) * Math.cos(b),
        p[1] + len * Math.cos(a),
        p[2] + len * Math.sin(a) * Math.sin(b),
      ];
      L.push([p, q, d]);
      if (d < depth) {
        go(q, a + w + 0.1 * r(), b + 1.2 * r(), len * 0.74, d + 1);
        go(q, a - w - 0.1 * r(), b + 1.2 * r(), len * 0.74, d + 1);
      }
    };
    go([x0, -1.35 * s, 0], 0, 0, 0.92 * s, 0);
    return L;
  };
  const onTree = (L, i, n, r, s) => {
    const w = L.map(b => Math.pow(0.62, b[2]) + 0.12),
      T = ML.sum(w);
    let t = r() * T,
      k = 0;
    while ((t -= w[k]) > 0 && k < L.length - 1) k++;
    const [p, q, d] = L[k],
      f = r(),
      th = 0.085 * s * Math.pow(0.66, d),
      m = Math.max(...L.map(b => b[2])),
      leaf = d === m && r() < 0.75,
      o = p.map((v, j) => mix(v, q[j], leaf ? 0.6 + 0.6 * f : f) + (leaf ? 0.085 * s : th * 0.6) * g(r));
    return [...o, leaf ? (r() < 0.5 ? 0 : 2) : d < 2 ? 3 : 1, leaf ? 1.05 : 0.8];
  };
  const sph = (r, k = 1) => {
    const y = U(r),
      a = 6.283 * r(),
      q = Math.sqrt(1 - y * y);
    return [k * q * Math.cos(a), k * y, k * q * Math.sin(a)];
  };
  const even = i => {
    let k = 0;
    return () => ((i + 1) * [0.8813, 0.7767, 0.6845, 0.6032, 0.5316][k++ % 5]) % 1;
  }; // spreads points evenly, without the holes that pure chance leaves
  const box = (r, [x, y, z], [a, b, c]) => {
    const p = [U(r), U(r), U(r)],
      w = [b * c, a * c, a * b];
    let t = r() * (w[0] + w[1] + w[2]),
      j = 0;
    while ((t -= w[j]) > 0 && j < 2) j++;
    p[j] = p[j] < 0 ? -1 : 1;
    return [x + a * p[0], y + b * p[1], z + c * p[2]];
  }; // a point on the surface of a box
  const pick = (r, w) => {
    let t = r() * ML.sum(w),
      k = 0;
    while ((t -= w[k]) > 0 && k < w.length - 1) k++;
    return k;
  };
  const cut =
    (draw, { k = 1.15, z = 0.2, c = () => 0, s = 0.85 } = {}) =>
    (n, r) => {
      const P = raster(draw);
      return ML.range(n).map(i => {
        const p = P[Math.floor(r() * P.length)];
        return [(p[0] * k * 11) / 6, p[1] * k, (i % 3 ? 1 : -1) * z * (i % 4 ? 1 : r()), c(p, i), s];
      });
    }; // a flat drawing with thickness
  const say = (t, px) => (x, w, h) => {
    x.font = `900 ${px}px "Mona Sans Variable",sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(t, w / 2, h / 2 + px * 0.05);
  };
  const PIPS = [
    [[0, 0]],
    [
      [-1, -1],
      [1, 1],
    ],
    [
      [-1, -1],
      [0, 0],
      [1, 1],
    ],
    [
      [-1, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
    ],
    [
      [-1, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [0, 0],
    ],
    [
      [-1, -1],
      [-1, 0],
      [-1, 1],
      [1, -1],
      [1, 0],
      [1, 1],
    ],
  ];
  const S = {
    /* opening shapes of the experiments */
    question: cut(say('?', 128), { k: 1.3, z: 0.22, c: p => (p[1] < -0.42 ? 1 : 0), s: 0.95 }),
    valley: many((i, n, r) => {
      const a = 6.283 * r(),
        q = 1.6 * Math.sqrt(r()),
        x = q * Math.cos(a),
        z = q * Math.sin(a),
        h = 0.3 * x * x + 0.68 * z * z;
      return i % 40 === 0
        ? (t => [
            1.45 * (1 - t),
            -0.86 + 0.3 * (1.45 * (1 - t)) ** 2 + 0.68 * (0.9 * (1 - t) ** 3) ** 2,
            0.9 * (1 - t) ** 3,
            6,
            2.2,
          ])(r())
        : [x, -0.95 + h, z, [1, 3, 0][Math.floor(h * 4.2) % 3], 0.85];
    }),
    signs: cut(
      (x, w, h) => {
        x.font = '900 84px "Mona Sans Variable",sans-serif';
        x.textBaseline = 'middle';
        x.fillText('A', 4, h / 2 + 5);
        x.fillText('7', 88, h / 2 + 5);
        x.beginPath();
        x.moveTo(184, 90);
        x.bezierCurveTo(130, 54, 152, 22, 184, 46);
        x.bezierCurveTo(216, 22, 238, 54, 184, 90);
        x.fill();
      },
      { k: 0.88, c: p => (p[0] < -0.28 ? 0 : p[0] < 0.3 ? 1 : 2), s: 0.8 },
    ),
    pipe: many((i, n, r) => {
      const X = [-1.3, -0.43, 0.43, 1.3],
        Y = [0.28, -0.28, 0.28, -0.28],
        k = pick(r, [5, 5, 5, 5, 1.2, 1.2, 1.2]);
      if (k < 4) return [...sph(r, 0.4).map((v, j) => v + [X[k], Y[k], 0][j]), [0, 1, 2, 3][k], 0.9];
      const a = k - 4,
        t = r(),
        q = sph(r, 0.1);
      return [mix(X[a], X[a + 1], t) + q[0], mix(Y[a], Y[a + 1], t) + q[1], q[2], 4, 0.7];
    }),
    dice: many((i, n, r) => {
      const k = i % 6,
        j = Math.floor(i / 6) + 1,
        u = ((j * 0.7549) % 1) * 2 - 1,
        v = ((j * 0.5698) % 1) * 2 - 1,
        s = k % 2 ? 1 : -1,
        pip = PIPS[[4, 1, 2, 3, 0, 5][k]].some(([a, b]) => Math.hypot(u - a * 0.52, v - b * 0.52) < 0.2),
        e = 1 - 0.06 * Math.max(Math.abs(u), Math.abs(v)) ** 8,
        p = [
          [s * e, u, v],
          [u, s * e, v],
          [u, v, s * e],
        ][Math.floor(k / 2)];
      return [...p.map(q => q * 0.98), pip ? 1 : 0, pip ? 1.15 : 0.9];
    }),
    touching: many((i, n, r) => {
      const c = i % 2 ? 1 : -1,
        x = c * (0.07 + 0.45 * Math.abs(g(r))),
        y = 0.55 * g(r),
        z = 0.5 * g(r);
      return [x * 0.9 - y * 0.28, y * 0.9 + x * 0.28, z, c > 0 ? 1 : 0];
    }),
    sprout: (n, r) => {
      const L = branch(r, 3, 0, 1.05, 0.5);
      return ML.range(n).map(i => onTree(L, i, n, r, 1.15));
    },
    unnamed: (n, r) => S.clusters(n, r).map(([x, y, z]) => [x, y, z, 1]),
    /* section headers */
    stairs: many(i => {
      const r = even(i),
        k = pick(r, [3, 4, 5, 6, 7]),
        h = 0.2 + 0.19 * k;
      return [...box(r, [(k - 2) * 0.62, -1.05 + h, 0], [0.3, h, 0.42]), [0, 1, 2, 4, 5][k], 0.85];
    }),
    tick: cut(
      (x, w, h) => {
        x.lineWidth = 25;
        x.lineCap = x.lineJoin = 'round';
        x.strokeStyle = '#fff';
        x.beginPath();
        x.moveTo(62, 62);
        x.lineTo(96, 96);
        x.lineTo(160, 24);
        x.stroke();
      },
      { k: 1.35, z: 0.24, c: (p, i) => (i % 9 === 0 ? 1 : 0), s: 1 },
    ),
    plot: many((i, n, r) => {
      const q = sph(r),
        k = i % 10;
      if (k < 3)
        return i % 2
          ? [-1.6 + 3.3 * r(), -1 + 0.05 * q[1], 0.05 * q[2], 1, 0.75]
          : [-1.6 + 0.05 * q[0], -1 + 2.1 * r(), 0.05 * q[2], 1, 0.75];
      if (k < 6) {
        const x = U(r, -1.5, 1.6);
        return [x, -0.85 + 1.7 * ML.sigmoid(3.4 * x) + 0.07 * q[1], 0.07 * q[2], 2, 0.85];
      }
      const b = Math.floor(r() * 12),
        x = -1.3 + b * 0.25,
        up = (b * 7) % 12 < b;
      return [
        x + 0.13 * q[0],
        (up ? 0.62 : -0.6) + 0.24 * Math.sin(b * 5) + 0.13 * q[1],
        0.13 * q[2],
        up ? 3 : 5,
        0.8,
      ];
    }),
    cube: many((i, n, r) => {
      const q = sph(r);
      if (i % 5 < 2) {
        const k = i % 3,
          c = [
            [-0.35, -0.3, 0.2],
            [0.4, 0.1, -0.3],
            [0, 0.42, 0.35],
          ][k],
          s = [0.36, 0.42, 0.28][k];
        return [...q.map((v, j) => c[j] + s * v), k, 0.95];
      }
      const a = i % 3,
        p = [0, 1, 2].map(j => (j === a ? U(r) : r() < 0.5 ? -1 : 1));
      return [...p.map((v, j) => v * 1.02 + 0.05 * q[j]), 3, 0.8];
    }),
    play: cut(
      (x, w, h) => {
        x.lineWidth = 11;
        x.strokeStyle = '#fff';
        x.beginPath();
        x.arc(w / 2, h / 2, 52, 0, 7);
        x.stroke();
        x.lineJoin = 'round';
        x.beginPath();
        x.moveTo(96, 36);
        x.lineTo(136, 60);
        x.lineTo(96, 84);
        x.closePath();
        x.stroke();
        x.fill();
      },
      { k: 1.35, c: p => (Math.hypot((p[0] * 11) / 6, p[1]) > 0.72 ? 0 : 1), s: 0.95 },
    ),
    sliders: many((i, n, r) => {
      const k = i % 3,
        q = sph(r),
        y = (1 - k) * 0.78,
        at = [-0.65, 0.8, 0.05][k];
      if (i % 5 < 3) return [at + 0.3 * q[0], y + 0.3 * q[1], 0.3 * q[2], [0, 1, 2][k], 0.9];
      const x = U(r, -1.65, 1.65);
      return [x, y + 0.06 * q[1], 0.06 * q[2], x < at ? [0, 1, 2][k] : 3, 0.75];
    }),
    target: many((i, n, r) => {
      const a = 6.283 * r(),
        q = 1.32 * Math.sqrt(r()),
        k = Math.floor(q / 0.265);
      return [
        q * Math.cos(a),
        q * Math.sin(a),
        (i % 2 ? 1 : -1) * 0.07 + 0.09 * (4 - k),
        k === 0 ? 2 : k % 2 ? 0 : 1,
        0.95,
      ];
    }),
    snake(n, r) {
      const path = t => {
          const u = Math.min(1, t / 0.8),
            a = u * 16.3,
            R = 1.28 - 0.62 * u,
            p = [R * Math.cos(a), -1 + 0.8 * u, R * Math.sin(a)];
          if (t <= 0.8) return p;
          const v = (t - 0.8) / 0.2,
            e = v * v * (3 - 2 * v);
          return [mix(p[0], 0.1, e) + 0.22 * Math.sin(3.14 * v), -0.2 + 1.15 * v, mix(p[2], 0.75, e)];
        },
        H = path(1);
      return ML.range(n).map(i => {
        const q = sph(r);
        if (i % 9 === 0) {
          const eye = i % 18 ? 1 : -1,
            b = i % 4 === 0;
          return b
            ? [H[0] + eye * 0.15 + 0.07 * q[0], H[1] + 0.15 + 0.07 * q[1], H[2] + 0.3 + 0.07 * q[2], 3, 0.8]
            : [H[0] + 0.27 * q[0], H[1] + 0.05 + 0.23 * q[1], H[2] + 0.12 + 0.33 * q[2], 0, 0.9];
        }
        const t = Math.sqrt(r()) * 0.55 + r() * 0.45,
          p = path(t),
          w = 0.19 * Math.min(1, 0.25 + 6 * t);
        return [...p.map((v, j) => v + w * q[j]), Math.floor(t * 34) % 3 === 0 ? 1 : 0, 0.85];
      });
    },
    barrels: (n, r) => {
      const h = [649, 5160, 414, 440, 1797].map(v => (Math.log10(v) - 2) * 0.62);
      return ML.range(n).map(() => {
        const k = pick(
            r,
            h.map(v => v + 0.12),
          ),
          a = 6.283 * r(),
          top = r() < 0.16,
          q = 0.29 * (top ? Math.sqrt(r()) : 1),
          y = top ? 1 : U(r),
          yy = -1.05 + h[k] * (1 + y);
        return [
          (k - 2) * 0.7 + q * Math.cos(a),
          yy,
          q * Math.sin(a),
          Math.floor((yy + 1.05) / 0.26) % 2 ? [0, 1, 2, 4, 5][k] : 3,
          0.85,
        ];
      });
    }, // heights follow the logarithm of the number of rows
    gear: many((i, n, r) => {
      const k = i % 4 === 0 ? 1 : 0,
        s = k ? 0.5 : 0.92;
      let a, q;
      do {
        a = 6.283 * r();
        q = 1.3 * Math.sqrt(r());
      } while (q < 0.45 || q > (Math.cos(9 * a) > 0 ? 1.3 : 1.02));
      const z = i % 5 < 3 ? (i % 2 ? 1 : -1) : U(r);
      return [
        (k ? 1.32 : -0.38) + s * q * Math.cos(a + k * 0.2),
        (k ? 0.86 : -0.22) + s * q * Math.sin(a + k * 0.2),
        0.2 * z,
        q < 0.62 ? 2 : k,
        k ? 0.75 : 0.95,
      ];
    }),
    city(n, r) {
      const T = [
          [-1.3, 0.25, 0.5],
          [-0.62, -0.3, 0.85],
          [0.02, 0.2, 1.12],
          [0.7, -0.25, 0.68],
          [1.35, 0.2, 0.92],
          [-1.02, 1, 0.28],
          [0.36, 1.02, 0.36],
          [1.08, 1, 0.24],
        ],
        w = T.map(t => 0.25 + t[2]);
      return ML.range(n).map(i => {
        const e = even(i),
          k = pick(e, w),
          [x, z, h] = T[k],
          p = box(e, [x, -1.1 + h, z], [0.27, h, 0.27]),
          v = (p[1] + 1.1) % 0.24,
          lit =
            v > 0.07 &&
            v < 0.18 &&
            p[1] < 2 * h - 1.2 &&
            (Math.abs(p[0] - x) < 0.2 || Math.abs(p[2] - z) < 0.2);
        return [...p, lit ? 0 : [1, 3, 5, 2][k % 4], 0.82];
      });
    },
    podium: many(i => {
      const r = even(i),
        k = pick(r, [5, 4, 3.2, 1.4, 1.4, 1.4]),
        j = k % 3,
        h = [0.72, 0.48, 0.3][j],
        x = [0, -1.02, 1.02][j];
      return k < 3
        ? [...box(r, [x, -1.1 + h, 0], [0.49, h, 0.5]), [1, 3, 3][j], 0.9]
        : [...sph(r, 0.34).map((v, q) => v + [x, -1.1 + 2 * h + 0.36, 0][q]), [0, 2, 4][j], 0.9];
    }),
    initials: cut(say('ZH', 104), { k: 1.25, z: 0.24, c: p => (p[0] < -0.09 ? 0 : 2), s: 0.95 }),
    /* the last scene: one bead for each real student; the 100 who failed fall */
    closing: (n, r) => S.students(n, r).map(p => [p[0], p[1] + 0.12, p[2], 1, p[4]]),
    fallen: (n, r) => {
      let k = 0;
      return S.closing(n, r).map((p, i) =>
        DATA.rows[i]?.G3 < 10
          ? [
              ((k % 25) - 12) * 0.105 + 0.03 * g(r),
              -1.42 + Math.floor(k++ / 25) * 0.1,
              0.35 + 0.12 * g(r),
              6,
              3.1,
            ]
          : p,
      );
    },
    cloud: many((i, n, r) => {
      const p = ball(r);
      return [...p.map(v => v * 1.7), i % 6, 0.7 + 0.7 * r()];
    }),
    ball: many((i, n) => {
      const y = 1 - (2 * (i + 0.5)) / n,
        a = i * 2.399963,
        q = Math.sqrt(1 - y * y);
      return [
        1.25 * q * Math.cos(a),
        1.25 * y,
        1.25 * q * Math.sin(a),
        Math.abs(y) > 0.86 ? 2 : Math.floor((a % 6.283) / 1.571) % 2 ? 0 : 1,
      ];
    }),
    ellipsoid: (n, r) =>
      S.ball(n, r).map(([x, y, z, c]) => [1.75 * x * 0.9 + 0.75 * y, 0.75 * x * 0.9 + 0.95 * y, z * 0.5, c]),
    clusters(n, r) {
      const C = ML.range(6).map(i => [
          1.35 * Math.cos(i * 2.4) * (0.5 + 0.12 * i),
          1.1 - 0.44 * i,
          1.2 * Math.sin(i * 2.4),
        ]),
        X = ML.range(n).map(i => C[i % 6].map(v => v + 0.2 * g(r))),
        m = ML.kmeansFit(X.slice(0, 600), 6, { seed: 4 });
      return X.map(x => [...x, ML.nearest(m.C, x)]);
    },
    matrix: many((i, n) => {
      const R = 12,
        C = 9,
        per = Math.ceil(n / (R * C)),
        c = Math.floor(i / per),
        k = Math.ceil(Math.cbrt(per)),
        j = i % per,
        u = [j % k, Math.floor(j / k) % k, Math.floor(j / k / k)].map(v => (v / (k - 1) - 0.5) * 0.2);
      return [
        ((c % C) - 4) * 0.34 + u[0],
        (5.5 - Math.floor(c / C)) * 0.225 + u[1] * 0.75,
        u[2],
        c % C === 8 ? 2 : Math.floor(c / C) % 2 ? 0 : 1,
        0.62,
      ];
    }),
    block: many((i, n) => {
      const k = Math.ceil(Math.cbrt(n)),
        f = v => (v / (k - 1) - 0.5) * 1.9;
      return [f(i % k), f(Math.floor(i / k) % k), f(Math.floor(i / k / k)), i % 5 === 0 ? 2 : 0, 0.9];
    }),
    split: (n, r) => {
      const A = S.block(n, r);
      return A.map(([x, y, z, c, s], i) =>
        c === 2
          ? [1.25 + x * 0.42, y * 0.78, z * 0.42, 2, s]
          : [-0.62 + x * 0.78, y * 0.78, z * 0.78, i % 2, s],
      );
    },
    markup(n, r) {
      const P = raster((x, w, h) => {
        x.font = '900 92px "Mona Sans Variable",sans-serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText('</>', w / 2, h / 2);
      });
      return ML.range(n).map(i => {
        const p = P[Math.floor(r() * P.length)];
        return [
          p[0] * 1.75,
          p[1] * 0.95,
          U(r, -0.18, 0.18),
          i % 7 === 0 ? 1 : p[0] < -0.25 ? 0 : p[0] < 0.3 ? 2 : 3,
          0.75,
        ];
      });
    },
    table: many((i, n, r) => {
      const c = i % 4,
        w = Math.floor(i / 4) % 8;
      return [
        (c - 1.5) * 0.8 + U(r, -0.33, 0.33),
        (3.5 - w) * 0.32 + U(r, -0.1, 0.1),
        U(r, -0.05, 0.05),
        w === 0 ? 2 : c,
        0.72,
      ];
    }),
    uneven: many((i, n, r) => {
      const t = -Math.log(1 - r()) * 0.62;
      return [
        -1.45 + Math.min(2.9, t * 1.25),
        U(r) * 0.3 + 0.8 * Math.sin(t * 9),
        U(r) * 0.5,
        r() < 0.18 ? 2 : i % 2,
        0.5 + 1.3 * r(),
      ];
    }),
    bell: many((i, n, r) => {
      const x = ML.clampN(g(r), -2.6, 2.6),
        b = Math.round(x * 5) / 5,
        top = 2 * Math.exp((-b * b) / 2);
      return [
        b * 0.66 + U(r, -0.05, 0.05),
        -1 + r() * top,
        U(r, -0.3, 0.3),
        Math.abs(b) < 1 ? 0 : Math.abs(b) < 2 ? 1 : 2,
        0.85,
      ];
    }),
    rings: many((i, n, r) => {
      const c = i % 2,
        a = 6.283 * r(),
        q = (c ? 0.55 : 1.5) + 0.09 * g(r);
      return [q * Math.cos(a), -0.55 + 0.03 * g(r), q * Math.sin(a), c ? 0 : 1];
    }),
    bowl: (n, r) => S.rings(n, r).map(([x, y, z, c]) => [x, -1.05 + 0.82 * (x * x + z * z), z, c]),
    folds: many((i, n, r) => {
      const k = i % 5;
      return [(k - 2) * 0.68 + U(r, -0.12, 0.12), U(r, -1, 1), U(r, -0.8, 0.8), k === 2 ? 2 : 0, 0.9];
    }),
    wave: many((i, n) => {
      const [x, z] = grid(i, n, 1.75);
      return [
        x,
        0.5 * Math.sin(2.4 * x) * Math.cos(1.2 * z) + 0.18 * x,
        z,
        Math.floor((x + 1.75) / 0.7) % 5 === 2 ? 2 : 0,
        0.85,
      ];
    }),
    moons: many((i, n, r) => {
      const c = i % 2,
        a = Math.PI * r();
      return [
        (c ? Math.cos(a) - 0.5 : 0.5 - Math.cos(a)) * 1.15 + 0.09 * g(r),
        (c ? Math.sin(a) - 0.25 : 0.25 - Math.sin(a)) * 1.25 + 0.09 * g(r),
        0.22 * g(r),
        c ? 0 : 2,
      ];
    }),
    query: (n, r) => {
      const M = S.moons(n, r),
        q = [0.25, 0.25, 0],
        o = M.map((p, i) => [ML.dist(p.slice(0, 3), q), i]).sort((a, b) => a[0] - b[0]);
      o.slice(0, Math.floor(n * 0.16)).forEach(([, i]) => {
        const y = 1 - 2 * r(),
          a = 6.283 * r(),
          w = Math.sqrt(1 - y * y);
        M[i] = [q[0] + 0.62 * w * Math.cos(a), q[1] + 0.62 * y, 0.62 * w * Math.sin(a), 1, 1];
      });
      return M;
    },
    twobells: many((i, n, r) => {
      const c = i % 2,
        a = 6.283 * r(),
        q = Math.sqrt(r()) * 1.0,
        x = q * Math.cos(a),
        z = q * Math.sin(a);
      return [
        (c ? 0.68 : -0.68) + x * 0.85,
        -1 + 1.9 * Math.exp(-q * q * 4.2) * Math.sqrt(r() * 0.1 + 0.9),
        z * 0.85,
        c ? 1 : 2,
      ];
    }),
    plane: many((i, n) => {
      const [x, z] = grid(i, n, 1.6);
      return [
        x,
        0.55 * x - 0.25 * z,
        z,
        (Math.floor((x + 1.6) * 2.5) + Math.floor((z + 1.6) * 2.5)) % 2 ? 0 : 1,
        0.85,
      ];
    }),
    noisyplane: (n, r) => S.plane(n, r).map(([x, y, z, c, s]) => [x, y + 0.42 * g(r), z, c, s]),
    step: many((i, n, r) => {
      const [x, z] = grid(i, n, 1.6),
        up = x + 0.35 * g(r) > 0;
      return [x, up ? 0.85 : -0.85, z, up ? 1 : 2, 0.85];
    }),
    sigmoid: many((i, n) => {
      const [x, z] = grid(i, n, 1.6),
        p = ML.sigmoid(5 * x);
      return [x, -0.85 + 1.7 * p, z, p > 0.5 ? 1 : 2, 0.85];
    }),
    mixed: many((i, n, r) => [0.95 * g(r) * 0.8, 0.8 * g(r), 0.8 * g(r), i % 2]),
    street: many((i, n, r) => {
      const c = i % 2 ? 1 : -1,
        sv = i % 60 < 2,
        x = c * (sv ? 0.42 : 0.55 + 0.5 * Math.abs(g(r)));
      let y = 0.72 * g(r),
        z = 0.72 * g(r);
      return [x * 0.9 - y * 0.28, y * 0.9 + x * 0.28, z, sv ? 2 : c > 0 ? 1 : 0, sv ? 2 : 1];
    }),
    tree: (n, r) => {
      const L = branch(r, 6, 0, 1);
      return ML.range(n).map(i => onTree(L, i, n, r, 1));
    },
    forest: (n, r) => {
      const T = [
        [-1.45, 0.62, -0.5],
        [-0.75, 0.8, 0.35],
        [0, 1, -0.2],
        [0.8, 0.74, 0.4],
        [1.5, 0.6, -0.4],
      ].map(([x, s, z]) => ({ L: branch(r, 5, x, s), s, z }));
      return ML.range(n).map(i => {
        const t = T[i % 5],
          p = onTree(t.L, i, n, r, t.s);
        p[2] += t.z;
        p[1] -= 1.35 * (1 - t.s);
        return p;
      });
    },
    tilted: many((i, n, r) => {
      const a = 1.05 * g(r),
        b = 0.38 * g(r),
        c = 0.2 * g(r);
      return [0.82 * a - 0.57 * b, 0.57 * a + 0.82 * b, c, a > 0.5 ? 1 : a < -0.5 ? 0 : 2];
    }),
    flat: (n, r) =>
      S.tilted(n, r).map(([x, y, z, c]) => {
        const a = 0.82 * x + 0.57 * y;
        return [a * 1.25, 0.03 * z, 0.03 * z, c];
      }),
    roll: many((i, n, r) => {
      const t = 4.4 + 8.6 * Math.sqrt((i + r()) / n);
      return [
        (t * Math.cos(t)) / 8.6,
        (t * Math.sin(t)) / 8.6,
        U(r, -0.85, 0.85),
        Math.min(3, Math.floor((t - 4.4) / 2.16)),
        0.85,
      ];
    }),
    sheet: many((i, n, r) => {
      const f = Math.sqrt((i + r()) / n),
        L = f * f;
      return [
        (mix(f, L, 0.7) * 2 - 1) * 1.85,
        0.05 * Math.sin(8 * f),
        U(r, -0.85, 0.85),
        Math.min(3, Math.floor((f * 8.6) / 2.16)),
        0.85,
      ];
    }),
    scan: many((i, n) => {
      const [x, y] = grid(i, n, 1.35);
      return [x, y, 0, i % 6 < 4 ? 3 : i % 6 === 4 ? 5 : 0, 0.6];
    }),
    face(n, r) {
      const k = Math.ceil(Math.sqrt(n)),
        I = new Float64Array(k * k).fill(0.12);
      Faces.draw(I, k, k, k / 2, k / 2, k * 0.98, ML.rng(8), true);
      const on = 0.2;
      return ML.range(n).map(i => {
        const x = ((i % k) / (k - 1)) * 2 - 1,
          y = 1 - (Math.floor(i / k) / (k - 1)) * 2,
          v = I[i] ?? 0.12,
          skin = v > 0.4,
          dark = v < 0.3 && Math.hypot(x / 0.84, y / 0.94) < 0.95,
          z = skin
            ? 0.75 * Math.sqrt(Math.max(0, 1 - (x / 0.95) ** 2 - (y / 1.05) ** 2))
            : dark
              ? 0.42
              : -0.35;
        return [x * 1.4, y * 1.4, z, skin ? 0 : dark ? 1 : 3, skin ? 0.95 : dark ? 1.1 : 0.45];
      });
    },
    /* shapes made from the other real datasets */
    mail(n, r) {
      const P = raster((x, w, h) => {
          x.lineWidth = 9;
          x.lineJoin = 'round';
          x.strokeStyle = '#fff';
          x.strokeRect(30, 14, w - 60, h - 28);
          x.beginPath();
          x.moveTo(32, 18);
          x.lineTo(w / 2, 72);
          x.lineTo(w - 32, 18);
          x.stroke();
        }),
        Q = raster((x, w, h) => x.fillRect(34, 18, w - 68, h - 36));
      return ML.range(n).map(i => {
        const a = i % 3 === 0,
          L = a ? P : Q,
          p = L[Math.floor(r() * L.length)];
        return [
          p[0] * 1.7,
          p[1] * 1.15,
          a ? 0.16 + U(r, 0, 0.08) : U(r, -0.14, 0.08),
          a ? 1 : 0,
          a ? 0.9 : 0.75,
        ];
      });
    },
    mailsorted: many((i, n, r) => {
      const s = i % 8 === 0,
        p = ball(r),
        k = s ? 0.52 : 0.98;
      return [(s ? 1.45 : -0.45) + p[0] * k, (s ? 0.05 : 0) + p[1] * k, p[2] * k, s ? 1 : 0, s ? 1.15 : 0.9];
    }),
    homesflat: (n, r) => S.homes(n, r).map(p => [p[0], -0.75, p[2], p[3], p[4]]),
    homes(n, r) {
      const H = Real.houses();
      return ML.range(n).map(i => {
        const h = H[i % H.length],
          k = Math.floor(i / H.length) / Math.max(1, Math.floor(n / H.length) - 1);
        return [
          (h.lon - 121.533) * 36,
          -0.95 + ((Math.min(1, k) * h.price) / 70) * 1.7,
          -(h.lat - 24.969) * 36,
          h.price > 45 ? 0 : h.price > 28 ? 1 : 2,
          0.72,
        ];
      });
    },
    crowd: (n, r) => S.customers(n, r).map(([x, y, z, c, s]) => [x, y, z, 3, s]),
    customers(n, r) {
      const s = Groups.lab.run({ k: 3, how: 'w', init: 'k-means++', seed: 7 }, {}),
        Z = s.X.map(x => s.P.project(x, 3));
      return ML.range(n).map(i =>
        i < Z.length * 4
          ? [
              Z[i % Z.length][0] * 0.48 + 0.045 * g(r),
              Z[i % Z.length][1] * 0.48 + 0.045 * g(r),
              Z[i % Z.length][2] * 0.48 + 0.045 * g(r),
              s.m.labels[i % Z.length],
              1.15,
            ]
          : [0, 0, -2, 0, 0],
      );
    },
    eight(n, r) {
      const D = Real.digits(),
        x = D.X[D.y.map((v, i) => (v === 3 ? i : -1)).filter(i => i >= 0)[7]],
        per = Math.floor(n / 64),
        m = Math.floor(Math.cbrt(per));
      return ML.range(n).map(i => {
        const c = i % 64,
          j = Math.floor(i / 64),
          v = x[c] / 16,
          k = 0.05 + 0.085 * v,
          q = [j % m, Math.floor(j / m) % m, Math.floor(j / m / m)].map(u => (u / (m - 1) - 0.5) * 2 * k),
          on = v > 0.1;
        if (j >= m ** 3 || (!on && j >= 4)) return [((c % 8) - 3.5) * 0.34, 0, -2, 0, 0];
        return on
          ? [
              ((c % 8) - 3.5) * 0.34 + q[0],
              (3.5 - Math.floor(c / 8)) * 0.34 + q[1],
              q[2] * (1 + 1.6 * v),
              v > 0.45 ? 0 : 4,
              0.55 + 0.45 * v,
            ]
          : [
              ((c % 8) - 3.5) * 0.34 + ((j % 2) - 0.5) * 0.05,
              (3.5 - Math.floor(c / 8)) * 0.34 + ((j >> 1) - 0.5) * 0.05,
              0,
              4,
              0.5,
            ];
      });
    }, // one digit: 64 cells, each as large as its number
    digits(n) {
      const D = Digits();
      return ML.range(n).map(i =>
        i < D.Z.length
          ? [D.Z[i][0] / 19, D.Z[i][1] / 19, D.Z[i][2] / 19, D.y[i] % 6, 1.55]
          : [0, 0, -2, 0, 0],
      );
    },
    /* one bead for each real student; spare beads shrink to nothing */
    students(n, r) {
      const R = DATA.rows,
        w = 38;
      return ML.range(n).map(i =>
        i < R.length
          ? [((i % w) - (w - 1) / 2) * 0.094, (R.length / w / 2 - Math.floor(i / w)) * 0.115, 0, 0, 2.5]
          : [U(r) * 2, U(r) * 2, -1, 0, 0],
      );
    },
    flagged: (n, r) =>
      S.students(n, r).map((p, i) =>
        i < DATA.rows.length
          ? [
              p[0],
              p[1],
              DATA.rows[i].G3 < 10 ? 0.35 : 0,
              DATA.rows[i].G3 < 10 ? 2 : 0,
              DATA.rows[i].G3 < 10 ? 3.3 : 2,
            ]
          : p,
      ),
    sorted(n, r) {
      const R = DATA.rows,
        at = {},
        B = [-1.25, -0.1, 0.7, 1.45],
        wide = [13, 6, 4, 4],
        o = S.students(n, r);
      R.map((s, i) => i)
        .sort((a, b) => (R[a].G3 < 10) - (R[b].G3 < 10))
        .forEach(i => {
          const f = Math.min(3, R[i].failures),
            k = (at[f] = (at[f] ?? -1) + 1),
            w = wide[f];
          o[i] = [
            B[f] + ((k % w) - (w - 1) / 2) * 0.088,
            -1.35 + Math.floor(k / w) * 0.062,
            0,
            R[i].G3 < 10 ? 2 : 0,
            2,
          ];
        });
      return o;
    },
  };
  ML.clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  return S;
})();

class Beads {
  constructor(
    canvas,
    { n = innerWidth < 700 ? 4200 : 9000, off = [0.5, 0], size = 1, spin = 0.16, zoom = 0.82 } = {},
  ) {
    Object.assign(this, {
      c: canvas,
      n,
      off,
      size,
      spin,
      zoom,
      t: 0,
      target: 0,
      yaw: -0.5,
      pitch: 0.3,
      vy: 0,
      mouse: [9, 9, 0],
      push: 0,
      pulse: 0,
      cache: {},
      bg: [1, 1, 1],
      alive: true,
      key: '',
    });
    const gl = (this.gl = canvas.getContext('webgl', {
      antialias: true,
      alpha: true,
      premultipliedAlpha: false,
    }));
    if (!gl) {
      canvas.classList.add('nogl');
      return;
    }
    const sh = (t, s) => {
        const o = gl.createShader(t);
        gl.shaderSource(o, s);
        gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o));
        return o;
      },
      P = (this.P = gl.createProgram());
    gl.attachShader(
      P,
      sh(
        gl.VERTEX_SHADER,
        `attribute vec4 a,b;attribute vec3 ca,cb,r;uniform float t,time,h,asp,size,pulse,zoom;uniform vec2 rot,off;uniform vec3 m;varying vec3 vc;varying float vw,vs;
      void main(){float k=smoothstep(r.x*.45,r.x*.45+.55,t);vec3 p=mix(a.xyz,b.xyz,k);p+=sin(3.14159*k)*(r-.5)*1.5;p+=.012*sin(time*vec3(1.1,1.3,.9)+r*40.);p*=zoom*(1.+pulse*(.4+1.6*r.y));
      float cy=cos(rot.x),sy=sin(rot.x),cx=cos(rot.y),sx=sin(rot.y);p=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy);p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx);
      vec2 d=p.xy-m.xy;float q=m.z*exp(-dot(d,d)/.1);p.xy+=normalize(d+1e-4)*q*.38;p.z+=q*.55;
      float w=4.6-p.z;gl_Position=vec4(p.x*2.3/asp+off.x*w,p.y*2.3+off.y*w,((w-1.)/9.*2.-1.)*w,w);vs=size*mix(a.w,b.w,k)*h/w;gl_PointSize=max(vs,0.);if(vs<.4)gl_Position=vec4(2.,2.,2.,1.);vc=mix(ca,cb,k);vw=w;}`,
      ),
    );
    gl.attachShader(
      P,
      sh(
        gl.FRAGMENT_SHADER,
        `precision mediump float;uniform vec3 bg;varying vec3 vc;varying float vw,vs;void main(){vec2 q=gl_PointCoord*2.-1.;q.y=-q.y;float rr=dot(q,q);if(rr>1.)discard;vec3 n=vec3(q,sqrt(1.-rr)),L=normalize(vec3(-.45,.8,.65));float d=.5+.5*dot(n,L);vec3 c=vc*(.40+.72*pow(d,1.5));c+=pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),28.)*.5;c=mix(c,bg,clamp((vw-4.4)*.26,0.,.6));gl_FragColor=vec4(c,clamp((1.-sqrt(rr))*vs*.5,0.,1.));}`,
      ),
    );
    gl.linkProgram(P);
    gl.useProgram(P);
    this.u = k => gl.getUniformLocation(P, k);
    this.U = Object.fromEntries(
      ['t', 'time', 'h', 'asp', 'size', 'pulse', 'zoom', 'rot', 'off', 'm', 'bg'].map(k => [k, this.u(k)]),
    );
    this.B = {};
    [
      ['a', 4],
      ['b', 4],
      ['ca', 3],
      ['cb', 3],
      ['r', 3],
    ].forEach(([k, s]) => {
      const b = (this.B[k] = gl.createBuffer()),
        l = gl.getAttribLocation(P, k);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0);
    });
    const r = ML.rng(11);
    this.put(
      'r',
      Float32Array.from({ length: n * 3 }, () => r()),
    );
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    this.move = e => {
      const b = canvas.getBoundingClientRect();
      if (e.clientY < b.top || e.clientY > b.bottom) {
        this.push = 0;
        return;
      }
      this.raw = [((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2];
      this.push = 1;
      if (this.down) {
        const dx = e.clientX - this.down[0];
        this.yaw += dx * 0.006;
        this.vy = dx * 0.006;
        this.pitch = clamp(this.pitch + (e.clientY - this.down[1]) * 0.004, -0.4, 1.2);
        this.down = [e.clientX, e.clientY];
      }
    };
    addEventListener('pointermove', this.move, { passive: true });
    canvas.addEventListener('pointerdown', e => {
      this.down = [e.clientX, e.clientY];
      this.at0 = [e.clientX, e.clientY];
    });
    this.up = e => {
      if (this.down && Math.hypot(e.clientX - this.at0[0], e.clientY - this.at0[1]) < 6) this.burst();
      this.down = null;
      if (e.pointerType === 'touch') this.push = 0;
    };
    addEventListener('pointerup', this.up);
    addEventListener('pointercancel', this.up);
    this.io = new IntersectionObserver(e => {
      this.seen = e[0].isIntersecting;
      if (this.seen) this.loop();
    });
    this.io.observe(canvas);
  }
  burst() {
    if (!REDUCED.matches) this.pulse = 0.55;
  }
  put(k, d) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.B[k]);
    gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
  }
  shape(name) {
    return (this.cache[name] ||= Shapes[name](this.n, ML.rng(5)));
  }
  pair(A, sa, B, sb) {
    // fly from shape A in scheme sa to shape B in scheme sb
    const key = A + sa + B + sb;
    if (!this.gl || key === this.key) return;
    this.key = key;
    const load = (n, s, p, c) => {
      const P = this.shape(n),
        pos = new Float32Array(this.n * 4),
        col = new Float32Array(this.n * 3),
        C = SCHEMES[s].c.map(rgb);
      P.forEach((q, i) => {
        pos.set([q[0], q[1], q[2], q[4] ?? 1], i * 4);
        col.set(C[(q[3] || 0) % C.length], i * 3);
      });
      this.put(p, pos);
      this.put(c, col);
    };
    load(A, sa, 'a', 'ca');
    load(B, sb, 'b', 'cb');
  }
  loop() {
    if (!this.raf && this.alive && this.gl) this.raf = requestAnimationFrame(n => this.frame(n));
  }
  frame(now) {
    this.raf = 0;
    if (!this.alive || !this.seen) return;
    if (!this.c.isConnected) return this.free();
    const gl = this.gl,
      d = Math.min(devicePixelRatio || 1, 1.75),
      b = this.c.getBoundingClientRect(),
      W = Math.round(b.width * d),
      H = Math.round(b.height * d),
      still = REDUCED.matches;
    if (this.c.width !== W || this.c.height !== H) {
      this.c.width = W;
      this.c.height = H;
    }
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    this.t += (this.target - this.t) * (still ? 1 : 1 - Math.exp(-(this.ease || 7) * dt));
    if (!this.down && !still) {
      this.yaw += this.spin * dt * (this.sway ? Math.cos(now / 2600) : 1) + this.vy;
      this.vy *= 0.94;
    }
    this.pulse *= Math.exp(-3.2 * dt);
    const asp = W / H,
      off = asp < 1 ? [0, 0.3] : this.off,
      k = 4.6 / 2.3;
    if (this.raw) {
      const tx = (this.raw[0] - off[0]) * asp * k,
        ty = (this.raw[1] - off[1]) * k;
      this.mouse[0] += (tx - this.mouse[0]) * 0.2;
      this.mouse[1] += (ty - this.mouse[1]) * 0.2;
    }
    this.mouse[2] += ((still || this.down ? 0 : this.push) - this.mouse[2]) * 0.1;
    const u = this.U;
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const fit = (asp < 1 ? clamp(asp * 1.22, 0.45, 0.8) : clamp(asp / 1.62, 0.62, 1)) * this.zoom;
    gl.uniform1f(this.U.zoom, fit);
    gl.uniform1f(u.t, this.t);
    gl.uniform1f(u.time, still ? 0 : now / 1000);
    gl.uniform1f(u.h, H * fit);
    gl.uniform1f(u.asp, asp);
    gl.uniform1f(u.size, 0.088 * this.size * Math.sqrt(9000 / this.n) * (this.n < 9000 ? 0.9 : 1));
    gl.uniform1f(u.pulse, this.pulse);
    gl.uniform2f(u.rot, this.yaw, this.pitch);
    gl.uniform2f(u.off, ...off);
    gl.uniform3f(u.m, ...this.mouse);
    gl.uniform3f(u.bg, ...this.bg);
    gl.drawArrays(gl.POINTS, 0, this.n);
    this.loop();
  }
  free() {
    this.alive = false;
    this.io?.disconnect();
    removeEventListener('pointermove', this.move);
    removeEventListener('pointerup', this.up);
    removeEventListener('pointercancel', this.up);
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

/* A headline whose letters swell near the cursor (variable width and weight). */
function kinetic(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words
    .map(w => `<span class="w" aria-hidden="true">${[...w].map(c => `<i>${esc(c)}</i>`).join('')}</span>`)
    .join(' ');
  const L = $$('i', el);
  L.forEach((l, i) => {
    l.style.animationDelay = i * 16 + 'ms';
  });
  el.classList.add('kin');
  if (REDUCED.matches || !matchMedia('(hover:hover)').matches) return;
  let raf = 0,
    m = null;
  const S = L.map(() => 0),
    tick = () => {
      raf = 0;
      if (!el.isConnected) {
        removeEventListener('pointermove', mv);
        return;
      }
      let busy = false;
      const B = L.map(l => l.getBoundingClientRect());
      L.forEach((l, i) => {
        const b = B[i],
          d = m ? Math.hypot(m[0] - b.left - b.width / 2, (m[1] - b.top - b.height / 2) * 1.2) : 999,
          k = m && d < 190 ? (1 - d / 190) ** 1.4 : 0;
        S[i] += (k - S[i]) * 0.16;
        if (Math.abs(k - S[i]) > 0.004) busy = true;
        l.style.fontVariationSettings =
          S[i] < 0.01 ? '' : `"wght" ${(640 + 250 * S[i]) | 0}, "wdth" ${100 + 25 * S[i]}`;
      });
      if (busy) raf = requestAnimationFrame(tick);
    };
  const mv = e => {
    const b = el.getBoundingClientRect();
    m = e.clientY > b.top - 190 && e.clientY < b.bottom + 190 ? [e.clientX, e.clientY] : null;
    if (!raf && (m || S.some(s => s > 0.01))) raf = requestAnimationFrame(tick);
  };
  addEventListener('pointermove', mv, { passive: true });
}
/* Ties a tall section to a bead film: each chapter is one screen of scrolling. */
function film(sec, chapters, opts = {}) {
  const stick = $('.stick', sec),
    cv = $('canvas', stick),
    B = new Beads(cv, opts),
    caps = $$('.cap', stick),
    dots = $$('.dots button', stick);
  sec.style.height = chapters.length * 120 - 20 + 'vh';
  let cur = -1;
  const on = () => {
    if (!sec.isConnected) {
      removeEventListener('scroll', on);
      B.free();
      return;
    }
    const r = sec.getBoundingClientRect(),
      span = r.height - innerHeight,
      p = clamp(-r.top / span, 0, 1) * (chapters.length - 1),
      i = Math.min(chapters.length - 2, Math.floor(p)),
      f = p - i,
      A = chapters[i],
      C = chapters[i + 1],
      m = ease((f - 0.22) / 0.56);
    if (REDUCED.matches) {
      B.pair(A.shape, A.s, C.shape, C.s);
      B.target = B.t = f > 0.5 ? 1 : 0;
    } else {
      const k = B.key;
      B.pair(A.shape, A.s, C.shape, C.s);
      B.target = m;
      if (B.key !== k && k) B.t = m > 0.5 ? 1 : 0;
    }
    const x = SCHEMES[A.s],
      y = SCHEMES[C.s],
      bg = hexmix(x.bg, y.bg, m),
      near = Math.round(p);
    B.bg = rgb(bg);
    stick.style.background = bg;
    stick.style.color = SCHEMES[chapters[near].s].ink;
    stick.style.setProperty('--ink', SCHEMES[chapters[near].s].ink);
    stick.style.setProperty('--bgc', SCHEMES[chapters[near].s].bg);
    caps.forEach((c, j) => {
      const d = p - j,
        o = clamp(1 - (Math.abs(d) - 0.16) / 0.2, 0, 1);
      c.style.opacity = o;
      c.style.transform = `translateY(${-d * 90}px)`;
      c.style.visibility = o > 0.02 ? 'visible' : 'hidden';
    });
    dots.forEach((q, j) => q.setAttribute('aria-current', j === near));
    if (near !== cur) {
      cur = near;
      B.yaw = chapters[near].yaw ?? B.yaw;
      B.pitch = chapters[near].pitch ?? B.pitch;
      B.sway = chapters[near].sway !== false;
    }
    if (r.top < 60 && r.bottom > 96) {
      document.documentElement.style.setProperty('--nav', SCHEMES[chapters[near].s].ink);
      document.documentElement.style.setProperty('--navbg', SCHEMES[chapters[near].s].bg);
      $('.bar').classList.add('over');
    } else $('.bar').classList.remove('over');
  };
  dots.forEach(
    (d, j) =>
      (d.onclick = () =>
        scrollTo({
          top: sec.offsetTop + (j * (sec.offsetHeight - innerHeight)) / (chapters.length - 1),
          behavior: REDUCED.matches ? 'auto' : 'smooth',
        })),
  );
  addEventListener('scroll', on, { passive: true });
  addEventListener('resize', on);
  on();
  return B;
}

/* A section header: the beads gather into the section's own shape, then sway. */
const FLATS = new Set([
  'question',
  'tick',
  'plot',
  'play',
  'sliders',
  'target',
  'gear',
  'initials',
  'podium',
  'barrels',
  'table',
  'stairs',
]);
let headBeads = null;
function openBand() {
  const el = $('.band'),
    { shape, s } = el.dataset,
    C = SCHEMES[s];
  kinetic($('h1', el));
  headBeads?.free();
  const B = (headBeads = new Beads($('canvas', el), { off: [0.5, -0.03], zoom: 0.8 }));
  B.bg = rgb(C.bg);
  B.yaw = FLATS.has(shape) ? -0.35 : -0.6;
  B.pitch = FLATS.has(shape) ? 0.12 : 0.32;
  B.sway = true;
  B.ease = 2.4;
  if (REDUCED.matches) B.t = 1;
  B.pair('cloud', s, shape, s);
  B.target = 1;
  const on = () => {
    if (!el.isConnected) return removeEventListener('scroll', on);
    const over = el.getBoundingClientRect().bottom > 96;
    if (over) {
      document.documentElement.style.setProperty('--nav', C.ink);
      document.documentElement.style.setProperty('--navbg', C.bg);
    }
    $('.bar').classList.toggle('over', over);
  };
  addEventListener('scroll', on, { passive: true });
  on();
}

/* caps: [tag, headline, text, [button label, link]] */
const filmHTML = (caps, hint = '', skip = '') =>
  `<section class="film"><div class="stick"><canvas aria-hidden="true"></canvas>${caps.map(([tag, h, p, b]) => `<div class="cap"><${tag}>${h}</${tag}>${p ? `<p>${p}</p>` : ''}${b ? `<a class="btn" href="${b[1]}" ${b[1].startsWith('#/') ? '' : 'data-jump'}>${b[0]}</a>` : ''}</div>`).join('')}<div class="dots" role="group" aria-label="Scenes">${caps.map((c, i) => `<button aria-label="Scene ${i + 1}: ${c[1].replace(/"/g, '')}"></button>`).join('')}</div>${hint ? `<span class="hintline">${hint}</span>` : ''}${skip}</div></section>`;
