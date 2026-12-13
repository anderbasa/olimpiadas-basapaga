import { useRef, useState, type PointerEvent } from 'react';
import { motion } from 'motion/react';
import { useAlmacen } from '../datos/almacen';
import { aFavorYEnContra, cara, pruebaFavorita, victoriasPorPrueba } from '../nucleo/estadisticas';
import { evolucion } from '../nucleo/general';
import { IDS, type AtletaId, type Marcador } from '../nucleo/tipos';
import { puntos, UNIDAD } from '../nucleo/texto';
import { Avatar, Boton, MUELLE, Seccion, Segmentos, Tarjeta, Vacio } from '../ui/basicos';
import { Pantalla, useNav } from '../ui/navegacion';
import { parejas } from '../nucleo/clasificacion';
import { di } from '../nucleo/idioma';

export function Estadisticas() {
  const s = useAlmacen();
  const hayAlgo = s.datos.resultados.length > 0;
  return (
    <Pantalla titulo={di('Estadísticas', 'Estatistikak')} subtitulo={di('Los datos no mienten. La familia, a veces.', 'Datuek ez dute gezurrik esaten. Familiak, batzuetan bai.')}>
      {!hayAlgo ? <Vacio emoji="📊" titulo={di('Aún no hay nada que contar', 'Oraindik ez dago zer kontatu')}>{di('En cuanto juguéis el primer partido, aquí saldrán todos los números.', 'Lehen partida jokatu bezain laster, hemen agertuko dira zenbaki guztiak.')}</Vacio> : (
        <>
          <Evolucion />
          <Seccion titulo={di('Cara a cara', 'Aurrez aurre')} />
          <CaraACara />
          <Seccion titulo={di('Victorias por prueba', 'Garaipenak probaz proba')} />
          <Victorias />
          <Seccion titulo={di('A favor y en contra', 'Alde eta kontra')} />
          <Balance />
          <Seccion titulo={di('Prueba favorita', 'Proba kuttuna')} />
          <Tarjeta className="lista">
            {IDS.map((a) => { const f = pruebaFavorita(s.pruebas, a); return (
              <div key={a} className="fila"><Avatar id={a} t={36} /><span className="crece corta" style={{ fontWeight: 600 }}>{s.atleta(a).nombre}</span><span>{f ? `${f.prueba.emoji} ${f.prueba.nombre}` : <span className="suave">{di('Por descubrir', 'Ikusteko dago')}</span>}</span></div>
            ); })}
          </Tarjeta>
        </>
      )}
    </Pantalla>
  );
}

const Leyenda = () => {
  const { atleta } = useAlmacen();
  return <div className="leyenda">{IDS.map((a) => <span key={a} className={`c-${atleta(a).color}`}><i />{atleta(a).nombre}</span>)}</div>;
};

