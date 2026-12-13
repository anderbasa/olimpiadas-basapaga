import { useState, type CSSProperties } from 'react';
import { useAlmacen } from '../datos/almacen';
import { ahora } from '../datos/reloj';
import { aFavorYEnContra, pruebaFavorita, rachaDestacada, rachas } from '../nucleo/estadisticas';
import { comodines } from '../nucleo/general';
import { LOGROS, type Logro } from '../nucleo/logros';
import { IDS, type AtletaId } from '../nucleo/tipos';
import { fechaRelativa, ordinal, plural, puntos, UNIDAD } from '../nucleo/texto';
import { Avatar, Contador, Emoji, Medalla, Pulsable, Seccion, Segmentos, Tarjeta, Vacio, X2 } from '../ui/basicos';
import { IcoSeguir } from '../ui/iconos';
import { Pantalla, useNav } from '../ui/navegacion';

let vistaRecordada: 'atletas' | 'logros' = 'atletas';
export function Atletas() {
  const [vista, setVista] = useState(vistaRecordada);
  const { logros } = useAlmacen();
  return (
    <Pantalla titulo={vista === 'atletas' ? 'Atletas' : 'Logros'}
      subtitulo={vista === 'atletas' ? 'La delegación Basapaga al completo' : `${LOGROS.filter((l) => logros.some((x) => x.logro === l.id)).length} de ${LOGROS.length} desbloqueados`}>
      <div style={{ marginBottom: 16 }}>
        <Segmentos etiqueta="Atletas o logros" valor={vista} alCambiar={(v) => { vistaRecordada = v; setVista(v); }} opciones={[{ id: 'atletas', texto: 'Atletas' }, { id: 'logros', texto: 'Logros' }]} />
      </div>
      {vista === 'atletas' ? <Delegacion /> : <Vitrina />}
    </Pantalla>
  );
}

function Delegacion() {
  const s = useAlmacen();
  const nav = useNav();
  return (
    <div className="pila" style={{ gap: 14 }}>
      {IDS.map((a, i) => {
        const at = s.atleta(a);
        const f = s.oficial.filas.find((x) => x.atleta === a)!;
        const racha = rachaDestacada(rachas(s.datos, a));
        const total = f.medallas.oro + f.medallas.plata + f.medallas.bronce;
        const { disponibles } = comodines(s.datos, a);
        return (
          <Tarjeta key={a} i={i} className={`c-${at.color}`} style={{ background: 'linear-gradient(120deg, #fff 45%, color-mix(in srgb, var(--aro) 13%, #fff))' } as CSSProperties}>
            <Pulsable hundir={0.98} style={{ width: '100%', padding: 18, display: 'flex', gap: 17, alignItems: 'center' }} onClick={(e) => nav.verAtleta(a, e.currentTarget)}>
              <Avatar id={a} t={92} vuela />
              <span className="crece">
                <b className="corta" style={{ display: 'block', fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.1 }}>{at.nombre}</b>
                {at.apodo && <span className="suave corta" style={{ display: 'block' }}>«{at.apodo}»</span>}
                <span style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 9 }}>
                  <span className="etiqueta">{f.puntos ? `${ordinal(f.puesto)} · ${puntos(f.puntos)} pts` : 'Sin puntos aún'}</span>
                  {total > 0 && <span className="etiqueta">{plural(total, 'medalla', 'medallas')}</span>}
                  {disponibles > 0 && <X2> sin usar</X2>}
                  {racha && <span className={`etiqueta ${racha.tipo === 'buena' ? 'verde' : 'rojo'}`}>{racha.emoji} {racha.tipo === 'buena' ? racha.texto : 'Racha negra'}</span>}
                </span>
              </span>
            </Pulsable>
          </Tarjeta>
        );
      })}
    </div>
  );
}

const Insignia = ({ l, si, t = 62 }: { l: Logro; si: boolean; t?: number }) => (
  <span className={`insignia c-${l.color} ${si ? 'brilla' : 'bloqueada'}`} style={{ '--t': `${t}px` } as CSSProperties}>{l.emoji}</span>
);

