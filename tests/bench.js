// Runs the three comparisons in Node and prints the averages. Usage: node tests/bench.js
const fs = require('fs'),
  ML = (global.ML = require('../src/ml.js')),
  B = require('../src/bench.js'),
  csv = f => {
    const [h, ...L] = fs
      .readFileSync(f, 'utf8')
      .trim()
      .split(/\r?\n/)
      .map(l => l.split(','));
    return L.map(r => Object.fromEntries(h.map((k, i) => [k, isNaN(r[i]) ? r[i] : +r[i]])));
  };
const H = csv('data/houses.csv'),
  D = fs.readFileSync('data/digits.txt', 'utf8').trim().split('\n'),
  [v, ...S] = fs.readFileSync('data/spam.txt', 'utf8').trim().split('\n'),
  V = v.split(' ');
const sets = {
  houses: { X: H.map(r => [r.age, Math.log(r.mrt), r.stores, r.lat, r.lon]), y: H.map(r => r.price) },
  spam: {
    X: S.map(l =>
      l
        .slice(2)
        .split(' ')
        .filter(Boolean)
        .map(s => parseInt(s, 36)),
    ),
    y: S.map(l => +l[0]),
    extra: { V: V.length, rule: ['<link>', '<money>', '<long-number>'].map(w => V.indexOf(w)) },
  },
  digits: { X: D.map(l => [...l.slice(1)].map(c => parseInt(c, 17))), y: D.map(l => +l[0]) },
};
for (const task in sets) {
  const t = Date.now(),
    r = B.run({ task, ...sets[task] });
  console.log(task, r.n, 'rows', Date.now() - t, 'ms');
  r.models.forEach(m =>
    console.log(
      '  ',
      m.name.padEnd(48),
      Object.keys(m.per[0])
        .map(k => k + ' ' + ML.mean(m.per.map(p => p[k])).toFixed(3))
        .join('  '),
      ' fit',
      m.fit.toFixed(0),
      'ms',
    ),
  );
}
module.exports = sets;
