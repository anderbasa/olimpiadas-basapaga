import { useState } from 'react';
import { motion } from 'motion/react';
import { proponer, votar } from '../datos/acciones';
import { useAlmacen, usePropuestas } from '../datos/almacen';
import { useMisVotos, useYo } from '../datos/sesion';
import { IDS, type Propuesta, type TipoPropuesta } from '../nucleo/tipos';
import { intentar } from '../ui/avisos';
import { Avatar, Boton, Pulsable, Seccion, Tarjeta, Vacio } from '../ui/basicos';
import { IcoOk } from '../ui/iconos';
import { Pantalla, useNav } from '../ui/navegacion';
import { di } from '../nucleo/idioma';

const INFO: Record<TipoPropuesta, { emoji: string; titulo: string; pregunta: string; ejemplo: string }> = {
  premio: { emoji: '🏆', titulo: di('Premio para quien gane', 'Irabazlearentzako saria'), pregunta: di('¿Qué se merece quien se lleve el oro?', 'Zer merezi du urrea eramaten duenak?'), ejemplo: di('Un mes sin fregar los platos', 'Hilabete bat ontzirik garbitu gabe') },
  castigo: { emoji: '🧹', titulo: di('Castigo para quien acabe en último lugar', 'Azken geratzen denarentzako zigorra'), pregunta: di('¿Qué le toca a quien quede en la cola?', 'Zer egin beharko du azkenak?'), ejemplo: di('Recoger el árbol cantando villancicos', 'Zuhaitza jasotzea gabon-kantak abestuz') },
};

/** Cuánto te falta por hacer: sirve para el globo rojo del menú. */
export function useTareasVotacion() {
  const { participacion, datos } = useAlmacen();
  const yo = useYo();
  if (!yo) return 0;
  const accion = datos.sala.fase === 'votacion' ? 'vota' : datos.sala.fase === 'juego' ? 'propone' : null;
  return accion ? 2 - participacion.filter((p) => p.atleta === yo && p.accion === accion).length : 0;
}

export function Votacion() {
  const { datos, codigo } = useAlmacen();
  const { fase } = datos.sala;
  const lista = usePropuestas(codigo, fase !== 'juego');
  return (
    <Pantalla titulo={di('Premio y castigo', 'Saria eta zigorra')} atras
      subtitulo={fase === 'juego' ? di('Propón en secreto. Cuando la organización abra la votación, saldrán todas sin firma.', 'Proposatu isilpean. Antolakuntzak bozketa irekitzen duenean, guztiak sinadurarik gabe agertuko dira.') : fase === 'votacion' ? di('Un voto por persona. La tuya no vale.', 'Pertsona bat, boto bat. Zeureari ezin diozu eman.') : di('La suerte está echada.', 'Zortea botata dago.')}>
      {(['premio', 'castigo'] as const).map((t) => <Bloque key={t} tipo={t} lista={lista.filter((p) => p.tipo === t)} />)}
    </Pantalla>
  );
}

function Participan({ tipo, accion }: { tipo: TipoPropuesta; accion: 'propone' | 'vota' }) {
  const { participacion, atleta } = useAlmacen();
  const hechos = new Set(participacion.filter((p) => p.tipo === tipo && p.accion === accion).map((p) => p.atleta));
  return (
    <div className="fila" style={{ justifyContent: 'space-between', marginTop: 16 }}>
      <span className="mini suave">{di(`${accion === 'propone' ? 'Han propuesto' : 'Han votado'} ${hechos.size} de 4`, `${accion === 'propone' ? 'Proposatu dutenak' : 'Bozkatu dutenak'}: ${hechos.size}/4`)}</span>
      <span style={{ display: 'flex', gap: 5 }}>
        {IDS.map((a) => <motion.span key={a} animate={{ opacity: hechos.has(a) ? 1 : 0.25, scale: hechos.has(a) ? 1 : 0.86 }} title={atleta(a).nombre}><Avatar id={a} t={30} /></motion.span>)}
      </span>
    </div>
  );
}

