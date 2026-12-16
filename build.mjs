// Joins the source files, fonts, data and the two small libraries into one index.html that works offline.
import fs from 'fs';
import { createRequire } from 'module';
const r = f => fs.readFileSync(f, 'utf8'),
  safe = s => s.replace(/<\/script/gi, '<\\/script'),
  b64 = f => fs.readFileSync(f).toString('base64');
const faces = (pkg, dir, list) =>
  list
    .map(([file, w, st]) => {
      const css = r(`node_modules/@fontsource/${pkg}/${w}${st === 'italic' ? '-italic' : ''}.css`),
        m = css.split('@font-face').find(x => x.includes(file + '.woff2')),
        range = /unicode-range:\s*([^;]+);/.exec(m)?.[1];
      return `@font-face{font-family:"${dir}";font-weight:${w};font-style:${st};font-display:swap;src:url(data:font/woff2;base64,${b64(`node_modules/@fontsource/${pkg}/files/${file}.woff2`)}) format("woff2");unicode-range:${range}}`;
    })
    .join('');
const S = (sub, w, st = 'normal') => [`stix-two-text-${sub}-${w}-${st}`, w, st];
const mona = r('node_modules/@fontsource-variable/mona-sans/wdth.css')
  .split('@font-face')
  .filter(x => /latin(-ext)?-wdth-normal\.woff2/.test(x) && !/vietnamese-wdth-normal\.woff2/.test(x))
  .map(
    x =>
      '@font-face' +
      x
        .slice(0, x.indexOf('}') + 1)
        .replace(
          /url\(\.\/files\/([^)]+)\)/,
          (_, f) =>
            `url(data:font/woff2;base64,${b64('node_modules/@fontsource-variable/mona-sans/files/' + f)})`,
        ),
  )
  .join('');
const fonts = mona + faces('stix-two-text', 'STIX Two Text', [S('greek', 400), S('greek', 600)]);
const katexCss = r('node_modules/katex/dist/katex.min.css').replace(
  /src:url\(fonts\/([\w-]+)\.woff2\)[^;}]*/g,
  (_, f) =>
    `src:url(data:font/woff2;base64,${b64(`node_modules/katex/dist/fonts/${f}.woff2`)}) format("woff2")`,
);
const libs = safe(
    r('node_modules/katex/dist/katex.min.js') + '\n;' + r('node_modules/papaparse/papaparse.min.js'),
  ),
  src = f => safe(r('src/' + f));
const req = createRequire(import.meta.url),
  T = req('./src/tests.js')(req('./src/ml.js'));
