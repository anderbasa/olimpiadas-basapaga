import { useState } from 'react';
import {
  abrirVotacion, alternarComodin, alternarExencion, aplicarFechaLimite, borrarPrueba, cerrarPrueba, crearDesempate, crearPrueba,
  editarPrueba, irAlPaso, lanzarCeremonia, reabrirOlimpiadas, reiniciar, type DatosPrueba,
} from '../datos/acciones';
import { useAlmacen } from '../datos/almacen';
import { plazo, useAhora } from '../datos/reloj';
import { CATALOGO, EMOJIS } from '../nucleo/catalogo';
import type { PruebaCalculada } from '../nucleo/clasificacion';
import { comodines, haJugado, impedimentoComodin } from '../nucleo/general';
import { IDS, type AtletaId, type Marcador, type TipoPrueba } from '../nucleo/tipos';
import { lista, UNIDAD } from '../nucleo/texto';
import { intentar } from '../ui/avisos';
import { Avatar, Boton, Emoji, Interruptor, Pulsable, Seccion, Segmentos, Tarjeta, X2 } from '../ui/basicos';
import { IcoCandado, IcoLapiz, IcoSeguir, IcoSuma } from '../ui/iconos';
import { Pantalla, useNav } from '../ui/navegacion';
import { ListaAtletas } from './FormAtleta';
import { EstadoPrueba } from './Partidos';
import { non, noren, norentzat } from '../nucleo/euskara';
import { di } from '../nucleo/idioma';

