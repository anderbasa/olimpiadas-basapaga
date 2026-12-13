/**
 * Fanfarria propia, tocada en el momento por el navegador: ni archivos ni derechos de nadie.
 * Los navegadores no dejan sonar nada hasta que se toca la pantalla, de ahí activarSonido().
 */
let ctx: AudioContext | null = null;
let salida: GainNode | null = null;

export async function activarSonido() {
  ctx ??= new AudioContext();
  if (!salida) {
    salida = ctx.createGain();
    salida.gain.value = 0.5;
    const compresor = ctx.createDynamicsCompressor();
    salida.connect(compresor).connect(ctx.destination);
  }
  await ctx.resume();
}
export const sonidoListo = () => ctx?.state === 'running';

const hz = (semitonos: number) => 440 * 2 ** ((semitonos - 9) / 12); // 0 = do central

function metal(nota: number, t: number, dura: number, volumen: number) {
  const c = ctx!;
  const g = c.createGain();
  const filtro = c.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.Q.value = 1.2;
  filtro.frequency.setValueAtTime(hz(nota) * 1.6, t);
  filtro.frequency.linearRampToValueAtTime(hz(nota) * 6, t + 0.07);
  filtro.frequency.exponentialRampToValueAtTime(hz(nota) * 2.6, t + dura);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volumen, t + 0.035);
  g.gain.setValueAtTime(volumen * 0.85, t + Math.max(0.05, dura - 0.09));
  g.gain.linearRampToValueAtTime(0, t + dura);
  for (const desafine of [-5, 4]) {
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = hz(nota);
    o.detune.value = desafine;
    o.connect(filtro);
    o.start(t);
    o.stop(t + dura + 0.02);
  }
  filtro.connect(g).connect(salida!);
}

function timbal(t: number, volumen: number, tono = 92) {
  const c = ctx!;
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.setValueAtTime(tono * 1.5, t);
  o.frequency.exponentialRampToValueAtTime(tono, t + 0.09);
  g.gain.setValueAtTime(volumen, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
  o.connect(g).connect(salida!);
  o.start(t);
  o.stop(t + 0.62);
}

const acorde = (notas: number[], t: number, d: number, v = 0.13) => notas.forEach((n) => metal(n, t, d, v));

export type Toque = 'apertura' | 'puesto' | 'oro' | 'redoble' | 'fracaso';
export function tocar(que: Toque) {
  if (!sonidoListo()) return;
  const t = ctx!.currentTime + 0.04;
  if (que === 'apertura') {
    ([[-5, 0, 0.3], [0, 0.34, 0.16], [0, 0.52, 0.16], [4, 0.7, 0.3], [0, 1.04, 0.16], [4, 1.22, 0.16], [7, 1.4, 1.1]] as const)
      .forEach(([n, d, l]) => metal(n, t + d, l, 0.24));
    acorde([-12, -5, 0, 4], t + 1.4, 1.2, 0.1);
    [0, 0.7, 1.4].forEach((d) => timbal(t + d, 0.7));
  } else if (que === 'puesto') {
    metal(0, t, 0.14, 0.2);
    metal(4, t + 0.15, 0.14, 0.2);
    acorde([0, 4, 7], t + 0.3, 0.7);
    timbal(t + 0.3, 0.7);
  } else if (que === 'oro') {
    ([[0, 0, 0.15], [0, 0.17, 0.15], [0, 0.34, 0.15], [5, 0.51, 0.42], [4, 0.96, 0.15], [5, 1.13, 0.15], [9, 1.3, 0.42], [7, 1.75, 0.15], [9, 1.92, 0.15], [12, 2.1, 1.7]] as const)
      .forEach(([n, d, l]) => metal(n, t + d, l, 0.24));
    acorde([-7, 0, 5], t + 0.51, 0.42, 0.1);
    acorde([-3, 2, 5], t + 1.3, 0.42, 0.1);
    acorde([-12, -5, 0, 4, 7], t + 2.1, 1.8, 0.11);
    [0.51, 1.3, 2.1, 2.45, 2.6].forEach((d) => timbal(t + d, 0.8));
  } else if (que === 'redoble') {
    for (let i = 0; i < 46; i++) timbal(t + i * 0.072, 0.1 + (i / 46) * 0.32, 78);
  } else {
    ([[3, 0, 0.34], [2, 0.38, 0.34], [1, 0.76, 0.34], [0, 1.14, 1.1]] as const).forEach(([n, d, l]) => metal(n - 7, t + d, l, 0.22));
  }
}