/** Evolución de los puntos oficiales tras cada prueba terminada. */
function Evolucion() {
  const s = useAlmacen();
  const nav = useNav();
  const pasos = evolucion(s.pruebas);
  const svg = useRef<SVGSVGElement>(null);
  const [sel, setSel] = useState<number | null>(null);
  if (!pasos.length) return <Tarjeta><Vacio emoji="📈" titulo={di('La carrera empieza pronto', 'Lasterketa laster hasiko da')}>{di('El gráfico arranca cuando termine la primera prueba.', 'Grafikoa lehen proba amaitzean abiatuko da.')}</Vacio></Tarjeta>;

  const W = 340, H = 210, izq = 26, der = 40, sup = 16, inf = 30;
  const serie = (a: AtletaId) => [0, ...pasos.map((p) => p.puntos[a])];
  const maximo = Math.max(...IDS.flatMap(serie));
  const salto = maximo <= 20 ? 5 : maximo <= 50 ? 10 : 20;
  const techo = Math.ceil(maximo / salto) * salto;
  const x = (i: number) => izq + (i / pasos.length) * (W - izq - der);
  const y = (v: number) => sup + (1 - v / techo) * (H - sup - inf);
  // Las fotos del final no se pisan: se separan lo justo, cada una a la altura de su línea.
  const finales = IDS.map((a) => ({ a, y: y(serie(a).at(-1)!) })).sort((p, q) => p.y - q.y);
  finales.forEach((f, i) => { if (i) f.y = Math.max(f.y, finales[i - 1].y + 25); });
  const sobra = Math.max(0, (finales.at(-1)?.y ?? 0) - (H - inf + 6));
  finales.forEach((f) => { f.y -= sobra; });

  const tocar = (e: PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setSel(Math.max(1, Math.min(pasos.length, Math.round(((px - izq) / (W - izq - der)) * pasos.length))));
  };
  const punto = sel ? pasos[sel - 1] : null;

  return (
    <Tarjeta className="rellena">
      <h2 style={{ fontSize: '1.1875rem', letterSpacing: '-0.02em' }}>{di('Carrera por el oro', 'Urrearen bila')}</h2>
      <p className="mini suave" style={{ margin: '3px 0 12px' }}>{di('Puntos acumulados tras cada prueba terminada', 'Amaitutako proba bakoitzaren ondoren metatutako puntuak')}</p>
      <Leyenda />
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', display: 'block', marginTop: 8, touchAction: 'pan-y', overflow: 'visible' }}
        onPointerDown={tocar} onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons) && tocar(e)} onPointerLeave={() => setSel(null)} role="img" aria-label={di('Evolución de los puntos de los cuatro atletas', 'Lau atleten puntuen bilakaera')}>
        {Array.from({ length: techo / salto + 1 }, (_, i) => i * salto).map((v) => (
          <g key={v}><line x1={izq} x2={W - der} y1={y(v)} y2={y(v)} stroke="var(--linea)" /><text x={izq - 6} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill="var(--tinta2)">{v}</text></g>
        ))}
        {pasos.map((p, i) => <text key={p.pc.prueba.id} x={x(i + 1)} y={H - 8} textAnchor="middle" fontSize="15">{p.pc.prueba.emoji}</text>)}
        {sel && <line x1={x(sel)} x2={x(sel)} y1={sup} y2={H - inf} stroke="var(--tinta3)" strokeWidth="1" />}
        {IDS.map((a) => {
          const v = serie(a);
          return (
            <g key={a} className={`c-${s.atleta(a).color}`}>
              <motion.path d={v.map((n, i) => `${i ? 'L' : 'M'}${x(i)} ${y(n)}`).join(' ')} fill="none" stroke="var(--aro)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: [0.3, 0, 0.1, 1] }} />
              {v.map((n, i) => i > 0 && <circle key={i} cx={x(i)} cy={y(n)} r={sel === i ? 5.5 : 4} fill="var(--aro)" stroke="#fff" strokeWidth="2" />)}
            </g>
          );
        })}
        {finales.map(({ a, y: fy }) => (
          <foreignObject key={a} x={W - der + 11} y={fy - 12} width="25" height="25"><Avatar id={a} t={24} /></foreignObject>
        ))}
      </svg>
      <div style={{ minHeight: 64, marginTop: 8 }}>
        {punto ? (
          <div>
            <b className="mini">{di(`Tras ${punto.pc.prueba.nombre}`, `«${punto.pc.prueba.nombre}» probaren ondoren`)}</b>
            <div className="leyenda" style={{ marginTop: 5 }}>{[...IDS].sort((a, b) => punto.puntos[b] - punto.puntos[a]).map((a) => <span key={a} className={`c-${s.atleta(a).color}`}><i />{s.atleta(a).nombre} <b className="num" style={{ color: 'var(--tinta)' }}>{puntos(punto.puntos[a])}</b></span>)}</div>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <span className="mini suave">{di('Toca el gráfico para ver cada momento.', 'Ukitu grafikoa une bakoitza ikusteko.')}</span>
            <Boton chico tono="claro" onClick={() => nav.abrirHoja(di('Puntos tras cada prueba', 'Puntuak proba bakoitzaren ondoren'), <TablaEvolucion />)}>{di('Ver tabla', 'Ikusi taula')}</Boton>
          </div>
        )}
      </div>
    </Tarjeta>
  );
}

