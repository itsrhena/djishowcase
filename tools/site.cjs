const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const at = (...parts) => path.join(root, ...parts);
const assets = [
  'styles/showcase.css', 'styles/product-viewer.css', 'styles/lightcut.css',
  'scripts/showcase.js', 'scripts/lightcut.js', 'scripts/scroll-entrance.js',
  'scripts/product-viewer.bundle.js'
];
const version = file => crypto.createHash('sha256').update(fs.readFileSync(at(file))).digest('hex').slice(0, 12);
const htmlPath = at('index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

if (process.argv.includes('--viewer')) {
  const result = spawnSync(process.execPath, [at('tools/visualization/build.cjs')], { cwd: root, stdio: 'inherit' });
  if (result.error || result.status !== 0) throw new Error('Install Three.js and esbuild as described in README.md.');
}

for (const file of assets) {
  const escaped = file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const reference = new RegExp(`(["'])${escaped}(?:\\?v=[a-f0-9]+)?\\1`, 'g');
  const expected = `"${file}?v=${version(file)}"`;
  if (process.argv.includes('--check')) {
    assert.ok(html.includes(expected), `Rebuild the version for ${file}`);
  } else {
    let count = 0;
    html = html.replace(reference, () => { count++; return expected; });
    assert.equal(count, 1, `Expected one reference to ${file}`);
  }
}

if (process.argv.includes('--check')) {
  assert.equal(fs.readFileSync(at('dist/index.html'), 'utf8'), html, 'Rebuild dist first.');
  for (const file of assets) assert.deepEqual(fs.readFileSync(at('dist', file)), fs.readFileSync(at(file)));
  console.log('Site versions and deployment files are current.');
} else {
  fs.writeFileSync(htmlPath, html);
  const dist = at('dist');
  fs.rmSync(dist, { recursive: true, force: true });
  fs.mkdirSync(dist, { recursive: true });
  const inputs = [html, ...assets.filter(file => file.endsWith('.css')).map(file => fs.readFileSync(at(file), 'utf8')),
    fs.readFileSync(at('tools/visualization/viewer.js'), 'utf8')];
  const media = new Set(inputs.join('\n').match(/assets\/[\w./-]+\.(?:png|jpe?g|webp|webm|mp4)/g) || []);
  for (const file of ['index.html', '_headers', ...assets, ...media]) {
    const destination = at('dist', file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(at(file), destination);
  }
  console.log('Updated asset versions and built dist/.');
}
