// Igual que mosaico.mjs, pero en dos columnas, para las capturas de la tele.
import sharp from 'sharp';
const [salida, ...nombres] = process.argv.slice(2);
const W = 1000, H = 563;
const c = await Promise.all(nombres.map(async (n, i) => ({ input: await sharp(`capturas/${n}.png`).resize(W, H, { fit: 'contain', background: '#667' }).toBuffer(), left: 8 + (i % 2) * (W + 8), top: 8 + Math.floor(i / 2) * (H + 8) })));
await sharp({ create: { width: 2 * W + 24, height: Math.ceil(nombres.length / 2) * (H + 8) + 8, channels: 3, background: '#667' } }).composite(c).png().toFile(`capturas/${salida}.png`);