function DetalleLogro({ l }: { l: Logro }) {
  const { logros, atleta } = useAlmacen();
  const suyos = logros.filter((x) => x.logro === l.id);
  return (
    <div style={{ textAlign: 'center', paddingBottom: 8 }}>
      <Insignia l={l} si={suyos.length > 0} t={112} />
      <p style={{ fontSize: '1.125rem', margin: '16px 10px 20px' }}>{l.descripcion}</p>
      {suyos.length ? (
        <div className="carta lista" style={{ textAlign: 'left' }}>
          {suyos.map((x) => <div key={x.atleta} className="fila"><Avatar id={x.atleta} t={38} /><b className="crece corta">{atleta(x.atleta).nombre}</b><span className="mini suave">{fechaRelativa(x.cuando, ahora())}</span></div>)}
        </div>
      ) : <p className="suave">Nadie lo tiene todavía. Está esperando dueño.</p>}
    </div>
  );
}

function Vitrina() {
  const { logros } = useAlmacen();
  const nav = useNav();
  return (
    <div className="logros">
      {LOGROS.map((l, i) => {
        const suyos = logros.filter((x) => x.logro === l.id);
        return (
          <Tarjeta key={l.id} i={i}>
            <Pulsable className="logro" hundir={0.94} onClick={() => nav.abrirHoja(l.nombre, <DetalleLogro l={l} />)}>
              <Insignia l={l} si={suyos.length > 0} />
              <span style={{ color: suyos.length ? undefined : 'var(--tinta3)' }}>{l.nombre}</span>
              <span style={{ display: 'flex', minHeight: 24 }}>{suyos.map((x, k) => <span key={x.atleta} style={{ marginLeft: k ? -7 : 0 }}><Avatar id={x.atleta} t={24} /></span>)}</span>
            </Pulsable>
          </Tarjeta>
        );
      })}
    </div>
  );
}

