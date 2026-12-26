const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

const root = path.resolve(__dirname, '../..');
const model = fs.readFileSync(path.join(root, 'assets/models/dji-mini-4-pro.glb'));
const decoder = fs.readFileSync(
  require.resolve('three/examples/jsm/libs/draco/gltf/draco_decoder.js'),
  'utf8'
);

esbuild.build({
  entryPoints: [path.join(__dirname, 'viewer.js')],
  outfile: path.join(root, 'scripts/product-viewer.bundle.js'),
  bundle: true,
  format: 'iife',
  minify: true,
  legalComments: 'eof',
  define: {
    __MODEL_BASE64__: JSON.stringify(model.toString('base64')),
    __DRACO_SOURCE__: JSON.stringify(decoder)
  }
}).catch(() => { process.exitCode = 1; });