export function Gestion() {
  const s = useAlmacen();
  const nav = useNav();
  const { sala } = s.datos;
  const p = plazo(useAhora(5000));
  const normales = s.pruebas.filter((x) => !x.prueba.desempate);
  const desempates = s.pruebas.filter((x) => x.prueba.desempate);
  const enJuego = sala.fase === 'juego' || sala.fase === 'votacion';
  const faltan = s.situacion.abiertas.reduce((n, x) => n + x.total - x.jugados, 0);
  const sinColocar = IDS.reduce((n, a) => n + comodines(s.datos, a).disponibles, 0);

  return (
    <Pantalla titulo={di('Gestión', 'Kudeaketa')} atras subtitulo={di('El despacho del comité olímpico, o sea, tú', 'Batzorde olinpikoaren bulegoa; alegia, zurea')}>
      <SiguientePaso />

      <Seccion titulo={di('Pruebas', 'Probak')}>{enJuego && <button type="button" onClick={() => nav.abrirHoja(di('Añadir prueba', 'Gehitu proba'), <Catalogo />)}>{di('Añadir', 'Gehitu')}</button>}</Seccion>
      <Tarjeta i={1} className="lista">
        {normales.map((pc) => <FilaGestion key={pc.prueba.id} pc={pc} />)}
        {enJuego && (
          <Pulsable hundir={0.98} className="opcion" style={{ color: 'var(--azul)', fontWeight: 600 }} onClick={() => nav.abrirHoja(di('Añadir prueba', 'Gehitu proba'), <Catalogo />)}>
            <span className="emoji" style={{ background: 'rgba(10,111,214,.1)' }}><IcoSuma /></span>{di('Añadir prueba', 'Gehitu proba')}
          </Pulsable>
        )}
      </Tarjeta>

      {desempates.length > 0 && <><Seccion titulo={di('Desempates', 'Desenpateak')} /><Tarjeta className="lista">{desempates.map((pc) => <FilaGestion key={pc.prueba.id} pc={pc} />)}</Tarjeta></>}

      <Seccion titulo={di('Atletas', 'Atletak')} />
      <Tarjeta i={2} className="lista">
        <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrirHoja(di('Atletas', 'Atletak'), <ListaAtletas />)}><Emoji>🪪</Emoji><span className="crece">{di('Nombres, apodos y fotos', 'Izenak, ezizenak eta argazkiak')}</span><IcoSeguir /></Pulsable>
        <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrir({ tipo: 'exenciones' })}><Emoji>🃏</Emoji><span className="crece">{di('Exentos y comodines', 'Libreak eta komodinak')}</span>{sinColocar > 0 && <X2> {sinColocar} {di('sin poner', 'jartzeke')}</X2>}<IcoSeguir /></Pulsable>
      </Tarjeta>

      <Seccion titulo={di('Cierre y ceremonia', 'Itxiera eta zeremonia')} />
      <Tarjeta i={3} className="lista">
        <div className="fila">
          <Emoji t={34}>⏰</Emoji>
          <span className="crece"><b style={{ fontWeight: 600 }}>{di('Fecha límite', 'Azken eguna')}</b><span className="mini suave" style={{ display: 'block' }}>
            {sala.cierre ? di('Aplicada: lo no jugado cuenta como derrota o queda anulado.', 'Aplikatuta: jokatu gabekoa porrota da, edo baliogabe geratu da.') : p.terminado ? (faltan ? di('Ya ha pasado. Puedes cerrar lo que falta.', 'Igaro da. Falta dena itxi dezakezu.') : di('Ya ha pasado y no falta nada.', 'Igaro da, eta ez da ezer falta.')) : di('Se activa el 6 de enero, cuando acabe el plazo.', 'Urtarrilaren 6an aktibatuko da, epea amaitzean.')}</span></span>
          {enJuego && (sala.cierre
            ? <Boton chico tono="gris" onClick={() => intentar(() => aplicarFechaLimite(s.codigo, false), di('Olimpiadas reabiertas', 'Olinpiadak berriro irekita'))}>{di('Reabrir', 'Ireki berriro')}</Boton>
            : <Boton chico tono="claro" disabled={!p.terminado || !faltan} onClick={() => cerrarPorFecha(s, nav)}>{di('Cerrar', 'Itxi')}</Boton>)}
        </div>
        <div className="fila">
          <Emoji t={34}>🗳️</Emoji>
          <span className="crece"><b style={{ fontWeight: 600 }}>{di('Votación', 'Bozketa')}</b><span className="mini suave" style={{ display: 'block' }}>{sala.fase === 'juego' ? di('Se pueden enviar propuestas. Al abrirla, ya no.', 'Proposamenak bidal daitezke. Bozketa irekitzean, ez gehiago.') : sala.fase === 'votacion' ? di('Abierta: todos pueden votar.', 'Irekita: denek bozka dezakete.') : di('Cerrada.', 'Itxita.')}</span></span>
          {enJuego && <Interruptor aria-label={di('Abrir votación', 'Ireki bozketa')} activo={sala.fase === 'votacion'} onClick={() => intentar(() => abrirVotacion(s.codigo, sala.fase === 'juego'), sala.fase === 'juego' ? di('Votación abierta. ¡A las urnas!', 'Bozketa irekita. Denok bozkatzera!') : di('Votación cerrada', 'Bozketa itxita'))} />}
        </div>
        {!enJuego && <Pulsable hundir={0.98} className="opcion" onClick={async () => {
          if (await nav.confirmar({ titulo: di('¿Deshacer la ceremonia?', 'Zeremonia desegin?'), texto: di('Se borra el veredicto y vuelve la votación. Los resultados no se tocan.', 'Epaia ezabatu eta bozketa itzuliko da. Emaitzak ez dira ukituko.'), aceptar: di('Deshacer', 'Desegin'), peligro: true })) await intentar(() => reabrirOlimpiadas(s.codigo));
        }}><Emoji>↩️</Emoji><span className="crece">{di('Deshacer la ceremonia', 'Desegin zeremonia')}</span></Pulsable>}
      </Tarjeta>

      <Seccion titulo={di('Zona peligrosa', 'Eremu arriskutsua')} />
      <Tarjeta i={4} className="lista">
        <Pulsable hundir={0.98} className="opcion" onClick={async () => {
          if (await nav.confirmar({ titulo: di('¿Borrar todos los resultados?', 'Emaitza guztiak ezabatu?'), texto: di('Se borran resultados, desempates, propuestas y votos. Se quedan atletas, pruebas, exentos y comodines. No se puede deshacer.', 'Emaitzak, desenpateak, proposamenak eta botoak ezabatuko dira. Atletak, probak, libreak eta komodinak geratuko dira. Ezin da desegin.'), aceptar: di('Borrar resultados', 'Ezabatu emaitzak'), peligro: true })) await intentar(() => reiniciar(s.codigo, s.datos, 'resultados'), di('Marcadores a cero', 'Markagailuak zeroan'));
        }}><Emoji>🧽</Emoji><span className="crece" style={{ color: '#a90f24' }}>{di('Borrar resultados', 'Ezabatu emaitzak')}</span></Pulsable>
        <Pulsable hundir={0.98} className="opcion" onClick={async () => {
          if (await nav.confirmar({ titulo: di('¿Empezar de cero?', 'Hutsetik hasi?'), texto: di('Se borra todo: atletas, fotos, pruebas y resultados. El enlace sigue siendo el mismo. No se puede deshacer.', 'Dena ezabatuko da: atletak, argazkiak, probak eta emaitzak. Esteka bera izango da. Ezin da desegin.'), aceptar: di('Borrarlo todo', 'Ezabatu dena'), peligro: true })) await intentar(() => reiniciar(s.codigo, s.datos, 'todo'), di('Como recién estrenada', 'Estreinatu berri bezala'));
        }}><Emoji>💣</Emoji><span className="crece" style={{ color: '#a90f24' }}>{di('Empezar de cero', 'Hasi hutsetik')}</span></Pulsable>
      </Tarjeta>
    </Pantalla>
  );
}

