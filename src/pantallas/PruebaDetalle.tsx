import { useAlmacen } from '../datos/almacen';
import { puntos, UNIDAD } from '../nucleo/texto';
import { Avatar, Emoji, Medalla, Seccion, Tarjeta, Vacio, X2 } from '../ui/basicos';
import { Pantalla } from '../ui/navegacion';
import { EstadoPrueba, ListaPartidos, Especiales } from './Partidos';
import { di } from '../nucleo/idioma';

export function PruebaDetalle({ id }: { id: string }) {
  const { prueba, atleta } = useAlmacen();
  const pc = prueba(id);
  if (!pc) return <Pantalla titulo={di('Prueba', 'Proba')} atras><Vacio emoji="🫥" titulo={di('Esta prueba ya no existe', 'Proba hau ez dago jada')}>{di('La organización la ha retirado.', 'Antolakuntzak kendu egin du.')}</Vacio></Pantalla>;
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
            <p style={{ marginTop: 7 }}>{p.descripcion || (liguilla ? di('Todos contra todos, un partido por pareja.', 'Denak denen kontra, partida bat bikoteko.') : di('Una sola partida con todos a la vez.', 'Partida bakarra, denak batera.'))}</p>
          </div>
        </div>
        {pc.motivo === 'manual' && <p className="mini suave" style={{ marginTop: 12 }}>{di('La organización la cerró a mano. Lo que faltaba por jugar cuenta como derrota para los dos.', 'Antolakuntzak eskuz itxi zuen. Jokatzeko falta zena porrota da bientzat.')}</p>}
        {pc.motivo === 'fecha' && cerrada && <p className="mini suave" style={{ marginTop: 12 }}>{di('Se cerró al llegar Reyes. Lo que faltaba por jugar cuenta como derrota para los dos.', 'Errege eguna iristean itxi zen. Jokatzeko falta zena porrota da bientzat.')}</p>}
        {p.desempate && <p className="mini suave" style={{ marginTop: 12 }}>{di('Solo decide el orden entre los empatados: no reparte puntos ni medallas.', 'Berdinduta daudenen ordena bakarrik erabakitzen du: ez du punturik ez dominarik banatzen.')}</p>}
      </Tarjeta>
      <div style={{ height: 14 }} /><Especiales pc={pc} />

      {pc.clasificacion.length > 0 && (
        <>
          <Seccion titulo={cerrada ? di('Clasificación final', 'Azken sailkapena') : di('Clasificación provisional', 'Behin-behineko sailkapena')} />
          <Tarjeta i={1} style={{ padding: '8px 14px 4px' }}>
            <table className="tabla">
              <thead><tr><th>Atleta</th>
                {liguilla ? <><th title={di('Jugados', 'Jokatuak')}>J</th><th title={di('Ganados', 'Irabaziak')}>{di('G', 'I')}</th><th title={di('Empatados', 'Berdinduak')}>{di('E', 'B')}</th><th title={di('Perdidos', 'Galduak')}>{di('P', 'G')}</th>{conMarcador && <><th title={di('A favor y en contra', 'Alde eta kontra')}>+/−</th></>}<th>{di('Pts', 'Ptu')}</th></> : <th>{p.marcador === 'ninguno' ? '' : UNIDAD[p.marcador].nombre}</th>}
                {!p.desempate && <th>{di('Olímp.', 'Olinp.')}</th>}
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

      <Seccion titulo={liguilla ? di('Partidos', 'Partidak') : di('La partida', 'Partida')} />
      <Tarjeta i={2} className="sin-borde"><ListaPartidos pc={pc} /></Tarjeta>
    </Pantalla>
  );
}
