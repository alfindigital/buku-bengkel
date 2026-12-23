// Aturan keras proyek, diperiksa otomatis.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const list = (dir) => readdirSync(new URL(`${dir}/`, root)).map((f) => `${dir}/${f}`);
const js = list('js');
const all = [...js, ...list('css'), ...list('tests'), ...list('tools'), 'index.html', 'sw.js', 'manifest.webmanifest', '_headers', 'README.md', 'package.json', 'LICENSE'];
const LAYAR = [...js, 'index.html', 'manifest.webmanifest'];
const LOGIC = ['angka', 'tanggal', 'teks', 'pelat', 'skema', 'uang', 'rahasia', 'stok', 'riwayat', 'antrean', 'dok', 'dokumen', 'ekspor', 'cadangan', 'repo', 'db', 'contoh', 'galat'];
const tanpaKomentar = (s) => s.replace(/^\s*\/\/.*$/gm, '').replace(/ \/\/ .*$/gm, '');
// Kalimat yang dibaca pemakai: isi teks di kode, tanpa komentar.
const kalimat = (f) => [...tanpaKomentar(read(f)).matchAll(/'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`|>([^<>{}]+)<|content="([^"]*)"/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? m[4]);

test('tidak ada innerHTML, eval, penulisan HTML mentah, atau atribut style', () => {
  for (const f of js) assert.doesNotMatch(read(f), /innerHTML|outerHTML|insertAdjacentHTML|DOMParser|document\.write|\beval\(|new Function|[{,]\s*style:|setAttribute\(['"]style|\.style\b|srcdoc|createContextualFragment|['"`]<(?:p|div|h1|img|a|ul|li)\b/, f);
});
test('kata putusan tidak dipakai di layar', () => {
  for (const f of [...LAYAR, 'README.md']) for (const k of f === 'README.md' ? [read(f)] : kalimat(f)) assert.doesNotMatch(k, /\b(aman|keamanan|laik jalan|layak jalan|terjamin|menjamin|dijamin)\b/i, `${f}: ${k}`);
});
test('tidak ada em dash atau emoji', () => {
  for (const f of all) assert.ok(!read(f).includes('\u2014'), f);
  for (const f of [...js, 'index.html', 'README.md']) assert.doesNotMatch(read(f), /\p{Extended_Pictographic}/u, f);
});
test('kalimat yang wajib ada di dekat tempatnya', () => {
  for (const [f, l] of [['view-baru', [/Ditanggung bengkel, tidak mengurangi komisi/, /tidak mengecek QRIS atau transfer/, /tidak dicatat/]], ['view-isian', [/Ikut mengurangi dasar komisi/]], ['view-servis', [/Ditanggung bengkel, tidak mengurangi komisi/, /tidak mengecek QRIS atau transfer/]],
    ['view-suku', [/mengikuti waktu dimasukkan, bukan tanggal servisnya/]], ['view-ingat', [/tidak tahu KM kendaraan sekarang/]], ['view-data', [/Sewa, listrik, dan gaji belum dihitung/, /tidak dikunci sandi/, /nama dan nomor pelanggan/, /BELUM LENGKAP/]], ['view-nota', [/TIDAK otomatis kembali ke rak/]], ['dokumen', [/Catatan dari bengkel ini saja/]]]) {
    for (const x of l) assert.match(read(`js/${f}.js`), x, f);
  }
});
test('tidak ada permintaan jaringan ke luar', () => {
  // dua alamat luar yang boleh, dan keduanya hanya tautan yang ditekan pemakai
  const boleh = { 'js/dokumen.js': '`https://wa.me/${wa}?text=', 'js/view-montir.js': "'https://gaji-shift.pages.dev'" };
  for (const f of [...js, ...list('css'), 'index.html', 'manifest.webmanifest']) {
    if (boleh[f]) assert.ok(read(f).includes(boleh[f]));
    assert.doesNotMatch(read(f).replace(boleh[f] || '', ''), /https?:\/\/|XMLHttpRequest|sendBeacon|WebSocket|EventSource|\bfetch\(|@import|url\(|importScripts|import\(/, f);
  }
});
test('CSP ketat di halaman dan header', () => {
  const want = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'";
  assert.ok(read('index.html').includes(`content="${want}"`));
  assert.doesNotMatch(read('index.html'), /<script(?![^>]*src=)|\son\w+=|\sstyle=|unsafe-/);
  assert.ok(read('_headers').includes(`Content-Security-Policy: ${want}; frame-ancestors 'none'`));
  assert.match(read('_headers'), /\n\/\n  Cache-Control: no-cache, no-transform/);
});
test('tidak ada dependensi', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
});
test('service worker menyimpan semua berkas aplikasi', () => {
  const sw = read('sw.js');
  for (const f of [...js, ...list('css'), 'manifest.webmanifest', ...list('icons'), './']) assert.ok(sw.includes(`'${f}'`), f);
  assert.doesNotMatch(sw, /'[^']*index\.html'/);
  for (const [, f] of sw.matchAll(/'((?:js|css|icons)\/[^']+)'/g)) assert.ok(existsSync(new URL(f, root)), f);
  assert.ok(sw.includes("startsWith('buku-bengkel-')"));
});
const impor = (src) => [...src.matchAll(/^import\s*\{([^}]*)\}\s*from\s*'\.\/([^']+)';/gm)].map((m) => [m[1].split(',').map((x) => x.trim()).filter(Boolean), m[2]]);
test('setiap nama yang diimpor memang diekspor dan memang dipakai', () => {
  for (const f of js) {
    const isi = read(f).replace(/^import .*$/gm, '');
    for (const [names, from] of impor(read(f))) {
      const src = read(`js/${from}`);
      const lewat = [...src.matchAll(/^export\s*\{([^}]*)\}/gm)].flatMap((m) => m[1].split(',').map((x) => x.trim()));
      for (const x of names) {
        const [n, alias] = x.split(/\s+as\s+/);
        assert.ok(lewat.includes(n) || new RegExp(`export\\s+(async\\s+)?(function\\*?|const|let|class)\\s+${n}\\b`).test(src), `${f} mengimpor ${n} dari ${from}`);
        assert.ok(new RegExp(`\\b${alias || n}\\b`).test(isi), `${f} mengimpor ${n} tetapi tidak memakainya`);
      }
    }
  }
});
// Membuang komentar, isi teks, dan pola, tetapi menyisakan kode di dalam ${...}, juga yang bersarang.
function kodeSaja(s) {
  let out = '';
  let i = 0;
  const jalan = (tutup) => {
    let dalam = 0;
    while (i < s.length) {
      const c = s[i];
      if (tutup && c === '}' && !dalam) { i += 1; return; }
      if (c === '{') dalam += 1;
      if (c === '}') dalam -= 1;
      if (s.startsWith('//', i)) { while (i < s.length && s[i] !== '\n') i += 1; continue; }
      if (s.startsWith('/*', i)) { i = s.indexOf('*/', i) + 2; continue; }
      if (c === "'" || c === '"') { i += 1; while (i < s.length && s[i] !== c) i += s[i] === '\\' ? 2 : 1; i += 1; out += "''"; continue; }
      if (c === '/' && /[(,=:[!&|?{;\n>]\s*$/.test(out.slice(-4))) {
        let kelas = false;
        i += 1;
        while (i < s.length && (s[i] !== '/' || kelas)) { if (s[i] === '\\') i += 1; else if (s[i] === '[') kelas = true; else if (s[i] === ']') kelas = false; i += 1; }
        i += 1;
        while (/^[a-z]$/.test(s[i] || '')) i += 1;
        out += '0';
        continue;
      }
      if (c === '`') {
        i += 1;
        out += "''";
        while (i < s.length && s[i] !== '`') {
          if (s[i] === '\\') i += 2;
          else if (s.startsWith('${', i)) { i += 2; out += '+('; jalan(true); out += ')'; } else i += 1;
        }
        i += 1;
        continue;
      }
      out += c;
      i += 1;
    }
  };
  jalan(false);
  return out;
}
// Nama yang dipakai tanpa diimpor atau dibuat: dicari dari semua ekspor modul lain, berapa pun panjang namanya,
// baik dipanggil, dioper sebagai nilai, maupun tetapan.
// kode: hasil kodeSaja
function tanpaImpor(kode, ekspor) {
  const punya = new Set([...kode.matchAll(/(?:const|let|function\*?|class)\s+(\w+)/g)].map((m) => m[1]));
  for (const [, l] of kode.matchAll(/(?:const|let)\s*[{[]([^=]*?)[}\]]\s*(?:=|of)/g)) for (const n of l.split(',')) punya.add(n.trim().split(/\s*:\s*/).at(-1).split(/\s*=/)[0].trim());
  for (const [, l] of kode.matchAll(/^(?:import|export)\s*\{([^}]*)\}/gm)) for (const n of l.split(',')) punya.add(n.trim().split(/\s+as\s+/).at(-1));
  for (const [, n] of [...kode.matchAll(/^\s*(?:let|const)\s[^;]*;/gm)].flatMap((m) => [...m[0].matchAll(/,\s*(\w+)\s*=(?![=>])/g)])) punya.add(n);
  // parameter fungsi
  for (const { index } of kode.matchAll(/\)\s*(?:=>|\{)/g)) {
    let j = index, dalam = 0;
    do { if (kode[j] === ')') dalam += 1; else if (kode[j] === '(') dalam -= 1; j -= 1; } while (dalam && j >= 0);
    // if (...) { dan for (...) { bukan daftar parameter
    if (!/\b(?:if|while|for|switch)\s*$/.test(kode.slice(Math.max(0, j - 8), j + 1))) for (const [n] of kode.slice(j + 1, index).matchAll(/\b\w+\b/g)) punya.add(n);
  }
  for (const [, n] of kode.matchAll(/\b(\w+)\s*=>/g)) punya.add(n);
  const isi = kode.replace(/^(?:import|export)\s*\{.*$/gm, '');
  return [...ekspor].filter((n) => !punya.has(n) && new RegExp(`(^|[^.\\w'])${n}(?!\\w|\\s*:(?!:))`, 'm').test(isi));
}
test('setiap nama ekspor modul lain yang dipakai memang diimpor', () => {
  const semua = new Map(js.map((f) => [f, new Set([...read(f).matchAll(/^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+(\w+)/gm)].map((m) => m[1]))]));
  const kode = new Map(js.map((f) => [f, kodeSaja(read(f))]));
  for (const f of js) assert.deepEqual(tanpaImpor(kode.get(f), new Set([...semua].filter(([g]) => g !== f).flatMap(([, l]) => [...l]))), [], f);
  // penjaganya sendiri diuji: tiap impor yang dihapus harus ketahuan
  let luput = 0, jumlah = 0;
  for (const f of js) {
    for (const [names] of impor(read(f))) {
      for (const n of names) {
        if (n.includes(' as ')) continue;
        const rusak = kode.get(f).replace(new RegExp(`^(import \\{[^}]*?)\\b${n}\\b`, 'm'), '$1');
        jumlah += 1;
        if (!tanpaImpor(rusak, new Set([n])).includes(n)) luput += 1;
      }
    }
  }
  assert.ok(jumlah > 200, `${jumlah}`);
  assert.ok(luput / jumlah < 0.03, `${luput} dari ${jumlah} impor yang dihapus tidak ketahuan`);
});
test('logika murni tidak menyentuh halaman', () => {
  for (const f of LOGIC) assert.doesNotMatch(read(`js/${f}.js`), /\bdocument\.|\bwindow\.|localStorage\.|sessionStorage|from '\.\/(ui|ctx|view-|form|kerja|pasangan)/, f);
});
test('sasaran ketuk minimal 48px', () => {
  const css = read('css/style.css');
  for (const [k, n] of [['\\.btn', '50px; min-width: 50px'], ['\\.btn--small', '48px; min-width: 48px'], ['input, select, textarea', '52px'], ['\\.tabs a', '60px'], ['summary', '48px'], ['\\.tautan', '48px; min-width: 48px'], ['\\.centang', '48px'], ['\\.baris-tautan', '56px'], ['\\.baris-pelat', '56px'], ['\\.riwayat', '56px'], ['\\.isian-pelat', '62px']]) {
    assert.match(css, new RegExp(`(^|\\n)${k} \\{[^}]*min-height: ${n}`), k);
  }
});
test('cetak: dokumen sendirian, halaman lain tidak kosong dan bertanda catatan internal', () => {
  const css = read('css/style.css');
  const cetak = css.slice(css.indexOf('@media print'));
  assert.match(cetak, /\.ada-dok main > :not\(\.dok, \.nota-tata\)/);
  assert.match(cetak, /\n  \.internal \{ display: block/);
  assert.doesNotMatch(cetak, /\n  (main|body|\.block|section)[^{]*\{[^}]*display: none/);
  assert.match(cetak, /body\[data-cetak="struk"\] \{ width: 58mm; page: struk; \}/);
  assert.match(read('index.html'), /class="internal">Catatan internal bengkel, bukan untuk pelanggan/);
  assert.match(read('js/app.js'), /classList\.toggle\('ada-dok', !!main\.querySelector\('\.dok'\)\)/);
});
test('merah merek tidak dipakai untuk peringatan', () => {
  const css = read('css/style.css');
  for (const k of ['.problem, .awas', '.banner--bad', '.btn--bahaya', '.keadaan--tunggu']) assert.doesNotMatch(css.slice(css.indexOf(`\n${k} {`)).split('}')[0], /--primary|--aktif/, k);
  for (const [, v, hex] of css.matchAll(/--(bad|bad-bg|warn|warn-bg): (#\w{6})/g)) { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); assert.ok(hex === '#000000' || hex === '#ffffff' || (g > r * 0.55 && g > b), `${v} ${hex} terbaca merah`); }
});
test('warna teks cukup kontras (AA) di tema terang dan gelap', () => {
  const css = read('css/style.css');
  const tema = (sel) => Object.fromEntries([...css.slice(css.indexOf(sel)).split('}')[0].matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
  const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
  const rasio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  const gelap = tema(':root[data-theme="gelap"]');
  assert.deepEqual(tema(':root:not([data-theme="terang"])'), gelap, 'dua blok gelap harus sama');
  for (const t of [tema(':root {'), gelap]) {
    for (const [a, b] of [['ink', 'bg'], ['ink', 'surface'], ['muted', 'bg'], ['muted', 'surface'], ['muted', 'note-bg'], ['muted', 'bad-bg'], ['on-primary', 'primary'], ['on-pelat', 'pelat'], ['on-atas', 'atas'], ['surface', 'tepi'], ['warn', 'bg'], ['ink', 'bad-bg'], ['ink', 'note-bg'], ['ink', 'warn-bg']]) {
      assert.ok(rasio(t[a], t[b]) >= 4.5, `${a} di ${b}: ${rasio(t[a], t[b]).toFixed(2)}`);
    }
    for (const b of ['bg', 'surface']) assert.ok(rasio(t.fokus, t[b]) >= 3, `fokus di ${b}`);
    // batas isian dan kotak kolom terlihat tanpa mengandalkan teksnya
    for (const [a, b] of [['tepi', 'surface'], ['tepi', 'bg'], ['warn', 'bad-bg'], ['aktif', 'atas'], ['on-pelat', 'pelat']]) assert.ok(rasio(t[a], t[b]) >= 3, `${a} di ${b}`);
  }
});