type S = ReturnType<typeof useAlmacen>;
type N = ReturnType<typeof useNav>;
async function cerrarPorFecha(s: S, nav: N) {
  const anuladas = s.situacion.abiertas.filter((x) => !x.jugados).map((x) => x.prueba.nombre);
  const texto = di(
    `Los uno contra uno que falten serán derrota para los dos.${anuladas.length ? ` ${lista(anuladas)}: sin jugar, ${anuladas.length === 1 ? 'queda anulada' : 'quedan anuladas'}.` : ''}`,
    `Falta diren buruz burukoak porrota izango dira bientzat.${anuladas.length ? ` ${lista(anuladas)}: jokatu gabe, baliogabe ${anuladas.length === 1 ? 'geratuko da' : 'geratuko dira'}.` : ''}`,
  );
  if (await nav.confirmar({ titulo: di('¿Cerrar las olimpiadas?', 'Olinpiadak itxi?'), texto, aceptar: di('Cerrar', 'Itxi') })) await intentar(() => aplicarFechaLimite(s.codigo, true), di('Olimpiadas cerradas', 'Olinpiadak itxita'));
}

/** Dice en cada momento qué toca hacer. */
function SiguientePaso() {
  const s = useAlmacen();
  const nav = useNav();
  const [ocupado, setOcupado] = useState(false);
  const p = plazo(useAhora(5000));
  const { sala } = s.datos;
  const { abiertas, empatesPendientes, desempatesAbiertos, listaParaCeremonia } = s.situacion;
  const nombres = (g: AtletaId[]) => lista(g.map((a) => s.atleta(a).nombre));
  const votos = s.participacion.filter((x) => x.accion === 'vota').length;

  const paso = (() => {
    if (sala.fase === 'fin') return { emoji: '🏁', titulo: di('Olimpiadas terminadas', 'Olinpiadak amaituta'), texto: di('Descansa, que te lo has ganado.', 'Hartu atseden, irabazi duzu eta.') };
    if (sala.fase === 'ceremonia') return { emoji: '🎇', titulo: di('La ceremonia está en marcha', 'Zeremonia martxan da'), texto: di('Cualquier móvil y la tele la están viendo.', 'Mugikor guztietan eta telebistan ikusten ari da.'), boton: di('Empezarla otra vez', 'Hasi berriro'), accion: () => intentar(() => irAlPaso(s.codigo, 0)) };
    if (empatesPendientes.length) {
      const grupo = empatesPendientes[0];
      return { emoji: '⚔️', titulo: di(`Empate entre ${nombres(grupo)}`, `Berdinketa: ${nombres(grupo)}`), texto: di('Hace falta una prueba de desempate antes de la ceremonia. Elige el juego.', 'Desenpate-proba bat behar da zeremoniaren aurretik. Aukeratu jokoa.'), boton: di('Crear desempate', 'Sortu desenpatea'), accion: async () => nav.abrirHoja(di('Desempate', 'Desenpatea'), <Catalogo grupo={grupo} />) };
    }
    if (desempatesAbiertos.length) return { emoji: '⚔️', titulo: di('Desempate en juego', 'Desenpatea jokoan'), texto: di(`${nombres(desempatesAbiertos[0].prueba.desempate!)} se lo juegan a ${desempatesAbiertos[0].prueba.nombre}.`, `${nombres(desempatesAbiertos[0].prueba.desempate!)} lehian, ${non(desempatesAbiertos[0].prueba.nombre)}.`) };
    if (abiertas.length && p.terminado && !sala.cierre) return { emoji: '⏰', titulo: di('Se acabó el plazo', 'Epea amaitu da'), texto: di('Quedan partidos sin jugar. Ciérralos para poder repartir medallas.', 'Partidak geratu dira jokatzeke. Itxi itzazu dominak banatu ahal izateko.'), boton: di('Cerrar lo que falta', 'Itxi falta dena'), accion: () => cerrarPorFecha(s, nav) };
    if (listaParaCeremonia && sala.fase === 'juego') return { emoji: '🗳️', titulo: di('Todo jugado. Toca votar', 'Dena jokatuta. Bozkatzeko garaia'), texto: di('Abre la votación del premio y el castigo antes de la ceremonia.', 'Ireki sariaren eta zigorraren bozketa zeremoniaren aurretik.'), boton: di('Abrir votación', 'Ireki bozketa'), accion: () => intentar(() => abrirVotacion(s.codigo, true), di('Votación abierta. ¡A las urnas!', 'Bozketa irekita. Denok bozkatzera!')) };
    if (listaParaCeremonia) return {
      emoji: '🎆', titulo: di('Todo listo para la clausura', 'Dena prest itxierarako'), texto: votos < 8 ? di(`Han entrado ${votos} de 8 votos. Puedes esperar o lanzarla ya.`, `8 botoetatik ${votos} jaso dira. Itxaron dezakezu, edo orain hasi.`) : di('Han votado todos. Enciende la tele y reúne a la familia.', 'Denek bozkatu dute. Piztu telebista eta bildu familia.'), boton: di('Lanzar la ceremonia', 'Hasi zeremonia'), oro: true,
      accion: async () => {
        if (await nav.confirmar({ titulo: di('¿Lanzamos la ceremonia?', 'Zeremonia hasiko dugu?'), texto: di('Saldrá en todos los móviles y en la tele. A partir de ahora no se pueden tocar resultados ni votos.', 'Mugikor guztietan eta telebistan agertuko da. Hemendik aurrera ezin izango dira emaitzak ez botoak aldatu.'), aceptar: di('Que empiece', 'Has dadila') })) await intentar(() => lanzarCeremonia(s.codigo, s.oficial));
      },
    };
    const n = abiertas.reduce((x, y) => x + y.total - y.jugados, 0);
    return { emoji: '🏟️', titulo: di('Olimpiadas en juego', 'Olinpiadak martxan'), texto: s.pruebas.length ? (n === 1 ? di('Queda 1 partido por jugar.', 'Partida bat falta da jokatzeko.') : di(`Quedan ${n} partidos por jugar.`, `${n} partida falta dira jokatzeko.`)) : di('Añade la primera prueba para empezar.', 'Gehitu lehen proba hasteko.') };
  })();

  return (
    <Tarjeta className="rellena" style={{ background: 'linear-gradient(130deg, #fff 40%, #e4effb)' }}>
      <div className="fila" style={{ alignItems: 'flex-start' }}><Emoji>{paso.emoji}</Emoji><div className="crece"><h2 style={{ fontSize: '1.25rem', letterSpacing: '-0.02em' }}>{paso.titulo}</h2><p className="suave" style={{ marginTop: 4 }}>{paso.texto}</p></div></div>
      {'boton' in paso && paso.boton && <Boton ancho disabled={ocupado} tono={'oro' in paso ? 'oro' : ''} style={{ marginTop: 16 }} onClick={async () => { setOcupado(true); await paso.accion?.(); setOcupado(false); }}>{paso.boton}</Boton>}
    </Tarjeta>
  );
}

