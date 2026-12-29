// Jalankan dengan node server/previews.cjs setelah memperbarui kartu panitia.
const sharp = require('sharp');
const path = require('node:path');
process.chdir(path.resolve(__dirname, '..'));
global.window = {};
require('../data.js');
const { divisions, covers } = window.EXPO.COMMITTEE;

async function sheet(items, output, width) {
  const columns = Math.ceil(Math.sqrt(items.length));
  const rows = Math.ceil(items.length / columns);
  const height = Math.round(width * 1027 / 661);
  const images = await Promise.all(items.map(async (person,i) => ({
    input: await sharp(person.art).resize(width,height,{fit:'fill'}).png().toBuffer(),
    left: i % columns * width, top: Math.floor(i / columns) * height
  })));
  await sharp({create:{width:width*columns,height:height*rows,channels:3,background:'#fff'}})
    .composite(images).webp({quality:86,smartSubsample:true,effort:5}).toFile(output);
}

(async () => {
  await sheet(divisions.map(d=>d.head), covers, 420);
  for (const division of divisions) {
    await sheet(division.members, division.preview, 280);
  }
})().catch(error => { console.error(error); process.exitCode=1; });
