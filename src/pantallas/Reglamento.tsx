import { CONFIG } from '../config';
import { lista, puntos } from '../nucleo/texto';
import { Medalla, Seccion, Tarjeta, X2 } from '../ui/basicos';
import { Pantalla } from '../ui/navegacion';

const limite = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }).format(Date.parse(CONFIG.fechaLimite));
const CRITERIO = { directo: 'el enfrentamiento directo', diferencia: 'la diferencia de goles o puntos', favor: 'los goles o puntos a favor' };

export function Reglamento() {
  const { liguilla: l, puntosPorPuesto: p } = CONFIG;
  return (
    <Pantalla titulo="Reglamento" atras subtitulo="Para cuando empiecen las discusiones">
      <Seccion titulo="Puntos olímpicos" />
      <Tarjeta className="rellena">
        <p>Cada prueba reparte puntos según el puesto. Con ellos se ordena el ranking.</p>
        <div className="cifras" style={{ marginTop: 14 }}>
          {p.map((n, i) => <div key={i}><b>{n}</b><span style={{ display: 'grid', justifyItems: 'center', gap: 4, marginTop: 4 }}><Medalla tipo={(['oro', 'plata', 'bronce', 'vacia'] as const)[i]} t={26}>{i + 1}</Medalla></span></div>)}
        </div>
        <p className="suave" style={{ marginTop: 14 }}>Si dos comparten puesto, se reparten los puntos a partes iguales y los dos se llevan la medalla.</p>
      </Tarjeta>
      <Seccion titulo="Liguillas uno contra uno" />
      <Tarjeta i={1} className="rellena pila">
        <p>Todos contra todos, un partido por pareja. Ganar vale {l.victoria}, empatar {l.empate} y perder {l.derrota}.</p>
        <p className="suave">A igualdad de puntos decide {lista(CONFIG.desempates.map((d) => CRITERIO[d]))}, por ese orden.</p>
      </Tarjeta>
      <Seccion titulo="Partidas conjuntas" />
      <Tarjeta i={2} className="rellena"><p>Una sola partida con todos a la vez. Cuenta el orden de llegada.</p></Tarjeta>
      <Seccion titulo="Exentos y comodín" />
      <Tarjeta i={3} className="rellena pila">
        <p>Si alguien no sabe jugar a algo, la organización puede dejarle fuera de esa prueba. A cambio gana un comodín <X2 />.</p>
        <p>El comodín multiplica por {puntos(CONFIG.multiplicadorComodin)} sus puntos olímpicos en otra prueba. Solo los suyos; las medallas no cambian.</p>
        <p className="suave">Hay que colocarlo antes de jugar el primer partido de esa prueba. Uno por prueba como mucho, y si llega Reyes sin usarlo, se pierde.</p>
      </Tarjeta>
      <Seccion titulo="Fecha límite" />
      <Tarjeta i={4} className="rellena pila">
        <p>El {limite}. Ni un minuto más.</p>
        <p className="suave">Los uno contra uno sin jugar cuentan como derrota para los dos. Una prueba en la que nadie haya jugado nada queda anulada.</p>
      </Tarjeta>
      <Seccion titulo="Empates al final" />
      <Tarjeta i={5} className="rellena"><p>Si hay empate en el ranking, habrá prueba de desempate. Decide el orden, pero no da puntos ni medallas.</p></Tarjeta>
    </Pantalla>
  );
}
