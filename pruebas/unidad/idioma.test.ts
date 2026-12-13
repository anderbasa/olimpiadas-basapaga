import { beforeEach, describe, expect, it, vi } from 'vitest';
import { non, noren, norentzat, nori, nork } from '../../src/nucleo/euskara';
import type { Resultado } from '../../src/nucleo/tipos';
import { conjunta, datos, duelo, prueba, reiniciarReloj } from './fabrica';

describe('declinaciones', () => {
  it.each([
    ['Leo', 'Leok', 'Leori', 'Leoren'], ['Alma', 'Almak', 'Almari', 'Almaren'], ['Martin', 'Martinek', 'Martini', 'Martinen'],
    ['Oskar', 'Oskarrek', 'Oskarri', 'Oskarren'], ['Pilar', 'Pilarrek', 'Pilarri', 'Pilarren'], ['Eloi', 'Eloik', 'Eloiri', 'Eloiren'],
    ['Vera ', 'Verak', 'Verari', 'Veraren'], ['Leo eta Martin', 'Leo eta Martinek', 'Leo eta Martini', 'Leo eta Martinen'], ['Leo 2', 'Leo 2-k', 'Leo 2-ri', 'Leo 2-ren'],
  ])('%s', (n, k, ri, ren) => {
    expect([nork(n), nori(n), noren(n)]).toEqual([k, ri, ren]);
    expect(norentzat(n)).toBe(`${ren}tzat`);
  });
  it('los juegos conocidos se declinan y los demás van entre comillas', () => {
    expect([non('FIFA'), non('Xakea'), non('Ping-ponga'), non('Kartak')]).toEqual(['FIFAn', 'xakean', 'ping-pongean', 'kartetan']);
    expect(non('Futbol 7')).toBe('«Futbol 7» proban');
  });
});

describe.each(['eu', 'es'])('en %s', (idioma) => {
  beforeEach(() => { vi.resetModules(); vi.stubEnv('VITE_IDIOMA', idioma); reiniciarReloj(); });

  it('todo el catálogo tiene caso «dónde» y se reconoce en cualquiera de los dos idiomas', async () => {
    const { CATALOGO, INICIALES, enIdioma } = await import('../../src/nucleo/catalogo');
    const todos = [...INICIALES, ...CATALOGO];
    for (const p of todos) {
      if (idioma === 'eu') expect(non(p.nombre)).not.toContain('«');
      expect(p.nombre.length).toBeLessThanOrEqual(22);
      expect(p.descripcion.length).toBeLessThanOrEqual(160);
      expect(enIdioma(p)).toEqual(p);
    }
    expect(enIdioma({ nombre: 'Ajedrez', descripcion: 'A ciegas' })).toEqual({ nombre: idioma === 'eu' ? 'Xakea' : 'Ajedrez', descripcion: 'A ciegas' });
    expect(enIdioma({ nombre: 'Xakea', descripcion: '' }).nombre).toBe(idioma === 'eu' ? 'Xakea' : 'Ajedrez');
    expect(enIdioma({ nombre: 'Petanca en casa', descripcion: '' }).nombre).toBe('Petanca en casa');
  });

  it('ninguna crónica deja huecos', async () => {
    const { comentar } = await import('../../src/nucleo/comentarista');
    const { calcularPruebas } = await import('../../src/nucleo/clasificacion');
    const ps = [prueba('p1'), prueba('p2', { marcador: 'ninguno' }), prueba('p3', { tipo: 'conjunta' }), prueba('p4', { desempate: ['a1', 'a2'] })];
    const rs: Resultado[] = [duelo('p1', 'a1', 'a2', 5, 0), duelo('p1', 'a1', 'a3', 1, 0), duelo('p1', 'a1', 'a4', 3, 1), duelo('p1', 'a2', 'a3', 2, 2), duelo('p4', 'a1', 'a2', 1, 0), conjunta('p3', ['a1', 'a2', 'a3', 'a4'])];
    rs.push({ ...rs[0], id: 'sin', prueba: 'p2', marcador: null } as Resultado, { ...rs[3], id: 'tablas', prueba: 'p2', marcador: null } as Resultado);
    const d = datos(ps, rs);
    const pcs = calcularPruebas(d);
    const vistas = new Set<string>();
    for (const r of rs) for (let i = 0; i < 60; i++) {
      const c = comentar({ ...r, id: r.id + i }, pcs.find((p) => p.prueba.id === r.prueba), d.atletas);
      expect(`${c.titular} ${c.texto}`).not.toMatch(/[{}]|\s{2}|\s[.,:]|undefined|\[object/);
      vistas.add(`${c.titular} ${c.texto}`);
    }
    expect(vistas.size).toBeGreaterThan(25);
    if (import.meta.env.VITE_VER) console.log([...vistas].join('\n'));
  });

  it('fechas y plurales', async () => {
    const { diaYHora, fechaRelativa, lista, plural } = await import('../../src/nucleo/texto');
    const t = Date.parse('2026-12-25T18:30:00+01:00');
    expect(fechaRelativa(t, t)).toBe(idioma === 'eu' ? 'Gaur' : 'Hoy');
    expect(fechaRelativa(t, t + 3 * 864e5)).toMatch(idioma === 'eu' ? /^Ostirala, abenduak 25$/ : /^Viernes, 25 de diciembre$/);
    expect(diaYHora(Date.parse('2027-01-06T23:59:59+01:00'))).toBe(idioma === 'eu' ? 'Urtarrilak 6, 23:59' : '6 de enero, 23:59');
    expect(plural(1, 'voto', 'votos', 'boto')).toBe(idioma === 'eu' ? 'boto bat' : '1 voto');
    expect(plural(3, 'voto', 'votos', 'boto')).toBe(idioma === 'eu' ? '3 boto' : '3 votos');
    expect(lista(['Ana', 'Beto', 'Irene'])).toBe(idioma === 'eu' ? 'Ana, Beto eta Irene' : 'Ana, Beto e Irene');
  });
});