function FilaGestion({ pc }: { pc: PruebaCalculada }) {
  const nav = useNav();
  return (
    <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrirHoja(di('Editar prueba', 'Editatu proba'), <FormPrueba pc={pc} />)}>
      <Emoji>{pc.prueba.emoji}</Emoji><span className="crece corta" style={{ fontWeight: 600 }}>{pc.prueba.nombre}</span><EstadoPrueba pc={pc} />
      <span style={{ color: 'var(--tinta3)', display: 'grid' }}><IcoLapiz /></span>
    </Pulsable>
  );
}

function Catalogo({ grupo }: { grupo?: AtletaId[] }) {
  const s = useAlmacen();
  const nav = useNav();
  const [propia, setPropia] = useState<DatosPrueba | null>(null);
  const existentes = s.datos.pruebas.filter((p) => !p.desempate);
  const puestas = new Set(existentes.map((p) => p.nombre.toLowerCase()));
  // Para un desempate valen las de siempre; para añadir, solo las que faltan.
  const opciones: DatosPrueba[] = grupo ? [...existentes, ...CATALOGO.filter((c) => !puestas.has(c.nombre.toLowerCase()))] : CATALOGO.filter((c) => !puestas.has(c.nombre.toLowerCase()));
  if (propia) return <FormPrueba inicial={propia} grupo={grupo} />;
  return (
    <div className="pila" style={{ gap: 16 }}>
      {grupo && <p className="suave" style={{ padding: '0 4px' }}>{di(`Lo juegan ${lista(grupo.map((a) => s.atleta(a).nombre))}. No da puntos ni medallas: solo decide quién queda por delante.`, `Jokalariak: ${lista(grupo.map((a) => s.atleta(a).nombre))}. Ez du punturik ez dominarik ematen: nor geratzen den aurretik erabakitzen du, besterik ez.`)}</p>}
      <Boton ancho onClick={() => setPropia({ nombre: '', emoji: '⭐', descripcion: '', tipo: grupo?.length === 2 ? 'liguilla' : 'conjunta', marcador: 'ninguno' })}><IcoSuma /> {di('Crear una desde cero', 'Sortu bat hutsetik')}</Boton>
      <div className="carta lista">
        {opciones.map((c) => (
          <Pulsable key={c.nombre} hundir={0.98} className="opcion" onClick={() => setPropia({ nombre: c.nombre, emoji: c.emoji, descripcion: c.descripcion, tipo: c.tipo, marcador: c.marcador })}>
            <Emoji>{c.emoji}</Emoji><span className="crece"><b style={{ fontWeight: 600 }}>{c.nombre}</b><span className="mini suave" style={{ display: 'block' }}>{c.tipo === 'liguilla' ? di('Uno contra uno', 'Buruz buru') : di('Todos a la vez', 'Denak batera')}{c.marcador !== 'ninguno' && di(`, con ${UNIDAD[c.marcador].nombre.toLowerCase()}`, `, ${UNIDAD[c.marcador].nombre.toLowerCase()}`)}</span></span><IcoSeguir />
          </Pulsable>
        ))}
      </div>
      <Boton ancho tono="gris" onClick={nav.cerrarHoja}>{di('Cancelar', 'Utzi')}</Boton>
    </div>
  );
}

