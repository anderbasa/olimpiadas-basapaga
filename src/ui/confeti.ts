/** Confeti con los cinco colores, en un solo lienzo que se quita solo al acabar. */
const COLORES = ['#0a6fd6', '#f2a100', '#26262b', '#12a85c', '#c8142c', '#ffd45c'];

interface Papel { x: number; y: number; vx: number; vy: number; w: number; h: number; giro: number; vg: number; fase: number; color: string; aro: boolean }
let lienzo: HTMLCanvasElement | null = null;
let papeles: Papel[] = [];
let reloj = 0;

export function confeti({ x = 0.5, y = 0.45, cantidad = 110, fuerza = 1, lluvia = false } = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!lienzo) {
    lienzo = document.createElement('canvas');
    lienzo.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:90';
    lienzo.width = innerWidth * Math.min(devicePixelRatio, 2);
    lienzo.height = innerHeight * Math.min(devicePixelRatio, 2);
    document.body.append(lienzo);
  }
  const { width: W, height: H } = lienzo;
  const u = Math.min(W, H) / 400;
  for (let i = 0; i < cantidad; i++) {
    const a = lluvia ? Math.PI / 2 : -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
    const v = (lluvia ? 1 + Math.random() * 2 : 5 + Math.random() * 9) * u * fuerza;
    papeles.push({
      x: lluvia ? Math.random() * W : W * x, y: lluvia ? -Math.random() * H * 0.7 : H * y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: (5 + Math.random() * 5) * u, h: (8 + Math.random() * 7) * u,
      giro: Math.random() * 6, vg: (Math.random() - 0.5) * 0.3, fase: Math.random() * 6,
      color: COLORES[i % COLORES.length], aro: i % 7 === 0,
    });
  }
  if (!reloj) reloj = requestAnimationFrame(pintar);
}

let anterior = 0;
function pintar(t: number) {
  const c = lienzo!.getContext('2d')!;
  const { width: W, height: H } = lienzo!;
  const u = Math.min(W, H) / 400;
  const dt = anterior ? Math.min(3, (t - anterior) / 16.7) : 1;
  anterior = t;
  c.clearRect(0, 0, W, H);
  papeles = papeles.filter((p) => p.y < H + 40 * u);
  for (const p of papeles) {
    p.vy += 0.2 * u * dt;
    p.vx *= 0.985 ** dt;
    p.vy = Math.min(p.vy * 0.985 ** dt, 4.6 * u);
    p.x += (p.vx + Math.sin(t / 380 + p.fase) * 0.7 * u) * dt;
    p.y += p.vy * dt;
    p.giro += p.vg * dt;
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.giro);
    c.scale(1, Math.cos(t / 170 + p.fase));
    if (p.aro) {
      c.strokeStyle = p.color;
      c.lineWidth = 2.4 * u;
      c.beginPath();
      c.arc(0, 0, p.w * 0.8, 0, 7);
      c.stroke();
    } else {
      c.fillStyle = p.color;
      c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    }
    c.restore();
  }
  if (papeles.length) reloj = requestAnimationFrame(pintar);
  else { reloj = 0; anterior = 0; lienzo!.remove(); lienzo = null; }
}
