const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const output = path.resolve(root, 'public');
if (path.dirname(output) !== root || path.basename(output) !== 'public') {
  throw new Error('Invalid output directory');
}

const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'site-config.js'), 'utf8'), context);
const config = JSON.parse(JSON.stringify(context.window.COLACTEOS_CATALOG_CONFIG));
if (!config || !Array.isArray(config.pages) || config.pages.length !== 7 || !Array.isArray(config.contacts)) {
  throw new Error('site-config.js requires seven pages and a contacts list');
}

const files = [
  'index.html', 'music-player.js',
  'musica-navidad-original.wav', 'logo-colacteos.png',
  'Graviola-Soft-Book.otf', 'Graviola-Soft-Bold.otf',
  'Graviola-Soft-Bold-Italic.otf', 'Graviola-Soft-Black.otf',
  ...config.pages.flatMap(page => [page.image, page.download]),
];
for (const file of files) {
  if (!/^[\w.-]+$/.test(file) || !fs.statSync(path.join(root, file)).isFile()) {
    throw new Error(`Invalid or missing asset: ${file}`);
  }
}
fs.mkdirSync(output, { recursive: true });
const outputFiles = new Set([...files, 'site-config.js']);
for (const existing of fs.readdirSync(output)) {
  if (!outputFiles.has(existing)) {
    const target = path.join(output, existing);
    if (!fs.statSync(target).isFile()) throw new Error(`Unexpected directory in public: ${existing}`);
    fs.unlinkSync(target);
  }
}
for (const file of files) fs.copyFileSync(path.join(root, file), path.join(output, file));
fs.writeFileSync(path.join(output, 'site-config.js'), `window.COLACTEOS_CATALOG_CONFIG = ${JSON.stringify(config)};\n`);
console.log(`Compilación lista para Vercel (${outputFiles.size} archivos públicos).`);
