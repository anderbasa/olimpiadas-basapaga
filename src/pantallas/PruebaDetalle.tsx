import { useAlmacen } from '../datos/almacen';
import { puntos, UNIDAD } from '../nucleo/texto';
import { Avatar, Emoji, Medalla, Seccion, Tarjeta, Vacio, X2 } from '../ui/basicos';
import { Pantalla } from '../ui/navegacion';
import { EstadoPrueba, ListaPartidos, Especiales } from './Partidos';

export function PruebaDetalle({ id }: { id: string }) {
  const { prueba, atleta } = useAlmacen();
  const pc = prueba(id);
  if (!pc) return <Pantalla titulo="Prueba" atras><Vacio emoji="🫥" titulo="Esta prueba ya no existe">La organización la ha retirado.</Vacio></Pantalla>;
  const { prueba: p } = pc;
  const liguilla = p.tipo === 'liguilla';
  const conMarcador = liguilla && p.marcador !== 'ninguno';
  const cerrada = pc.estado === 'cerrada';

  return (
    <Pantalla titulo={p.nombre} atras>
      <Tarjeta className="rellena">
        <div className="fila" style={{ alignItems: 'flex-start' }}>
          <Emoji t={60}>{p.emoji}</Emoji>
          <div className="crece">
            <EstadoPrueba pc={pc} />
            <p style={{ marginTop: 7 }}>{p.descripcion || (liguilla ? 'Todos contra todos, un partido por pareja.' : 'Una sola partida con todos a la vez.')}</p>
          </div>
        </div>
        {pc.motivo === 'manual' && <p className="mini suave" style={{ marginTop: 12 }}>La organización la cerró a mano. Lo que faltaba por jugar cuenta como derrota para los dos.</p>}
        {pc.motivo === 'fecha' && cerrada && <p className="mini suave" style={{ marginTop: 12 }}>Se cerró al llegar Reyes. Lo que faltaba por jugar cuenta como derrota para los dos.</p>}
        {p.desempate && <p className="mini suave" style={{ marginTop: 12 }}>Solo decide el orden entre los empatados: no reparte puntos ni medallas.</p>}
      </Tarjeta>
      <div style={{ height: 14 }} /><Especiales pc={pc} />

      {pc.clasificacion.length > 0 && (
        <>
          <Seccion titulo={cerrada ? 'Clasificación final' : 'Clasificación provisional'} />
          <Tarjeta i={1} style={{ padding: '8px 14px 4px' }}>
            <table className="tabla">
              <thead><tr><th>Atleta</th>
                {liguilla ? <><th title="Jugados">J</th><th title="Ganados">G</th><th title="Empatados">E</th><th title="Perdidos">P</th>{conMarcador && <><th title="A favor y en contra">+/−</th></>}<th>Pts</th></> : <th>{p.marcador === 'ninguno' ? '' : UNIDAD[p.marcador].nombre}</th>}
                {!p.desempate && <th>Olímpicos</th>}
              </tr></thead>
              <tbody>
                {pc.clasificacion.map((f) => (
                  <tr key={f.atleta}>
                    <td><span className="fila" style={{ gap: 8 }}>
                      {f.medalla ? <Medalla tipo={cerrada ? f.medalla : 'vacia'} t={25}>{f.puesto}</Medalla> : <Medalla tipo="vacia" t={25}>{f.puesto}</Medalla>}
                      <Avatar id={f.atleta} t={30} /><span className="corta" style={{ fontWeight: 650, maxWidth: liguilla ? '17vw' : '30vw' }}>{atleta(f.atleta).nombre}</span>
                    </span></td>
                    {liguilla ? <><td>{f.pj}</td><td>{f.g}</td><td>{f.e}</td><td>{f.p}</td>{conMarcador && <td>{f.dif > 0 ? `+${f.dif}` : f.dif}</td>}<td className="fuerte">{f.pts}</td></> : <td>{f.puntuacion === null ? '' : puntos(f.puntuacion)}</td>}
                    {!p.desempate && <td className="fuerte">{cerrada ? puntos(f.base + f.extra) : <span className="suave" style={{ fontWeight: 500 }}>{puntos(f.base + f.extra)}</span>}{p.comodines.includes(f.atleta) && <div><X2 /></div>}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </Tarjeta>
        </>
      )}

      <Seccion titulo={liguilla ? 'Partidos' : 'La partida'} />
      <Tarjeta i={2} className="sin-borde"><ListaPartidos pc={pc} /></Tarjeta>
    </Pantalla>
  );
}
