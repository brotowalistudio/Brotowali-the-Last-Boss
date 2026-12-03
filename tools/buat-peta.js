#!/usr/bin/env node
/*
  buat-peta.js: membuat INDEX.md otomatis dari folder js/ dan memeriksa bug sebelum buka browser.
  Tanpa dependensi. Jalankan dari folder proyek:
    node tools/buat-peta.js            -> periksa proyek & perbarui INDEX.md
    node tools/buat-peta.js --cek      -> hanya periksa bug tanpa menulis file
    node tools/buat-peta.js --detail   -> buat juga INDEX.md rinci per sub-folder
*/
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const JS_DIR = 'js', HTML = 'index.html', SW = 'sw.js', OUT = 'docs/INDEX.md', BIG_LINES = 500;
const ARGS = process.argv.slice(2), DETAIL = ARGS.includes('--detail'), CHECK_ONLY = ARGS.includes('--cek');

const KW = new Set(('break case catch class const continue debugger default delete do else export extends finally for function ' +
  'if import in instanceof let new return super switch this throw try typeof var void while with yield await async of static ' +
  'get set true false null undefined NaN Infinity').split(' '));
const REGEX_AFTER = new Set(['', '(', ',', '=', ':', '[', '!', '&', '|', '?', '{', '}', ';', '=>', '+', '-', '*', '%', '<', '>', '~', '^',
  'return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'void', 'delete', 'throw', 'new', 'instanceof']);
const NOT_FN_PAREN = new Set(['if', 'for', 'while', 'switch', 'catch', 'with']);

/* ---------- bantu baca blok kurung kurawal & kunci objek secara aman ---------- */
function readBalancedBlock(text, openIdx, openCh = '{', closeCh = '}') {
  let d = 0, j = openIdx;
  while (j < text.length) {
    const ch = text[j], nx = text[j + 1];
    if (ch === '/' && nx === '/') { while (j < text.length && text[j] !== '\n') j++; continue; }
    if (ch === '/' && nx === '*') { j += 2; while (j < text.length && !(text[j] === '*' && text[j + 1] === '/')) j++; j += 2; continue; }
    if (ch === '"' || ch === "'" || ch === '`') {
      j++;
      while (j < text.length && text[j] !== ch) { if (text[j] === '\\') j++; j++; }
      j++; continue;
    }
    if (ch === openCh) d++;
    else if (ch === closeCh && --d === 0) return text.slice(openIdx + 1, j);
    j++;
  }
  return '';
}

function parseTopKeys(body) {
  const keys = [];
  let d = 0, j = 0, start = 0;
  const pushPart = (part) => {
    const clean = part.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '').trim();
    const m = /^(?:get\s+|set\s+|async\s+|\*\s*)?([A-Za-z_$][\w$]*)\s*(?::|\(|,|$)/.exec(clean);
    if (m && !KW.has(m[1])) keys.push(m[1]);
  };
  while (j < body.length) {
    const ch = body[j], nx = body[j + 1];
    if (ch === '/' && nx === '/') { while (j < body.length && body[j] !== '\n') j++; continue; }
    if (ch === '/' && nx === '*') { j += 2; while (j < body.length && !(body[j] === '*' && body[j + 1] === '/')) j++; j += 2; continue; }
    if (ch === '"' || ch === "'" || ch === '`') {
      j++;
      while (j < body.length && body[j] !== ch) { if (body[j] === '\\') j++; j++; }
      j++; continue;
    }
    if ('{(['.includes(ch)) d++;
    else if ('})]'.includes(ch)) d--;
    else if (d === 0 && ch === ',') { pushPart(body.slice(start, j)); start = j + 1; }
    j++;
  }
  pushPart(body.slice(start));
  return keys;
}

function extractApi(src, from) {
  const text = src.slice(from);
  // 1. Pola objek langsung: const Nama = { ... }
  const objMatch = /^\s*=\s*(?:Object\.freeze\(\s*)?\{/.exec(text);
  if (objMatch) {
    const braceIdx = objMatch[0].lastIndexOf('{');
    const body = readBalancedBlock(text, braceIdx);
    return parseTopKeys(body);
  }
  // 2. Pola modul IIFE: const Nama = (() => { ... return { ... }; })()
  const re = /return\s+(?:Object\.freeze\(\s*)?\{/g;
  let m, last = null;
  while ((m = re.exec(text))) last = m;
  if (!last) return [];
  const braceIdx = last.index + last[0].lastIndexOf('{');
  const body = readBalancedBlock(text, braceIdx);
  return parseTopKeys(body);
}

/* ---------- pemindai: deklarasi tingkat atas, pemakaian saat dimuat, dan teks bersih ---------- */
function scan(src) {
  const n = src.length, clean = [], decls = [], loadUses = new Set();
  let i = 0, line = 1, depth = 0, prev = '', lastParenPrev = '', fnDepth = 0;
  let declMode = false, expectName = false, skipName = null;
  const braces = [], parens = [], tpl = [], arrow = [];
  const rest = () => src.slice(i);

  const readParens = start => {
    let d = 0, j = start;
    for (; j < n; j++) { if (src[j] === '(') d++; else if (src[j] === ')' && --d === 0) break; }
    return src.slice(start + 1, j).replace(/\s+/g, ' ').trim();
  };
  const cut = (s, m) => (s.length > m ? s.slice(0, m - 1) + '…' : s);
  const tplText = () => {
    while (i < n) {
      const c = src[i];
      if (c === '`') { i++; clean.push('""'); prev = 'str'; return; }
      if (c === '\\') { i += 2; continue; }
      if (c === '$' && src[i + 1] === '{') { i += 2; depth++; tpl.push(depth - 1); clean.push(' '); prev = '{'; return; }
      if (c === '\n') { line++; clean.push('\n'); }
      i++;
    }
  };
  const popArrow = (atClose) => { while (arrow.length && (atClose ? arrow[arrow.length - 1] >= depth : arrow[arrow.length - 1] === depth)) arrow.pop(); };

  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '\n') { line++; clean.push('\n'); i++; continue; }
    if (/\s/.test(c)) { clean.push(' '); i++; continue; }
    if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') { line++; clean.push('\n'); } i++; }
      i += 2; continue;
    }
    if (c === '"' || c === "'") {
      i++;
      while (i < n && src[i] !== c) { if (src[i] === '\\') i++; if (src[i] === '\n') line++; i++; }
      i++; clean.push('""'); prev = 'str'; continue;
    }
    if (c === '`') { i++; tplText(); continue; }
    if (c === '/') {
      if (REGEX_AFTER.has(prev)) {
        i++; let inClass = false;
        while (i < n && src[i] !== '\n') {
          if (src[i] === '\\') { i += 2; continue; }
          if (src[i] === '[') inClass = true; else if (src[i] === ']') inClass = false;
          else if (src[i] === '/' && !inClass) break;
          i++;
        }
        i++; while (/[a-z]/i.test(src[i] || '')) i++;
        clean.push('0'); prev = 'num'; continue;
      }
      clean.push('/'); prev = '/'; i++; continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(d || ''))) {
      while (i < n && /[\w.]/.test(src[i])) i++;
      clean.push('0'); prev = 'num'; continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i; while (j < n && /[\w$]/.test(src[j])) j++;
      const word = src.slice(i, j), isProp = prev === '.';
      clean.push(word);
      i = j;
      const atTop = depth === 0 && tpl.length === 0;
      if (skipName === word) { skipName = null; prev = word; continue; }
      if (!isProp && atTop) {
        if (word === 'function') {
          const m = /^\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/.exec(rest());
          if (m) {
            const open = i + m[0].length - 1;
            decls.push({ name: m[1], kind: 'fn', sig: cut(readParens(open), 60), line });
            skipName = m[1];
          }
        } else if (word === 'const' || word === 'let' || word === 'var') { declMode = true; expectName = true; }
        else if (word === 'class') {
          const m = /^\s*([A-Za-z_$][\w$]*)/.exec(rest());
          if (m) { decls.push({ name: m[1], kind: 'class', sig: '', line }); skipName = m[1]; }
        } else if (expectName && !KW.has(word)) {
          expectName = false; skipName = null;
          const r = rest(); let kind = 'val', sig = '', mm;
          if ((mm = /^\s*=\s*(?:async\s+)?function\b[^(]*\(/.exec(r))) { kind = 'fn'; sig = cut(readParens(i + mm[0].length - 1), 60); }
          else if ((mm = /^\s*=\s*(?:async\s*)?\(/.exec(r))) {
            const open = i + mm[0].length - 1, inner = readParens(open);
            let k = open, dd = 0; for (; k < n; k++) { if (src[k] === '(') dd++; else if (src[k] === ')' && --dd === 0) break; }
            if (/^\s*=>/.test(src.slice(k + 1))) { kind = 'fn'; sig = cut(inner, 60); }
          } else if ((mm = /^\s*=\s*(?:async\s*)?([A-Za-z_$][\w$]*)\s*=>/.exec(r))) { kind = 'fn'; sig = mm[1]; }
          const decl = { name: word, kind, sig, line, start: i };
          if (kind === 'val' && /^\s*=\s*(?:\(\s*(?:\(|function|async)|(?:Object\.freeze\(\s*)?\{)/.test(r)) {
            decl.api = extractApi(src, i);
          }
          decls.push(decl);
          prev = word; continue;
        }
      }
      if (!isProp && !KW.has(word) && fnDepth === 0 && arrow.length === 0 && !/^\s*:(?!:)/.test(rest())) loadUses.add(word);
      prev = word; continue;
    }
    i++;
    switch (c) {
      case '(': parens.push(prev); depth++; clean.push('('); prev = '('; break;
      case ')': popArrow(true); depth = Math.max(0, depth - 1); lastParenPrev = parens.pop() || ''; clean.push(')'); prev = ')'; break;
      case '[': depth++; expectName = false; clean.push('['); prev = '['; break;
      case ']': popArrow(true); depth = Math.max(0, depth - 1); clean.push(']'); prev = ']'; break;
      case '{': {
        expectName = false;
        const isFn = prev === '=>' || (prev === ')' && !NOT_FN_PAREN.has(lastParenPrev));
        braces.push(isFn); if (isFn) fnDepth++;
        depth++; clean.push('{'); prev = '{'; break;
      }
      case '}':
        if (tpl.length && depth - 1 === tpl[tpl.length - 1]) { depth--; tpl.pop(); clean.push(' '); tplText(); break; }
        popArrow(true);
        if (braces.pop()) fnDepth--;
        depth = Math.max(0, depth - 1); clean.push('}'); prev = '}'; break;
      case ',': if (depth === 0 && declMode) expectName = true; popArrow(false); clean.push(','); prev = ','; break;
      case ';': popArrow(false); if (depth === 0) { declMode = false; expectName = false; } clean.push(';'); prev = ';'; break;
      case '=':
        if (src[i] === '>') {
          i++; clean.push('=>'); prev = '=>';
          if (!/^\s*\{/.test(rest())) arrow.push(depth);
        } else { clean.push('='); prev = '='; }
        break;
      case '.':
        if (src[i] === '.' && src[i + 1] === '.') { i += 2; clean.push('...'); prev = '...'; }
        else { clean.push('.'); prev = '.'; }
        break;
      case '?':
        if (src[i] === '.' && !/[0-9]/.test(src[i + 1] || '')) { i++; clean.push('.'); prev = '.'; }
        else { clean.push('?'); prev = '?'; }
        break;
      default: clean.push(c); prev = c;
    }
  }
  return { decls, loadUses, clean: clean.join(''), lines: line };
}

function localNames(clean) {
  const set = new Set(); let m;
  const add = txt => txt.split(',').forEach(p => { const x = /^\s*(?:\.\.\.)?([A-Za-z_$][\w$]*)/.exec(p); if (x) set.add(x[1]); });
  const r = [[/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)/g, 1, 0], [/\bfunction\b\s*[\w$]*\s*\(([^()]*)\)/g, 1, 1],
    [/\(([^()]*)\)\s*=>/g, 1, 1], [/([A-Za-z_$][\w$]*)\s*=>/g, 1, 0], [/\bcatch\s*\(\s*([A-Za-z_$][\w$]*)/g, 1, 0]];
  for (const [re, g, list] of r) while ((m = re.exec(clean))) { if (list) add(m[g]); else set.add(m[g]); }
  return set;
}

/* ---------- baca proyek ---------- */
const rel = p => p.split(path.sep).join('/');
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith('.js') ? [rel(path.relative(ROOT, path.join(dir, e.name)))] : []);
}
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
if (!fs.existsSync(path.join(ROOT, JS_DIR))) { console.error(`Folder ${JS_DIR}/ tidak ditemukan di ${ROOT}`); process.exit(1); }

const files = walk(path.join(ROOT, JS_DIR)).sort();
const htmlText = fs.existsSync(path.join(ROOT, HTML)) ? read(HTML) : '';
const htmlOrder = [...htmlText.matchAll(/<script[^>]+src=["']([^"']+)["']/g)].map(m => rel(path.normalize(m[1]))).filter(s => s.startsWith(JS_DIR + '/'));
const swText = fs.existsSync(path.join(ROOT, SW)) ? read(SW) : '';
const swBlock = /SHELL_FILES\s*=\s*\[([\s\S]*?)\]/.exec(swText);
const swFiles = swBlock ? [...swBlock[1].matchAll(/['"](?:\.\/)?([^'"]+\.js)['"]/g)].map(m => m[1]) : [];

const errors = [], warns = [];
const info = {};

for (const f of files) {
  const src = read(f);
  // 1. Cek sintaks JS (deteksi salah copas / kurung kurawal tidak seimbang)
  try {
    new Function(src);
  } catch (err) {
    const isMod = /\b(?:import|export)\b/.test(err.message);
    errors.push(isMod
      ? `SINTAKS di ${f}: Jangan pakai import/export (proyek ini tanpa ES module)`
      : `SINTAKS RUSAK di ${f}: ${err.message} (cek kurung { } atau ( ) hasil copas)`);
  }
  const s = scan(src);
  const firstLine = src.split(/\r?\n/).find(l => l.trim()) || '';
  const tugas = (/^\s*\/\/\s*@tugas\s+(.+?)\s*$/.exec(firstLine) || [])[1] || '';
  info[f] = { ...s, src, tugas, base: path.basename(f), folder: path.dirname(f) };
}

const owner = {};
for (const f of files) for (const d of info[f].decls) (owner[d.name] = owner[d.name] || []).push(f);
const wordRe = {};
const hasWord = (text, name) => {
  const re = wordRe[name] = wordRe[name] || new RegExp('(?<![\\w$.])' + name.replace(/\$/g, '\\$') + '(?![\\w$])', 'g');
  re.lastIndex = 0; let m;
  while ((m = re.exec(text))) {
    const after = /^\s*:(?!:)/.test(text.slice(m.index + name.length, m.index + name.length + 12));
    const before = /[{,]\s*$/.test(text.slice(Math.max(0, m.index - 12), m.index));
    if (!(after && before)) return true;
  }
  return false;
};

const usedBy = {}, uses = {};
for (const f of files) { usedBy[f] = new Map(); uses[f] = new Map(); info[f].local = localNames(info[f].clean); }
const strength = (m, k, v) => { if (m.get(k) !== 'pasti') m.set(k, v); };
for (const g of files) for (const d of info[g].decls) {
  d.usedBy = new Map();
  for (const f of files) if (f !== g && !(owner[d.name] || []).includes(f) && hasWord(info[f].clean, d.name)) {
    const v = info[f].local.has(d.name) ? 'mungkin' : 'pasti';
    strength(d.usedBy, f, v); strength(usedBy[g], f, v); strength(uses[f], g, v);
  }
}

/* ---------- pemeriksaan struktural & urutan muat ---------- */
const order = htmlOrder, pos = Object.fromEntries(order.map((f, k) => [f, k]));
for (const f of files) {
  if (!order.includes(f)) errors.push(`${f} ada di folder tetapi belum dimuat di ${HTML}`);
  if (swBlock && !swFiles.includes(f)) errors.push(`${f} ada di folder tetapi belum ada di SHELL_FILES (${SW})`);
}
for (const f of order) if (!files.includes(f)) errors.push(`${HTML} memuat ${f} tetapi file tidak ada`);
for (const f of swFiles) if (!files.includes(f)) errors.push(`${SW} memuat ${f} tetapi file tidak ada`);
if (swBlock && order.join() !== swFiles.filter(f => order.includes(f)).join()) {
  warns.push(`Urutan script di ${HTML} berbeda dengan SHELL_FILES di ${SW}`);
}
for (const [name, list] of Object.entries(owner)) if (list.length > 1) errors.push(`"${name}" dideklarasikan ganda di: ${list.join(', ')}`);

for (const f of files) {
  if (!info[f].tugas) warns.push(`${f} belum punya baris awal "// @tugas ..."`);
  if (info[f].lines > BIG_LINES) warns.push(`${f} mulai gemuk (${info[f].lines} baris); pertimbangkan dipecah`);
  if (!(f in pos)) continue;
  for (const name of info[f].loadUses) {
    const own = owner[name]; if (!own || own.includes(f)) continue;
    const later = own.filter(g => g in pos && pos[g] > pos[f]);
    if (later.length && !own.some(g => g in pos && pos[g] < pos[f])) {
      errors.push(`Urutan muat: ${f} memakai "${name}" saat dimuat, tetapi baru dideklarasikan di ${later[0]} (dimuat setelahnya)`);
    }
  }
}

/* ---------- pemeriksaan khusus BTLB (anti-halusinasi AI, tombol mati, & kunci teks) ---------- */
// 2. Cek pemanggilan Economy.*, Economy.V2.*, dan BTLBDB.*
const modApis = {};
for (const f of files) {
  for (const d of info[f].decls) if (d.api && d.api.length) modApis[d.name] = new Set(d.api);
}
const ecoFile = files.find(f => path.basename(f) === 'economy.js');
let v2Keys = null;
if (ecoFile) {
  const v2m = /\bV2\s*[:=]\s*(?:deepFreeze\(\s*)?\{/.exec(info[ecoFile].src);
  if (v2m) {
    const idx = v2m.index + v2m[0].lastIndexOf('{');
    v2Keys = new Set(parseTopKeys(readBalancedBlock(info[ecoFile].src, idx)));
  }
}
for (const f of files) {
  const src = info[f].src;
  if (modApis.Economy && f !== ecoFile) {
    for (const m of src.matchAll(/\bEconomy\.([A-Za-z_$][\w$]*)/g)) {
      if (!modApis.Economy.has(m[1])) errors.push(`API tidak ditemukan: ${f} memanggil Economy.${m[1]}, tetapi tidak ada di economy.js`);
    }
  }
  if (v2Keys && f !== ecoFile) {
    for (const m of src.matchAll(/\bEconomy\.V2\.([A-Za-z_$][\w$]*)/g)) {
      if (!v2Keys.has(m[1])) errors.push(`Konstanta tidak ditemukan: ${f} memakai Economy.V2.${m[1]}, tetapi tidak ada di V2 (economy.js)`);
    }
  }
  const dbFile = files.find(x => path.basename(x) === 'db.js');
  if (modApis.BTLBDB && f !== dbFile) {
    for (const m of src.matchAll(/\bBTLBDB\.([A-Za-z_$][\w$]*)/g)) {
      if (!modApis.BTLBDB.has(m[1])) errors.push(`API tidak ditemukan: ${f} memanggil BTLBDB.${m[1]}, tetapi tidak ada di db.js`);
    }
  }
}

// 3. Cek tombol data-a="..." vs case '...' di aksi.js
const aksiFile = files.find(f => path.basename(f) === 'aksi.js');
if (aksiFile) {
  const cases = new Set([...info[aksiFile].src.matchAll(/\bcase\s+['"]([A-Za-z0-9_-]+)['"]\s*:/g)].map(m => m[1]));
  if (cases.size > 0) {
    const sources = [[HTML, htmlText], ...files.map(f => [f, info[f].src])];
    const reportedA = new Set();
    for (const [fname, text] of sources) {
      for (const m of text.matchAll(/\bdata-a=["']([A-Za-z0-9_-]+)["']/g)) {
        const act = m[1];
        if (!cases.has(act) && !reportedA.has(`${fname}:${act}`)) {
          reportedA.add(`${fname}:${act}`);
          warns.push(`Tombol "${act}" (data-a="${act}") di ${fname} belum punya handler case '${act}': di aksi.js`);
        }
      }
    }
  }
}

// 4. Cek kunci teks tx('...') vs lang.js
const langFile = files.find(f => path.basename(f) === 'lang.js');
if (langFile) {
  const langSrc = info[langFile].src;
  const langKeys = new Set();
  for (const m of langSrc.matchAll(/([A-Za-z0-9_.-]+)::([^:\n`"]+)::([^\n`"]+)/g)) langKeys.add(m[1].trim());
  for (const m of langSrc.matchAll(/(?:^|[{,\n])\s*['"]?([A-Za-z0-9_.-]+)['"]?\s*:/gm)) {
    if (m[1] !== 'id' && m[1] !== 'en') langKeys.add(m[1]);
  }
  if (langKeys.size >= 5) {
    const reportedTx = new Set();
    for (const f of files) {
      for (const m of info[f].src.matchAll(/\btx\s*\(\s*['"]([A-Za-z0-9_.-]+)['"]/g)) {
        const k = m[1];
        if (!langKeys.has(k) && !reportedTx.has(`${f}:${k}`)) {
          reportedTx.add(`${f}:${k}`);
          warns.push(`Kunci teks tx('${k}') di ${f} belum terdaftar di lang.js (bisa tampil mentah di layar)`);
        }
      }
    }
  }
}

/* ---------- tulis INDEX.md ---------- */
const nf = n => n.toLocaleString('id-ID');
const folders = [...new Set(files.map(f => info[f].folder))].sort();
const shortNames = (d, max) => {
  const names = d.map(x => x.api && x.api.length
    ? `${x.name} {${x.api.slice(0, 6).join(', ')}${x.api.length > 6 ? ', …' : ''}}`
    : x.kind === 'fn' ? x.name + '()' : x.name);
  return names.length > max ? names.slice(0, max).join(', ') + `, +${names.length - max} lagi` : names.join(', ');
};
const baseList = m => [...m].map(([f, v]) => path.basename(f) + (v === 'mungkin' ? '?' : '')).sort().join(', ') || '-';

let md = `# INDEX (dibuat otomatis)\n\nDibuat oleh \`tools/buat-peta.js\`. JANGAN diedit tangan; jalankan ulang skrip setelah mengubah kode.\n` +
  `Kolom Memakai dan Dipakai oleh berdasarkan kecocokan nama. Tanda ? berarti nama itu juga dipakai sebagai variabel lokal di file tersebut.\n\n` +
  `**${files.length} file, ${nf(files.reduce((a, f) => a + info[f].lines, 0))} baris.** Pemeriksaan: ` +
  (errors.length ? `${errors.length} kesalahan, ` : 'tanpa kesalahan, ') + (warns.length ? `${warns.length} peringatan.` : 'tanpa peringatan.') + '\n\n';

if (errors.length || warns.length) {
  md += '## Temuan\n\n' + [...errors.map(e => `- KESALAHAN: ${e}`), ...warns.map(w => `- Peringatan: ${w}`)].join('\n') + '\n\n';
}
md += '## Urutan muat (dari ' + HTML + ')\n\n' + order.map((f, k) => `${k + 1}. \`${f}\``).join('\n') + '\n\n';

for (const dir of folders) {
  const list = files.filter(f => info[f].folder === dir);
  md += `## ${dir}/ (${list.length} file, ${nf(list.reduce((a, f) => a + info[f].lines, 0))} baris)\n\n| File | Tugas | Baris | Deklarasi | Memakai | Dipakai oleh |\n| --- | --- | ---: | --- | --- | --- |\n`;
  for (const f of list) {
    md += `| \`${info[f].base}\` | ${info[f].tugas || '(belum ada @tugas)'} | ${nf(info[f].lines)} | ${shortNames(info[f].decls, 12).replace(/\|/g, '\\|')} | ${baseList(uses[f])} | ${baseList(usedBy[f])} |\n`;
  }
  md += '\n';
}

if (!CHECK_ONLY) {
  fs.writeFileSync(path.join(ROOT, OUT), md);
  if (DETAIL) for (const dir of folders) {
    let t = `# ${dir}/ (rinci, dibuat otomatis)\n\n`;
    for (const f of files.filter(x => info[x].folder === dir)) {
      t += `## ${info[f].base}\n\n${info[f].tugas || '(belum ada @tugas)'}\n\n`;
      for (const d of info[f].decls) {
        t += `- \`${d.name}${d.kind === 'fn' ? '(' + d.sig + ')' : ''}\` (baris ${d.line})${d.usedBy.size ? ' dipakai oleh: ' + baseList(d.usedBy) : ''}${d.api && d.api.length ? '\n  - API: ' + d.api.join(', ') : ''}\n`;
      }
      t += '\n';
    }
    fs.writeFileSync(path.join(ROOT, dir, 'INDEX.md'), t);
  }
}

console.log(`${files.length} file diperiksa.${CHECK_ONLY ? '' : ' ' + OUT + ' ditulis.'}`);
errors.forEach(e => console.log('KESALAHAN: ' + e));
warns.forEach(w => console.log('Peringatan: ' + w));
if (errors.length) process.exit(1);