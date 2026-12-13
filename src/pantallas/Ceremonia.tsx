import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PASOS } from '../datos/acciones';
import { useAlmacen } from '../datos/almacen';
import { CONFIG } from '../config';
import type { AtletaId, Ceremonia as TCeremonia, Medalla, Veredicto } from '../nucleo/tipos';
import { campeon, g, MEDALLA, plural, puntos } from '../nucleo/texto';
import { Avatar, Boton, Pulsable, REBOTE } from '../ui/basicos';
import { confeti } from '../ui/confeti';
import { activarSonido, sonidoListo, tocar } from '../ui/fanfarria';
import { IcoCerrar, IcoSilencio, IcoSonido } from '../ui/iconos';
import { Logo } from '../ui/Logo';
import { noren } from '../nucleo/euskara';
import { di } from '../nucleo/idioma';

const NOMBRE_PASO = di(
  ['Apertura', 'Bronce', 'Plata', 'Oro', 'Premio', 'Castigo', 'Foto final'],
  ['Irekiera', 'Brontzea', 'Zilarra', 'Urrea', 'Saria', 'Zigorra', 'Argazkia'],
);
const REDOBLE: Partial<Record<(typeof PASOS)[number], number>> = { bronce: 1800, plata: 2200, oro: 3400 };

