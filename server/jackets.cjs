// Urutan sel mengikuti nomor aset dan posisi logo di kampus.webp.
const sharp = require('sharp');
const path = require('node:path');
const { readdir } = require('node:fs/promises');
const assets = path.join(__dirname, '..', 'assets');

async function build() {
  const size = 128, columns = 8, rows = 6;
  const names = (await readdir(assets)).filter(f => /^alma-\d{2}\.webp$/.test(f)).sort();
  if (!names.length || names.length > columns * rows) throw Error('Periksa jumlah gambar jas');
  const tiles = await Promise.all(names.map(async (name,i) => {
    if (Number(name.slice(5,7)) !== i+1) throw Error('Urutan gambar jas terputus di '+name);
    return {
      input: await sharp(path.join(assets,name)).resize(size,size).png().toBuffer(),
      left: i % columns * size, top: Math.floor(i / columns) * size
    };
  }));
  await sharp({create:{width:columns*size,height:rows*size,channels:4,background:'#0000'}})
    .composite(tiles).webp({quality:74,alphaQuality:60,effort:5})
    .toFile(path.join(assets,'jas-preview.webp'));
}
build().catch(error => { console.error(error); process.exitCode=1; });
