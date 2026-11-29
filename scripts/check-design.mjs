import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import postcss from 'postcss';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const canonical = postcss.parse(read('src/styles/design-tokens.css'), { from: 'src/styles/design-tokens.css' });
const specification = read('docs/design/DESIGN.md');
const root = canonical.nodes.find(node => node.type === 'rule' && node.selector === ':root');
assert.ok(root, 'The canonical token file must define :root.');
const tokens = new Map();
for (const token of root.nodes.filter(node => node.type === 'decl')) {
  assert.match(token.prop, /^--ds-[psc]-[a-z0-9-]+$/);
  assert.ok(!tokens.has(token.prop), 'Duplicate token ' + token.prop);
  tokens.set(token.prop, token.value);
}

function references(value) {
  return Array.from(value.matchAll(/var\(\s*(--[\w-]+)/g), match => match[1]);
}
function verifyToken(name, ancestors = []) {
  assert.ok(tokens.has(name), 'Undefined token ' + name);
  assert.ok(!ancestors.includes(name), 'Circular alias: ' + [...ancestors, name].join(' → '));
  for (const alias of references(tokens.get(name))) verifyToken(alias, [...ancestors, name]);
}
canonical.walkDecls(declaration => {
  assert.ok(tokens.has(declaration.prop), 'Unknown override ' + declaration.prop);
  verifyToken(declaration.prop);
  for (const reference of references(declaration.value)) verifyToken(reference, [declaration.prop]);
});

const breakpoints = ['tablet', 'two-columns', 'desktop'].map(name => parseInt(tokens.get('--ds-p-break-' + name), 10));
const queries = canonical.nodes.filter(node => node.type === 'atrule' && node.name === 'media')
  .map(node => node.params.match(/^\(min-width: (\d+)px\)$/)?.[1]).filter(Boolean).map(Number);
assert.deepEqual(queries, breakpoints, 'Canonical queries differ from breakpoint tokens.');

const seen = new Set();
const sheets = ['src/styles/site.css', 'src/styles/course.css'].map(file => postcss.parse(read(file), { from: file }));
const local = new Set();
for (const sheet of sheets) sheet.walkDecls(/^--/, declaration => local.add(declaration.prop));
for (const sheet of sheets) {
  sheet.walkAtRules('media', rule => {
    for (const [, bound, value] of rule.params.matchAll(/\b(min|max)-width:\s*(\d+)px/g)) {
      assert.ok(breakpoints.includes(Number(value) + (bound === 'max' ? 1 : 0)), 'Undefined responsive boundary ' + rule.params);
    }
  });
  sheet.walkDecls(declaration => {
    const { prop, value, parent } = declaration;
    const at = declaration.source?.input.file + ':' + declaration.source?.start?.line;
    for (const name of references(value)) assert.ok(tokens.has(name) || local.has(name), `${at} undefined ${name}`);
    const literal = value.replace(/url\([^)]*\)|['"][^'"]*['"]/g, '');
    assert.doesNotMatch(literal, /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch)\(|(?:^|[^\w-])(?:\d+\.?\d*|\.\d+)(?:px|rem|em|ms)\b/i, `${at} use a token for ${prop}`);
    if (/^(?:font-size|font-weight|line-height|letter-spacing|opacity|z-index)$/.test(prop)) {
      assert.match(value, /^(?:var\(|inherit$|normal$)/, `${at} use a token for ${prop}`);
    }
    const conditions = [];
    for (let ancestor = parent?.parent; ancestor; ancestor = ancestor.parent) {
      if (ancestor.type === 'atrule') conditions.push(ancestor.name + ' ' + ancestor.params);
    }
    const key = JSON.stringify([conditions, parent?.selector, prop]);
    assert.ok(!seen.has(key), `${at} duplicate declaration ${parent?.selector} / ${prop}`);
    seen.add(key);
  });
}

const rgb = value => value.slice(1).match(/../g).map(pair => parseInt(pair, 16));
const linear = value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const luminance = hex => rgb(hex).map(channel => linear(channel / 255))
  .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = (a, b) => {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
};
const colors = new Set();
for (const [, name, hex, channels] of specification.matchAll(/^\| [^|]+ \| `(p-color-[\w-]+)` \| `(#[0-9A-F]{6})` \| (\d+, \d+, \d+) \|/gm)) {
  assert.equal(tokens.get('--ds-' + name), hex, name);
  assert.equal(rgb(hex).join(', '), channels, name);
  colors.add(hex);
}
assert.equal(colors.size, [...tokens.keys()].filter(name => name.startsWith('--ds-p-color-')).length);
let pairs = 0;
for (const [, label, foreground, backgrounds, display, threshold] of specification.matchAll(
  /^\| ([^|]+) \| `(#[0-9A-F]{6})` \| ((?:`#[0-9A-F]{6}`(?: \/ )?)+) \| (\d+,\d+):1 \| (\d+,\d+:1|Декоративный) \|/gm,
)) {
  assert.ok(colors.has(foreground), label);
  const backs = backgrounds.match(/#[0-9A-F]{6}/g);
  assert.ok(backs.every(background => colors.has(background)), label);
  const ratio = Math.min(...backs.map(background => contrast(foreground, background)));
  assert.equal(ratio.toFixed(2).replace('.', ','), display, label);
  if (threshold === 'Декоративный') continue;
  assert.ok(ratio >= parseFloat(threshold.replace(',', '.')), 'Contrast below threshold: ' + label);
  pairs += backs.length;
}
assert.ok(pairs >= 22, 'Expected the specified functional contrast pairs.');
console.log(`Design system: ${tokens.size} tokens, ${pairs} contrast pairs, responsive bounds and shared CSS checks passed.`);
