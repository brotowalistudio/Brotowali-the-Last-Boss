const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const fragments = [
  'js/konfig.js',
  'js/lang.js',
  'js/ikon.js',
  'js/skema.js',
  'js/migrasi.js',
  'js/penyimpanan.js',
  'js/mesin.js',
  'js/tampil-inti.js',
  'js/tampil-quest.js',
  'js/tampil-shop.js',
  'js/tampil-profil.js',
  'js/tampil-setelan.js',
  'js/dialog.js',
  'js/cadangan.js',
  'js/aksi.js',
  'js/boot.js'
];
const files = fragments.filter(file => fs.existsSync(path.join(root, file)));
if (fs.existsSync(path.join(root, 'app.js'))) files.push('app.js');

const normalize = text => text.replace(/\r\n/g, '\n').replace(/\n+$/, '');
const original = normalize(fs.readFileSync(path.join(root, 'backup/app.monolit.js'), 'utf8'));
const combined = normalize(files.map(file => fs.readFileSync(path.join(root, file), 'utf8')).join(''));

if (combined === original) {
  console.log('SAMA');
} else {
  const expectedLines = original.split('\n');
  const actualLines = combined.split('\n');
  let line = 0;
  while (line < expectedLines.length && expectedLines[line] === actualLines[line]) line++;
  console.error(`BERBEDA baris ${line + 1}`);
  process.exitCode = 1;
}

for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', path.join(root, file)], { encoding: 'utf8' });
  if (result.status !== 0) {
    if (result.stdout) process.stderr.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    process.exitCode = 1;
  }
}
