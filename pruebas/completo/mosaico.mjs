// Junta varias capturas en una sola imagen para repasarlas de un vistazo.
import sharp from 'sharp';
const [salida, alto, ...nombres] = process.argv.slice(2);
const H = Number(alto);
const fotos = await Promise.all(nombres.map(async (n) => { const b = await sharp(`capturas/${n}.png`).resize({ height: H }).toBuffer(); return { b, w: (await sharp(b).metadata()).width }; }));
const ancho = fotos.reduce((s, f) => s + f.w + 12, 12);
let x = 12;
await sharp({ create: { width: ancho, height: H + 24, channels: 3, background: '#667' } }).composite(fotos.map((f) => { const l = x; x += f.w + 12; return { input: f.b, left: l, top: 12 }; })).png().toFile(`capturas/${salida}.png`);