const MARCADORES: Record<TipoPrueba, Marcador[]> = { liguilla: ['goles', 'sets', 'puntos', 'ninguno'], conjunta: ['puntos', 'dinero', 'ninguno'] };

function FormPrueba({ pc, inicial, grupo }: { pc?: PruebaCalculada; inicial?: DatosPrueba; grupo?: AtletaId[] }) {
  const s = useAlmacen();
  const nav = useNav();
  const actual = pc ? s.prueba(pc.prueba.id) : undefined;
  const [d, setD] = useState<DatosPrueba>(() => {
    const x = pc?.prueba ?? inicial!;
    return { nombre: x.nombre, emoji: x.emoji, descripcion: x.descripcion, tipo: x.tipo, marcador: x.marcador };
  });
  const [ocupado, setOcupado] = useState(false);
  const jugada = !!actual?.jugados;
  const enJuego = s.datos.sala.fase === 'juego' || s.datos.sala.fase === 'votacion';
  const guardar = async () => {
    setOcupado(true);
    const limpio = { ...d, nombre: d.nombre.trim(), descripcion: d.descripcion.trim() };
    const ok = await intentar(() => (pc ? editarPrueba(s.codigo, s.datos, pc.prueba, limpio) : grupo ? crearDesempate(s.codigo, s.datos, limpio, grupo) : crearPrueba(s.codigo, s.datos, limpio)),
      pc ? di('Prueba guardada', 'Proba gordeta') : di(`${limpio.emoji} ${limpio.nombre} entra en el programa olímpico`, `${limpio.emoji} ${limpio.nombre} programa olinpikoan sartu da`));
    setOcupado(false);
    if (ok) nav.cerrarHoja();
  };
  return (
    <form className="pila" style={{ gap: 18 }} onSubmit={(e) => { e.preventDefault(); void guardar(); }}>
      <div className="fila"><Emoji t={54}>{d.emoji}</Emoji><label className="campo crece"><span className="sr">{di('Nombre', 'Izena')}</span><input value={d.nombre} maxLength={22} placeholder={di('Nombre de la prueba', 'Probaren izena')} onChange={(e) => setD({ ...d, nombre: e.target.value })} /></label></div>
      <div className="emojis" role="radiogroup" aria-label={di('Icono', 'Ikonoa')}>
        {EMOJIS.map((e) => <Pulsable key={e} hundir={0.8} role="radio" aria-checked={d.emoji === e} aria-label={e} onClick={() => setD({ ...d, emoji: e })}>{e}</Pulsable>)}
      </div>
      <label className="campo"><span>{di('Descripción', 'Deskribapena')}</span><textarea rows={2} maxLength={160} value={d.descripcion} placeholder={di('Normas de la casa, trampas permitidas…', 'Etxeko arauak, baimendutako tranpak…')} onChange={(e) => setD({ ...d, descripcion: e.target.value })} /></label>
      {jugada ? <p className="mini suave">{di('Ya hay resultados, así que el tipo y el marcador no se pueden cambiar.', 'Badaude emaitzak; beraz, mota eta markagailua ezin dira aldatu.')}</p> : (
        <>
          <div className="campo"><span>{di('Cómo se juega', 'Nola jokatzen da')}</span><Segmentos<TipoPrueba> etiqueta={di('Tipo', 'Mota')} valor={d.tipo} alCambiar={(tipo) => setD({ ...d, tipo, marcador: MARCADORES[tipo].includes(d.marcador) ? d.marcador : 'ninguno' })} opciones={[{ id: 'liguilla', texto: di('Uno contra uno', 'Buruz buru') }, { id: 'conjunta', texto: di('Todos a la vez', 'Denak batera') }]} />
            <p className="mini suave" style={{ padding: '2px 6px' }}>{d.tipo === 'liguilla' ? di('Se crean solos los partidos de todos contra todos.', 'Denak denen kontrako partidak berez sortuko dira.') : di('Una sola partida. Se apunta el orden de llegada.', 'Partida bakarra. Azken sailkapena apuntatzen da.')}</p></div>
          <div className="campo"><span>{di('Qué se apunta', 'Zer apuntatzen da')}</span><Segmentos<Marcador> etiqueta={di('Marcador', 'Markagailua')} valor={d.marcador} alCambiar={(marcador) => setD({ ...d, marcador })} opciones={MARCADORES[d.tipo].map((m) => ({ id: m, texto: m === 'ninguno' ? (d.tipo === 'liguilla' ? di('Quién gana', 'Irabazlea') : di('Solo orden', 'Ordena soilik')) : UNIDAD[m].nombre }))} /></div>
        </>
      )}
      <Boton ancho type="submit" disabled={!d.nombre.trim() || ocupado}>{ocupado ? di('Guardando…', 'Gordetzen…') : pc ? di('Guardar cambios', 'Gorde aldaketak') : grupo ? di('Crear desempate', 'Sortu desenpatea') : di('Añadir prueba', 'Gehitu proba')}</Boton>
      {pc && actual && enJuego && (
        <>
          {pc.prueba.cerradaEn
            ? <Boton ancho tono="gris" onClick={async () => { if (await intentar(() => cerrarPrueba(s.codigo, pc.prueba, false), di('Prueba reabierta', 'Proba berriro irekita'))) nav.cerrarHoja(); }}>{di('Reabrir la prueba', 'Ireki berriro proba')}</Boton>
            : actual.motivo !== 'completa' && !s.datos.sala.cierre && <Boton ancho tono="gris" onClick={async () => {
              const texto = actual.jugados ? di('Los partidos que faltan serán derrota para los dos.', 'Falta diren partidak porrota izango dira bientzat.') : di('No se ha jugado nada, así que quedará anulada y no contará para nadie.', 'Ez da ezer jokatu; beraz, baliogabe geratuko da, eta ez da inorentzat zenbatuko.');
              if (await nav.confirmar({ titulo: di(`¿Cerrar ${pc.prueba.nombre}?`, `${pc.prueba.nombre}: proba itxi?`), texto, aceptar: di('Cerrar la prueba', 'Itxi proba') }) && await intentar(() => cerrarPrueba(s.codigo, pc.prueba, true), di('Prueba cerrada', 'Proba itxita'))) nav.cerrarHoja();
            }}>{di('Cerrar la prueba ya', 'Itxi proba orain')}</Boton>}
          <Boton ancho tono="peligro" onClick={async () => {
            if (await nav.confirmar({ titulo: di(`¿Borrar ${pc.prueba.nombre}?`, `${pc.prueba.nombre}: proba ezabatu?`), texto: di('Se borra la prueba con todos sus resultados. No se puede deshacer.', 'Proba eta bere emaitza guztiak ezabatuko dira. Ezin da desegin.'), aceptar: di('Borrar prueba', 'Ezabatu proba'), peligro: true }) && await intentar(() => borrarPrueba(s.codigo, s.datos, pc.prueba), di('Prueba borrada', 'Proba ezabatuta'))) nav.cerrarHoja();
          }}>{di('Borrar prueba', 'Ezabatu proba')}</Boton>
        </>
      )}
    </form>
  );
}