function TablaEvolucion() {
  const s = useAlmacen();
  return (
    <div className="carta" style={{ padding: '8px 14px 4px' }}>
      <table className="tabla">
        <thead><tr><th>{di('Tras…', 'Proba')}</th>{IDS.map((a) => <th key={a}><Avatar id={a} t={30} /><span className="sr">{s.atleta(a).nombre}</span></th>)}</tr></thead>
        <tbody>{evolucion(s.pruebas).map((p) => <tr key={p.pc.prueba.id}><td style={{ fontWeight: 600 }}>{p.pc.prueba.emoji} {p.pc.prueba.nombre}</td>{IDS.map((a) => <td key={a}>{puntos(p.puntos[a])}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function CaraACara() {
  const s = useAlmacen();
  return (
    <Tarjeta className="lista">
      {parejas([...IDS]).map(([a, b]) => {
        const c = cara(s.datos, a, b);
        const total = c.a + c.b + c.tablas;
        return (
          <div key={a + b}>
            <div className="partido">
              <span className="lado"><Avatar id={a} t={36} /><span className="corta">{s.atleta(a).nombre}</span></span>
              <span className="marcador" style={{ fontSize: '1.375rem' }}>{c.a}-{c.b}</span>
              <span className="lado"><Avatar id={b} t={36} /><span className="corta">{s.atleta(b).nombre}</span></span>
            </div>
            {total > 0 ? (
              <div style={{ display: 'flex', gap: 2, marginTop: 9 }} aria-hidden>
                {([[c.a, s.atleta(a).color], [c.tablas, ''], [c.b, s.atleta(b).color]] as const).map(([n, color], i) => n > 0 && (
                  <motion.i key={i} className={color ? `c-${color}` : ''} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={MUELLE}
                    style={{ flex: n, height: 6, borderRadius: 3, background: color ? 'var(--aro)' : 'rgba(118,124,142,.35)', transformOrigin: i === 2 ? '100% 50%' : '0 50%' }} />
                ))}
              </div>
            ) : null}
            <p className="mini suave" style={{ textAlign: 'center', marginTop: 6 }}>{total === 0 ? di('Aún no se han cruzado', 'Oraindik ez dute elkarren kontra jokatu') : c.tablas ? di(`y ${c.tablas} ${c.tablas === 1 ? 'empate' : 'empates'}`, c.tablas === 1 ? 'eta berdinketa bat' : `eta ${c.tablas} berdinketa`) : ''}</p>
          </div>
        );
      })}
    </Tarjeta>
  );
}

function Victorias() {
  const s = useAlmacen();
  return (
    <Tarjeta style={{ padding: '8px 14px 4px' }}>
      <table className="tabla">
        <thead><tr><th>{di('Prueba', 'Proba')}</th>{IDS.map((a) => <th key={a}><Avatar id={a} t={30} /><span className="sr">{s.atleta(a).nombre}</span></th>)}</tr></thead>
        <tbody>
          {victoriasPorPrueba(s.pruebas).map(({ pc, porAtleta }) => {
            const mejor = Math.max(...porAtleta.map((x) => x.victorias));
            return (
              <tr key={pc.prueba.id}><td><span className="corta" style={{ display: 'block', maxWidth: '34vw', fontWeight: 600 }}>{pc.prueba.emoji} {pc.prueba.nombre}</span></td>
                {porAtleta.map((x) => <td key={x.atleta} className={mejor > 0 && x.victorias === mejor ? 'fuerte' : ''} style={{ color: x.victorias ? undefined : 'var(--tinta3)' }}>{x.exento ? '–' : x.victorias}</td>)}</tr>
            );
          })}
        </tbody>
      </table>
    </Tarjeta>
  );
}

function Balance() {
  const s = useAlmacen();
  const usados = [...new Set(s.pruebas.filter((p) => p.prueba.tipo === 'liguilla' && p.jugados > 0 && p.prueba.marcador !== 'ninguno').map((p) => p.prueba.marcador))];
  const [elegida, setM] = useState<Marcador | null>(null);
  const m = elegida && usados.includes(elegida) ? elegida : usados[0];
  if (!m) return <Tarjeta><Vacio emoji="🥅" titulo={di('Marcadores a cero', 'Markagailuak zeroan')}>{di('Salen aquí en cuanto haya partidos con goles, sets o puntos.', 'Golak, setak edo puntuak dituzten partidak daudenean agertuko dira hemen.')}</Vacio></Tarjeta>;
  const filas = IDS.map((a) => ({ a, ...(aFavorYEnContra(s.datos, s.pruebas, a).get(m) ?? { favor: 0, contra: 0 }) })).sort((p, q) => q.favor - q.contra - (p.favor - p.contra));
  const tope = Math.max(1, ...filas.flatMap((f) => [f.favor, f.contra]));
  const barra = (n: number, suave: boolean) => (
    <div className="pista"><motion.div className="relleno" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={MUELLE} style={{ width: `${(n / tope) * 82}%`, opacity: suave ? 0.32 : 1 }} /><span className="num mini">{puntos(n)}</span></div>
  );
  return (
    <Tarjeta className="rellena pila" style={{ gap: 14 }}>
      {usados.length > 1 && <Segmentos etiqueta={di('Qué se cuenta', 'Zer zenbatzen da')} valor={m} alCambiar={setM} opciones={usados.map((u) => ({ id: u, texto: UNIDAD[u].nombre }))} />}
      <p className="mini suave">{UNIDAD[m].nombre}: {di('la barra viva son a favor; la clara, en contra.', 'barra bizia, alde; argia, kontra.')}</p>
      {filas.map((f) => (
        <div key={f.a} className={`barra-h c-${s.atleta(f.a).color}`}>
          <span className="corta" style={{ fontWeight: 600 }}>{s.atleta(f.a).nombre}</span>
          <div style={{ display: 'grid', gap: 2 }}>{barra(f.favor, false)}{barra(f.contra, true)}</div>
        </div>
      ))}
    </Tarjeta>
  );
}
