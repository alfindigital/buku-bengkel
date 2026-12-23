// Satu susunan dokumen, dua keluaran: teks polos di sini, halaman dan cetak di js/dok-dom.js. Murni.
// Blok: { j, t, l }. j: h1 h2 p tegas kecil ul dl baris. Isi "baris": { nama, ket: [teks], nilai }
export function kePolos(dok) {
  const satu = (b) => {
    if (b.j === 'ul') return b.l.map((x) => `- ${x}`).join('\n');
    if (b.j === 'dl') return b.l.map(([a, x]) => `${a}: ${x}`).join('\n');
    if (b.j === 'baris') return b.l.map((x) => [`- ${x.nama}${x.nilai ? `: ${x.nilai}` : ''}`, ...x.ket.map((y) => `  ${y}`)].join('\n')).join('\n');
    return b.j === 'h2' ? b.t.toUpperCase() : b.t;
  };
  return `${dok.map(satu).join('\n\n')}\n`;
}