export function Perfil({ id }: { id: AtletaId }) {
  const s = useAlmacen();
  const nav = useNav();
  const a = s.atleta(id);
  const f = s.oficial.filas.find((x) => x.atleta === id)!;
  const r = rachas(s.datos, id);
  const racha = rachaDestacada(r);
  const cs = comodines(s.datos, id);
  const favorita = pruebaFavorita(s.pruebas, id);
  const balance = aFavorYEnContra(s.datos, s.pruebas, id);
  const suyos = s.logros.filter((l) => l.atleta === id);
  const jugadas = s.pruebas.filter((p) => !p.prueba.desempate);

  return (
    <Pantalla titulo={a.nombre} atras oculto>
      <div className={`perfil-cabeza c-${a.color}`}>
        <div className="halo" />
        <span style={{ position: 'relative' }}><Avatar id={id} t={142} vuela /></span>
        <h1>{a.nombre}</h1>
        {a.apodo && <p className="apodo">«{a.apodo}»</p>}
      </div>

      <Tarjeta className="cifras" style={{ padding: '16px 4px', marginTop: 18 }}>
        <div><b>{f.puntos ? ordinal(f.puesto) : '–'}</b><span>ranking</span></div>
        <div><b><Contador valor={f.puntos} /></b><span>puntos</span></div>
        {(['oro', 'plata', 'bronce'] as const).map((m, i) => <div key={m}><b style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 5 }}><Medalla tipo={m} t={22} retraso={i * 0.3} />{f.medallas[m]}</b><span>{m}</span></div>)}
      </Tarjeta>

      {(cs.ganados.length > 0 || cs.usados.length > 0) && (
        <>
          <Seccion titulo="Comodines" />
          <Tarjeta i={1} className="rellena pila">
            <div className="fila"><X2 /><span className="crece">{cs.disponibles > 0 ? `Le ${cs.disponibles === 1 ? 'queda 1 comodín' : `quedan ${cs.disponibles} comodines`} por colocar` : 'Todos sus comodines están en juego'}</span></div>
            {cs.usados.map((p) => <div key={p.id} className="fila"><Emoji t={34}>{p.emoji}</Emoji><span className="crece">Puntos dobles en <b>{p.nombre}</b></span></div>)}
            <p className="mini suave">Por no jugar a: {cs.ganados.map((p) => p.nombre).join(', ')}.</p>
          </Tarjeta>
        </>
      )}

      <Seccion titulo="Rachas" />
      <Tarjeta i={2} className="rellena pila">
        {r.ultimos.length ? (
          <>
            <div className="fila"><span className="forma">{r.ultimos.map((x, i) => <i key={i} className={x} aria-label={x === 'V' ? 'Victoria' : x === 'E' ? 'Empate' : 'Derrota'}>{x}</i>)}</span>
              <span className="crece" style={{ fontWeight: 650, textAlign: 'right' }}>{racha ? `${racha.emoji} ${racha.texto}` : 'Sin racha ahora mismo'}</span></div>
            <div className="cifras" style={{ paddingTop: 4 }}>
              <div><b>{r.mejorVictorias}</b><span>victorias seguidas</span></div>
              <div><b>{r.mejorSinPerder}</b><span>sin perder</span></div>
              <div><b>{r.peorDerrotas}</b><span>peor racha negra</span></div>
            </div>
          </>
        ) : <p className="suave">Todavía no ha jugado ningún uno contra uno. Se reserva.</p>}
      </Tarjeta>

      <Seccion titulo="Logros"><span className="suave mini">{suyos.length} de {LOGROS.length}</span></Seccion>
      {suyos.length ? (
        <div className="logros">
          {suyos.map((x, i) => { const l = LOGROS.find((y) => y.id === x.logro)!; return (
            <Tarjeta key={l.id} i={i}><Pulsable className="logro" hundir={0.94} onClick={() => nav.abrirHoja(l.nombre, <DetalleLogro l={l} />)}><Insignia l={l} si />{l.nombre}</Pulsable></Tarjeta>
          ); })}
        </div>
      ) : <Tarjeta><Vacio emoji="🗄️" titulo="Vitrina impoluta">Limpia, brillante y vacía.</Vacio></Tarjeta>}

      <Seccion titulo="Números" />
      <Tarjeta i={3} className="lista">
        <div className="fila"><span className="crece suave">Prueba favorita</span><b>{favorita ? `${favorita.prueba.emoji} ${favorita.prueba.nombre}` : 'Por descubrir'}</b></div>
        {[...balance].map(([m, b]) => <div key={m} className="fila"><span className="crece suave">{UNIDAD[m].nombre} a favor y en contra</span><b className="num">{puntos(b.favor)} / {puntos(b.contra)}</b></div>)}
      </Tarjeta>

      <Seccion titulo="Pruebas" />
      <Tarjeta i={4} className="lista">
        {jugadas.map((pc) => {
          const suya = pc.clasificacion.find((x) => x.atleta === id);
          const exento = pc.prueba.exentos.includes(id);
          return (
            <Pulsable key={pc.prueba.id} hundir={0.98} className="opcion" onClick={() => nav.abrir({ tipo: 'prueba', id: pc.prueba.id })}>
              <Emoji>{pc.prueba.emoji}</Emoji>
              <span className="crece corta" style={{ fontWeight: 600 }}>{pc.prueba.nombre}</span>
              {pc.prueba.comodines.includes(id) && <X2 />}
              {exento ? <span className="etiqueta">Exento</span>
                : pc.estado === 'cerrada' && suya ? <><b className="num">{puntos(suya.base + suya.extra)} pts</b>{suya.medalla ? <Medalla tipo={suya.medalla} t={26}>{suya.puesto}</Medalla> : <Medalla tipo="vacia" t={26}>{suya.puesto}</Medalla>}</>
                  : pc.estado === 'anulada' ? <span className="etiqueta">Anulada</span>
                    : <span className="mini suave">{suya?.pj ? `${ordinal(suya.puesto)} provisional` : 'Por jugar'}</span>}
              <IcoSeguir />
            </Pulsable>
          );
        })}
      </Tarjeta>
    </Pantalla>
  );
}