function Bloque({ tipo, lista }: { tipo: TipoPropuesta; lista: Propuesta[] }) {
  const { datos, codigo, participacion } = useAlmacen();
  const yo = useYo()!;
  const nav = useNav();
  const mis = useMisVotos(codigo, yo);
  const info = INFO[tipo];
  const { fase } = datos.sala;
  const hice = (accion: 'propone' | 'vota') => participacion.some((p) => p.atleta === yo && p.tipo === tipo && p.accion === accion);
  const propuse = hice('propone');
  const mia = propuse ? mis.propuse[tipo] : undefined;
  const voto = hice('vota') ? mis.vote[tipo] : undefined;

  return (
    <>
      <Seccion titulo={info.titulo} />
      {fase === 'juego' ? (
        <Tarjeta className="rellena">
          <div style={{ fontSize: '2.25rem', lineHeight: 1 }}>{info.emoji}</div>
          {mia ? <><p className="mini suave" style={{ marginTop: 10 }}>{di('Tu propuesta, que solo ves tú', 'Zure proposamena, zuk bakarrik ikusten duzuna')}</p><p style={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.02em' }}>{mia.texto}</p></>
            : <p style={{ fontSize: '1.125rem', fontWeight: 650, marginTop: 10 }}>{propuse ? di('Tu propuesta está a buen recaudo. La hiciste desde otro dispositivo.', 'Zure proposamena ondo gordeta dago. Beste gailu batetik egin zenuen.') : info.pregunta}</p>}
          {(!propuse || mia) && <Boton ancho tono={mia ? 'claro' : ''} style={{ marginTop: 16 }} onClick={() => nav.abrirHoja(tipo === 'premio' ? di('Propón un premio', 'Proposatu sari bat') : di('Propón un castigo', 'Proposatu zigor bat'), <FormPropuesta tipo={tipo} mia={mia} />)}>{mia ? di('Cambiarla', 'Aldatu') : di('Proponer', 'Proposatu')}</Boton>}
          <Participan tipo={tipo} accion="propone" />
        </Tarjeta>
      ) : (
        <Tarjeta className="rellena">
          {lista.length ? (
            <div className="elegir" role="radiogroup" aria-label={info.titulo}>
              {lista.map((p) => {
                const esMia = mia?.id === p.id;
                return (
                  <Pulsable key={p.id} role="radio" aria-checked={voto === p.id} disabled={esMia || fase !== 'votacion'} style={{ opacity: esMia ? 0.55 : 1, boxShadow: voto === p.id ? undefined : 'inset 0 0 0 1px var(--linea)' }}
                    onClick={() => intentar(() => votar(codigo, yo, tipo, p.id, !hice('vota')), voto ? di('Voto cambiado. Aquí no juzgamos.', 'Botoa aldatuta. Hemen ez dugu inor epaitzen.') : di('Voto secreto registrado.', 'Boto sekretua jasota.'))}>
                    <span className="crece" style={{ lineHeight: 1.25 }}>{p.texto}{esMia && <span className="mini suave" style={{ display: 'block', marginTop: 3 }}>{di('Es la tuya: no puedes votarla', 'Zeurea da: ezin diozu botorik eman')}</span>}</span>
                    <motion.span className="redondo" initial={false} animate={{ scale: voto === p.id ? 1 : 0 }} transition={{ type: 'spring', bounce: 0.5, duration: 0.4 }} style={{ background: 'var(--azul)', color: '#fff' }}><IcoOk /></motion.span>
                  </Pulsable>
                );
              })}
            </div>
          ) : <Vacio emoji={info.emoji} titulo={di('Nadie propuso nada', 'Inork ez zuen ezer proposatu')}>{di('Aquí no habrá votación.', 'Hemen ez da bozketarik izango.')}</Vacio>}
          <Participan tipo={tipo} accion="vota" />
        </Tarjeta>
      )}
    </>
  );
}

function FormPropuesta({ tipo, mia }: { tipo: TipoPropuesta; mia?: { id: string; texto: string } }) {
  const { codigo } = useAlmacen();
  const yo = useYo()!;
  const nav = useNav();
  const [texto, setTexto] = useState(mia?.texto ?? '');
  const [ocupado, setOcupado] = useState(false);
  return (
    <form className="pila" style={{ gap: 16 }} onSubmit={async (e) => {
      e.preventDefault();
      setOcupado(true);
      const ok = await intentar(() => proponer(codigo, yo, tipo, texto, mia?.id), di('Guardada bajo llave. Nadie sabrá que es tuya.', 'Giltzapean gordeta. Inork ez du jakingo zurea dela.'));
      setOcupado(false);
      if (ok) nav.cerrarHoja();
    }}>
      <label className="campo"><span>{INFO[tipo].pregunta}</span>
        <textarea rows={3} maxLength={140} value={texto} placeholder={INFO[tipo].ejemplo} onChange={(e) => setTexto(e.target.value)} />
      </label>
      <p className="mini suave" style={{ textAlign: 'right' }}>{140 - texto.length} {di('letras', 'letra')}</p>
      <Boton ancho type="submit" disabled={texto.trim().length < 3 || ocupado}>{ocupado ? di('Guardando…', 'Gordetzen…') : di('Guardar en secreto', 'Gorde isilpean')}</Boton>
    </form>
  );
}
