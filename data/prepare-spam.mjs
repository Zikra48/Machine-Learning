// Turns the raw SMS Spam Collection into data/spam.txt. Usage: node data/prepare-spam.mjs SMSSpamCollection
// Repeated messages are removed, and only word lists are kept: no sender, no readable message, no phone number.
import fs from 'fs';
import { createRequire } from 'module';
const ML = createRequire(import.meta.url)('../src/ml.js'),
  seen = new Set(),
  M = [];
for (const l of fs.readFileSync(process.argv[2], 'utf8').split('\n')) {
  const i = l.indexOf('\t');
  if (i < 0) continue;
  const t = l.slice(i + 1).trim();
  if (seen.has(t)) continue;
  seen.add(t);
  M.push([+(l.slice(0, i) === 'spam'), ML.tokenise(t).map(q => q.word)]);
}
const df = new Map();
M.forEach(([, d]) => new Set(d).forEach(w => df.set(w, (df.get(w) || 0) + 1)));
const V = [...df]
    .filter(([, n]) => n > 1)
    .map(q => q[0])
    .sort(),
  id = new Map(V.map((w, i) => [w, i])); // a word used in one message only is dropped
fs.writeFileSync(
  new URL('spam.txt', import.meta.url),
  V.join(' ') +
    '\n' +
    M.map(
      ([y, d]) =>
        y +
        ' ' +
        d
          .filter(w => id.has(w))
          .sort()
          .map(w => id.get(w).toString(36))
          .join(' '),
    ).join('\n'),
);
console.log(M.length, 'messages,', M.filter(m => m[0]).length, 'spam,', V.length, 'words');
