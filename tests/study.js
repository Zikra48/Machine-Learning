const fs = require('fs'),
  vm = require('vm'),
  Papa = require('papaparse');
const ctx = { performance, console, module: undefined };
vm.createContext(ctx);
vm.runInContext(
  fs.readFileSync('src/ml.js', 'utf8') +
    '\n' +
    fs.readFileSync('src/study.js', 'utf8') +
    '\nthis.ML=ML;this.Study=Study;',
  ctx,
);
const rows = Papa.parse(fs.readFileSync('data/student-por.csv', 'utf8').trim(), {
  header: true,
  dynamicTyping: true,
}).data;
const num = k => typeof rows[0][k] === 'number';
const mk = ks => ks.map(k => ({ name: k, type: num(k) ? 'number' : 'category' }));
const ks = Object.keys(rows[0]).filter(k => !/^G\d/.test(k));
const y = rows.map(r => +(r.G3 < 10));
console.log(rows.length, rows[0].G1, typeof rows[0].G1);
let t = Date.now();
const R = ctx.Study.fit({
  rows,
  y,
  cols: mk(ks),
  stages: [
    { name: '0', cols: mk(ks) },
    { name: '1', cols: mk([...ks, 'G1']) },
    { name: '2', cols: mk([...ks, 'G1', 'G2']) },
  ],
});
console.log(Date.now() - t, 'ms', R.names.length);
for (const m of R.models)
  console.log(
    m.name,
    JSON.stringify(m.h),
    'val auc',
    m.auc.toFixed(3),
    'ap',
    m.ap.toFixed(3),
    'train ap',
    m.train.toFixed(3),
    m.cv && m.cv.ap.mean.toFixed(3) + '±' + m.cv.ap.sd.toFixed(3),
    m.ms.toFixed(0) + 'ms',
  );
console.log(R.waiting.map(w => [w.name, w.auc.mean, w.ap.mean]));
const T = ctx.Study.test();
for (const k in T.scores)
  console.log(
    'test',
    k,
    ctx.ML.rocAuc(T.yt, T.scores[k]).toFixed(3),
    ctx.ML.averagePrecision(T.yt, T.scores[k]).toFixed(3),
  );
fs.writeFileSync(
  'tests/split.json',
  JSON.stringify({ split: R.split, h: Object.fromEntries(R.models.map(m => [m.id, m.h])) }),
);