export function Ceremonia({ c, paso, tele, mandos, alSalir }: {
  c: TCeremonia; paso: number; tele?: boolean;
  mandos?: { ir: (paso: number) => void; terminar: () => void }; alSalir?: () => void;
}) {
  const [sonido, setSonido] = useState(() => !!tele && sonidoListo());
  const nombre = PASOS[Math.min(paso, PASOS.length - 1)];
  const suena = useRef(sonido);
  suena.current = sonido;
  const toque = (t: Parameters<typeof tocar>[0]) => { if (suena.current) tocar(t); };
  const enPodio = nombre === 'bronce' || nombre === 'plata' || nombre === 'oro';

  useEffect(() => { if (nombre === 'apertura') toque('apertura'); }, [nombre]);

  return (
    <motion.div className={`ceremonia ${tele ? 'tele' : ''}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
      <Focos />
      <AnimatePresence mode="wait">
        {nombre === 'apertura' && (
          <Escena key="apertura">
            <Logo dibujar tamano={tele ? '34vh' : 'min(52vw, 230px)'} fondo="#13244f" negro="#e6ecf8" />
            <motion.p className="sobre" style={{ marginTop: '1.2rem' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }}>{CONFIG.nombre}</motion.p>
            <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ ...REBOTE, delay: 1.8 }}>{di('Ceremonia de clausura', 'Itxiera-ekitaldia')}</motion.h1>
          </Escena>
        )}
        {(enPodio || nombre === 'final') && (
          <Escena key="podio">
            <Podio c={c} hasta={nombre === 'bronce' ? 1 : nombre === 'plata' ? 2 : 3} final={nombre === 'final'} espera={enPodio ? REDOBLE[nombre]! : 0} toque={toque} tele={tele} />
          </Escena>
        )}
        {nombre === 'premio' && <Sentencia key="premio" tipo="premio" v={c.premio} id={c.podio[0]} toque={toque} tele={tele} />}
        {nombre === 'castigo' && <Sentencia key="castigo" tipo="castigo" v={c.castigo} id={c.puestos.at(-1)!.atleta} toque={toque} tele={tele} />}
      </AnimatePresence>

      <div className="cer-arriba">
        {alSalir ? <Pulsable className="redondo noche" style={{ width: 42, height: 42 }} aria-label={di('Salir de la ceremonia', 'Irten zeremoniatik')} onClick={alSalir}><IcoCerrar /></Pulsable> : <span />}
        <Pulsable className="redondo noche" style={{ width: 42, height: 42 }} aria-label={sonido ? di('Quitar el sonido', 'Kendu soinua') : di('Poner la fanfarria', 'Jarri fanfarrea')} aria-pressed={sonido}
          onClick={async () => { if (sonido) { setSonido(false); return; } await activarSonido(); setSonido(true); suena.current = true; toque('puesto'); }}>{sonido ? <IcoSonido /> : <IcoSilencio />}</Pulsable>
      </div>
      {mandos && (
        <div className="cer-mandos">
          {paso > 0 && <Boton tono="noche" onClick={() => mandos.ir(paso - 1)}>{di('Atrás', 'Atzera')}</Boton>}
          {paso < PASOS.length - 1
            ? <Boton tono="oro" style={{ flex: 1, maxWidth: 320, minWidth: 0 }} onClick={() => mandos.ir(paso + 1)}>{di('Siguiente', 'Hurrengoa')}: {NOMBRE_PASO[paso + 1].toLowerCase()}</Boton>
            : <Boton tono="oro" style={{ flex: 1, maxWidth: 320, minWidth: 0 }} onClick={mandos.terminar}>{di('Apagar la llama', 'Itzali sugarra')}</Boton>}
        </div>
      )}
    </motion.div>
  );
}

const Escena = ({ children }: { children: ReactNode }) => (
  <motion.div className="cer-escena" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.35 }}>{children}</motion.div>
);

function Focos() {
  const quieto = useReducedMotion();
  return (
    <div className="focos" aria-hidden>
      {[-34, -12, 12, 34].map((a, i) => (
        <motion.i key={a} initial={{ rotate: a }} animate={quieto ? { rotate: a } : { rotate: [a - 7, a + 7] }} transition={{ duration: 3.2 + i * 0.5, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }} />
      ))}
    </div>
  );
}

/** Espera a que acabe el suspense y entonces revela. */
function useSuspense(clave: string, ms: number) {
  const [listo, setListo] = useState('');
  useEffect(() => { const t = setTimeout(() => setListo(clave), ms); return () => clearTimeout(t); }, [clave, ms]);
  return listo === clave;
}

function Podio({ c, hasta, final, espera, toque, tele }: { c: TCeremonia; hasta: number; final: boolean; espera: number; toque: (t: 'puesto' | 'oro' | 'redoble') => void; tele?: boolean }) {
  const { atleta } = useAlmacen();
  const listo = useSuspense(`${hasta}${final}`, espera) || final;
  const vistos = listo ? hasta : hasta - 1;
  const puesto = 4 - hasta;
  const ganador = atleta(c.podio[0]);

  useEffect(() => { if (!final) toque('redoble'); }, [hasta, final]);
  useEffect(() => {
    if (!listo) return;
    if (final) { confeti({ lluvia: true, cantidad: 160 }); return; }
    toque(hasta === 3 ? 'oro' : 'puesto');
    if (hasta < 3) { confeti({ x: hasta === 1 ? 0.8 : 0.2, y: 0.5, cantidad: 60 }); return; }
    const tandas = [0, 500, 1100, 1900].map((ms, i) => setTimeout(() => confeti(i % 2 ? { lluvia: true, cantidad: 130 } : { x: i ? 0.5 : 0.35, y: 0.55, cantidad: 140, fuerza: 1.3 }), ms));
    return () => tandas.forEach(clearTimeout);
  }, [listo, hasta, final]);

  const sitio = (p: 1 | 2 | 3) => {
    const id = c.podio[p - 1];
    const tipo: Medalla = (['oro', 'plata', 'bronce'] as const)[p - 1];
    const visible = vistos >= 4 - p;
    const t = (p === 1 ? 7 : 5.2) * (tele ? 1.1 : 0.86);
    return (
      <div className="sitio" key={p}>
        <AnimatePresence>
          {visible && (
            <motion.div key={id} initial={{ y: '-60vh', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.34, duration: 0.95, delay: final ? 0 : 0.28 }} style={{ display: 'grid', justifyItems: 'center', gap: '0.4rem', maxWidth: '100%' }}>
              <Avatar id={id} t={`${t}rem`} />
              <span className="nombre corta">{atleta(id).nombre}</span>
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div className={`bloque ${tipo} brilla`} initial={false} animate={{ scaleY: visible ? 1 : 0.06, opacity: visible ? 1 : 0.35 }} transition={{ type: 'spring', bounce: 0.22, duration: 0.8 }}>
          <motion.b animate={{ opacity: visible ? 1 : 0 }}>{p}</motion.b>
        </motion.div>
      </div>
    );
  };

  return (
    <>
      <div style={{ minHeight: '7rem', display: 'grid', alignContent: 'end', marginBottom: '1.4rem' }}>
        <AnimatePresence mode="wait">
          {final ? <motion.div key="f" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}><h1>{di('Esto ha sido todo, familia', 'Hau izan da dena, familia')}</h1><p className="sobre" style={{ margin: '0.5rem 0 0' }}>{di('Nos vemos en el próximo turrón.', 'Hurrengo turroian ikusiko dugu elkar.')}</p></motion.div>
            : !listo ? (
              <motion.div key={`s${hasta}`} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                <p className="sobre">{hasta === 3 ? di('Y el oro olímpico de las Navidades es para…', 'Eta Gabonetako urre olinpikoa, norentzat eta…') : di(`Medalla de ${hasta === 1 ? 'bronce' : 'plata'} para…`, `${hasta === 1 ? 'Brontzezko' : 'Zilarrezko'} domina, norentzat eta…`)}</p>
                <motion.h1 animate={{ opacity: [1, 0.35, 1] }} transition={{ duration: 0.9, repeat: Infinity }}>{hasta === 3 ? di('Redoble', 'Danbor-hotsa') : di(`Puesto ${puesto}`, `${puesto}. postua`)}</motion.h1>
              </motion.div>
            ) : (
              <motion.div key={`r${hasta}`} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', bounce: 0.45, duration: 0.7, delay: 0.25 }}>
                {hasta === 3 ? <><p className="sobre">{campeon(ganador)}</p><h1 style={{ color: '#ffd45c' }}>{di(`¡${ganador.nombre}!`, `${ganador.nombre}!`)}</h1></>
                  : <><p className="sobre">{MEDALLA[hasta === 1 ? 'bronce' : 'plata']}{di(', con', ':')} {plural(c.puestos.find((x) => x.atleta === c.podio[puesto - 1])!.puntos, 'punto', 'puntos', 'puntu')}</p><h1>{di(`¡${atleta(c.podio[puesto - 1]).nombre}!`, `${atleta(c.podio[puesto - 1]).nombre}!`)}</h1></>}
              </motion.div>
            )}
        </AnimatePresence>
      </div>
      <div className="podio">{sitio(2)}{sitio(1)}{sitio(3)}</div>
      {final && (
        <motion.ol className="cer-tabla" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.4rem 1.4rem', marginTop: '1.3rem', fontWeight: 650 }}>
          {c.puestos.map((x, i) => <li key={x.atleta}>{i + 1}. {atleta(x.atleta).nombre} <span style={{ color: '#b9c9ec' }}>{puntos(x.puntos)}</span></li>)}
        </motion.ol>
      )}
    </>
  );
}

function Sentencia({ tipo, v, id, toque, tele }: { tipo: 'premio' | 'castigo'; v: Veredicto | null; id: AtletaId; toque: (t: 'puesto' | 'fracaso' | 'redoble') => void; tele?: boolean }) {
  const { atleta } = useAlmacen();
  const a = atleta(id);
  const sorteo = v?.sorteo ?? [];
  const [giro, setGiro] = useState(0);
  const [fin, setFin] = useState(false);
  const premio = tipo === 'premio';

  // La ruleta va frenando hasta caer en la propuesta que ya salió elegida.
  useEffect(() => {
    toque('redoble');
    let t: ReturnType<typeof setTimeout>;
    let i = 0;
    const vueltas = sorteo.length ? 22 : 0;
    const acabar = () => {
      setFin(true);
      toque(premio ? 'puesto' : 'fracaso');
      if (premio) confeti({ y: 0.5, cantidad: 130 });
    };
    const girar = () => {
      if (i >= vueltas) { t = setTimeout(acabar, vueltas ? 500 : 2000); return; }
      i++;
      setGiro(i);
      t = setTimeout(girar, 70 + (i / vueltas) ** 3 * 430);
    };
    t = setTimeout(girar, 900);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line

  const n = sorteo.length;
  const elegido = v ? sorteo.indexOf(v.texto) : -1;
  const enRuleta = n ? sorteo[(((elegido + giro - 22) % n) + n) % n] : '';
  return (
    <motion.div className="cer-escena" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.35 }}>
      <motion.div initial={premio ? { scale: 0.4 } : { y: -140, rotate: -14 }} animate={premio ? { scale: 1 } : { y: 0, rotate: 0 }} transition={{ type: 'spring', bounce: 0.5, duration: 1 }} style={{ position: 'relative' }}>
        <Avatar id={id} t={tele ? '11rem' : '8.5rem'} />
        <span style={{ position: 'absolute', right: '-0.7rem', bottom: '-0.5rem', fontSize: tele ? '4rem' : '3.2rem', lineHeight: 1 }}>{premio ? '🏆' : '🏮'}</span>
      </motion.div>
      <p className="sobre" style={{ marginTop: '1.4rem' }}>{premio ? di(`El premio para ${a.nombre}`, `${noren(a.nombre)}tzako saria`) : di(`${g(a.trato, 'El último', 'La última', 'En el último lugar')}: ${a.nombre}. El castigo es…`, `Azkena: ${a.nombre}. Eta zigorra…`)}</p>
      <motion.div layout className={`veredicto ${fin ? (premio ? 'oro brilla' : 'rojo') : ''}`} style={{ position: 'relative' }}
        animate={fin ? { scale: [1, 1.1, 1] } : { scale: 1 }} transition={{ duration: 0.5 }}>
        {fin || !n ? (
          <motion.span key={fin ? 'fin' : 'nada'} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', bounce: 0.4, duration: 0.6 }}>
            {fin ? (v?.texto ?? (premio ? di('Nadie propuso nada: abrazo colectivo', 'Inork ez zuen ezer proposatu: besarkada denon artean') : di('Nadie propuso nada: se libra por esta vez', 'Inork ez zuen ezer proposatu: oraingoan libratu da'))) : '…'}
          </motion.span>
        ) : <motion.span key={giro} initial={{ y: 34, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.07 }}>{enRuleta}</motion.span>}
      </motion.div>
      <div style={{ minHeight: '3.2rem', marginTop: '1rem' }}>
        {fin && v ? <motion.p className="sobre" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}>
          {v.autor && di(`Idea de ${atleta(v.autor).nombre}, `, `${noren(atleta(v.autor).nombre)} ideia, `)}{v.votos ? di(`con ${plural(v.votos, 'voto', 'votos', '')}`, v.votos === 1 ? 'boto batekin' : `${v.votos} botorekin`) : di('sin votos', 'botorik gabe')}{n > 0 && di(', por sorteo', ', zozketaz')}</motion.p>
          : n > 0 && <p className="sobre">{di('Empate a votos: decide el azar', 'Botoetan berdinketa: zoriak erabakiko du')}</p>}
      </div>
    </motion.div>
  );
}
