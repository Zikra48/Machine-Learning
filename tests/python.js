// Runs every Python example on the site and stores what it prints in data/python-output.json. Needs scikit-learn, pandas, lxml and scikit-image.
const fs = require('fs'),
  vm = require('vm'),
  { execFileSync } = require('child_process'),
  { pyFull } = require('../src/python.js'),
  c = {},
  out = {};
vm.createContext(c);
vm.runInContext(fs.readFileSync('src/content.js', 'utf8') + ';this.M=MODULES', c);
for (const m of c.M) {
  try {
    out[m.id] = execFileSync('python3', ['-W', 'ignore', '-c', pyFull(m)], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trimEnd();
  } catch (e) {
    console.log('FAILED', m.id, (e.stderr || '').split('\n').slice(-3).join(' '));
  }
}
fs.writeFileSync('data/python-output.json', JSON.stringify(out, null, 1));
console.log(Object.keys(out).length, 'of', c.M.length, 'examples ran');