if (T.some(t => !t.ok)) {
  console.log(
    'A test fails:',
    T.filter(t => !t.ok),
  );
  process.exit(1);
}
const html = `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MATH 461</title><meta name="description" content="Nineteen interactive machine learning experiments and six working tools for MATH 461, by Zikra Haroon."><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='9' fill='%232433E0'/%3E%3Ccircle cx='11' cy='20' r='6' fill='%23FFB21A'/%3E%3Ccircle cx='21' cy='12' r='5' fill='%23fff'/%3E%3C/svg%3E"><style>${fonts}${katexCss}${r('src/styles.css')}</style></head><body>
<a class="skip" href="#page">Skip to the content</a><header class="bar"><a class="name" href="#/">MATH 461</a><nav aria-label="Main"><a href="#/experiments" data-p="home">Experiments</a><a href="#/tools" data-p="tools">Tools</a><a href="#/compare" data-p="compare">Compare</a><a href="#/project" data-p="project">Project</a></nav><button id="theme"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 2a8 8 0 0 1 0 16z" fill="currentColor"/></svg></button><button class="btn main" id="mb" aria-haspopup="dialog">Menu</button></header><dialog id="menu" aria-label="All sections"></dialog><svg id="leader" aria-hidden="true"></svg><main id="page" tabindex="-1" style="outline:none"></main><footer id="foot" hidden><div><b>MATH 461</b><p>Fundamentals of Machine Learning. Made by Zikra Haroon, CASPAM, Bahauddin Zakariya University, with AI assistance.</p></div><nav aria-label="Footer"><a href="#/experiments">All 19 experiments</a><a href="#/tools">Digital tools</a><a href="#/compare">Comparison workbench</a><a href="#/project">Semester project</a><a href="#/practice">Assessment centre</a><a href="#/python">Python</a><a href="#/data">Datasets</a><a href="#/about">About</a><a href="https://github.com/Zikra48/Machine-Learning" target="_blank" rel="noopener">Code on GitHub</a></nav></footer><noscript>This site is interactive and needs JavaScript.</noscript>
${[
  ['student-csv', 'student-por.csv'],
  ['houses-csv', 'houses.csv'],
  ['customers-csv', 'customers.csv'],
  ['digits-txt', 'digits.txt'],
  ['spam-txt', 'spam.txt'],
  ['py-out', 'python-output.json'],
]
  .map(([id, f]) => `<script type="text/plain" id="${id}">${safe(r('data/' + f)).trim()}</script>`)
  .join(
    '',
  )}<script>${libs}</script><script id="src-ml">${src('ml.js')}</script><script id="src-bench">${src('bench.js')}</script><script id="src-study">${src('study.js')}</script><script>${['plot.js', 'beads.js', 'figure.js', 'data.js', 'labs1.js'].map(src).join('\n')}</script><script>${['labs2.js', 'content.js', 'python.js', 'project.js', 'tools.js', 'me.js'].map(src).join('\n')}
${['app.js', 'pages.js'].map(src).join('\n')}
boot();</script></body></html>`;
fs.writeFileSync('index.html', html);
fs.writeFileSync(
  'tests.html',
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>MATH 461 tests</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:66em;margin:3em auto;padding:0 1em}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:6px 14px 6px 0;border-bottom:1px solid #ddd;vertical-align:top}.f{color:#C4125A;font-weight:bold}h1{font-size:44px;letter-spacing:-.04em}</style><h1 id="h"></h1><table id="t"></table><h2>The same rows, our code and scikit-learn</h2><table id="c"><tr><th>Quantity<th>Ours<th>scikit-learn<th>Why they may differ</table>${[
    ['houses', 'houses.csv'],
    ['digits', 'digits.txt'],
    ['spam', 'spam.txt'],
  ]
    .map(([id, f]) => `<script type="text/plain" id="d-${id}">${safe(r('data/' + f)).trim()}</script>`)
    .join(
      '',
    )}<script type="text/plain" id="csv">${r('data/student-por.csv').trim()}</script><script>${safe(r('node_modules/papaparse/papaparse.min.js'))}</script><script>${src('ml.js')}</script><script>${src('bench.js')}</script><script>const txt=id=>document.getElementById('d-'+id).textContent.trim(),DL=txt('digits').split('\\n'),[SV,...SL]=txt('spam').split('\\n'),MORE={houses:Papa.parse(txt('houses'),{header:true,dynamicTyping:true}).data,px:DL.map(l=>[...l.slice(1)].map(c=>parseInt(c,17))),digit:DL.map(l=>+l[0]),V:SV.split(' ').length,docs:SL.map(l=>l.slice(2).split(' ').filter(Boolean).map(s=>parseInt(s,36))),spam:SL.map(l=>+l[0])};const REFERENCE=${r('data/reference.json')};${src('tests.js')}
${src('compare.js')}
const ROWS=Papa.parse(csv.textContent,{header:true,dynamicTyping:true}).data,COLS=Object.keys(ROWS[0]).filter(k=>!/^G[123]$/.test(k)).map(k=>({name:k,type:typeof ROWS[0][k]==='number'?'number':'category'})),T=runTests(ML),bad=T.filter(x=>!x.ok).length;h.textContent=bad?bad+' of '+T.length+' tests fail':'All '+T.length+' tests pass';const put=(b,a,f)=>{const r=b.insertRow();r.className=f?'f':'';a.forEach(v=>r.insertCell().textContent=v)};T.forEach(x=>put(t,[x.ok?'pass':'FAIL',x.group,x.name,x.got,x.want],!x.ok));compareReference().forEach(q=>put(c,[q[0],q[1].toFixed(4),q[2].toFixed(4),q[3]]))</script>`,
);
console.log('index.html', (html.length / 1024).toFixed(0), 'KB');