export function Exenciones() {
  const s = useAlmacen();
  const pruebas = s.pruebas.filter((p) => !p.prueba.desempate);
  const enJuego = s.datos.sala.fase === 'juego' || s.datos.sala.fase === 'votacion';
  return (
    <Pantalla titulo={di('Exentos y comodines', 'Libreak eta komodinak')} atras subtitulo={di('Cada prueba que alguien se salta le da un ×2 para otra. Hay que ponerlo antes de que juegue en ella.', 'Norbaitek saltatzen duen proba bakoitzak ×2 bat ematen dio beste baterako. Proba horretan jokatu aurretik jarri behar da.')}>
      {IDS.map((a, i) => {
        const c = comodines(s.datos, a);
        return (
          <Tarjeta key={a} i={i} style={{ marginBottom: 16 }}>
            <div className="cabecera-prueba"><Avatar id={a} t={48} /><h3 className="crece corta">{s.atleta(a).nombre}</h3>
              {c.ganados.length > 0 && (c.disponibles > 0 ? <X2> {c.disponibles} {di('sin poner', 'jartzeke')}</X2> : <span className="etiqueta verde">{di('×2 colocado', '×2 jarrita')}</span>)}</div>
            <div className="mini suave" style={{ textAlign: 'right', padding: '0 18px 8px', fontWeight: 600 }}>{di('Exento', 'Libre')}</div>
            <div className="lista" style={{ borderTop: '0.5px solid var(--linea)' }}>
              {pruebas.map(({ prueba: p }) => {
                const exento = p.exentos.includes(a);
                const puesto = p.comodines.includes(a);
                const jugado = haJugado(s.datos, p.id, a);
                const pega = impedimentoComodin(s.datos, p, a);
                const bloqueadaExencion = !enJuego || (!exento && (jugado || puesto)) || !!p.cerradaEn || !!s.datos.sala.cierre || (p.tipo === 'conjunta' && s.datos.resultados.some((r) => r.prueba === p.id));
                return (
                  <div key={p.id} className="fila" data-prueba={p.nombre} data-atleta={a}>
                    <span style={{ fontSize: '1.25rem' }}>{p.emoji}</span>
                    <span className="crece"><span style={{ display: 'block', fontWeight: 600 }}>{p.nombre}</span>
                      {jugado && <span className="mini suave" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><IcoCandado />{di('Ya ha jugado', 'Jokatu du jada')}</span>}</span>
                    {(puesto || (!exento && c.disponibles > 0)) && (
                      <Pulsable aria-pressed={puesto} aria-label={di(`Comodín de ${s.atleta(a).nombre} en ${p.nombre}`, `${noren(s.atleta(a).nombre)} komodina: ${p.nombre}`)} disabled={!enJuego || jugado || (!puesto && !!pega)} onClick={() => intentar(() => alternarComodin(s.codigo, s.datos, p, a), puesto ? di('Comodín retirado', 'Komodina kenduta') : di(`×2 para ${s.atleta(a).nombre} en ${p.nombre}`, `×2 ${norentzat(s.atleta(a).nombre)} ${non(p.nombre)}`))}
                        className={puesto ? 'x2' : 'etiqueta azul'} style={{ height: 34, borderRadius: 12, padding: '0 12px', fontSize: '.875rem', opacity: !puesto && pega ? 0.35 : 1 }}>{puesto ? di('Lleva ×2', '×2 jarrita') : di('Poner ×2', 'Jarri ×2')}</Pulsable>
                    )}
                    <Interruptor aria-label={di(`${s.atleta(a).nombre} exento en ${p.nombre}`, `${s.atleta(a).nombre} libre: ${p.nombre}`)} activo={exento} disabled={bloqueadaExencion} onClick={() => intentar(() => alternarExencion(s.codigo, s.datos, p, a))} />
                  </div>
                );
              })}
            </div>
          </Tarjeta>
        );
      })}
    </Pantalla>
  );
}
