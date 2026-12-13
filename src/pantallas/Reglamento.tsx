import { CONFIG } from '../config';
import { diaYHora, lista, puntos } from '../nucleo/texto';
import { Medalla, Seccion, Tarjeta, X2 } from '../ui/basicos';
import { Pantalla } from '../ui/navegacion';
import { di } from '../nucleo/idioma';

const limite = diaYHora(Date.parse(CONFIG.fechaLimite));
const CRITERIO = { directo: di('el enfrentamiento directo', 'elkarren arteko emaitza'), diferencia: di('la diferencia de goles o puntos', 'gol edo puntuen aldea'), favor: di('los goles o puntos a favor', 'aldeko golak edo puntuak') };

export function Reglamento() {
  const { liguilla: l, puntosPorPuesto: p } = CONFIG;
  return (
    <Pantalla titulo={di('Reglamento', 'Araudia')} atras subtitulo={di('Para cuando empiecen las discusiones', 'Eztabaidak hasten direnerako')}>
      <Seccion titulo={di('Puntos olímpicos', 'Puntu olinpikoak')} />
      <Tarjeta className="rellena">
        <p>{di('Cada prueba reparte puntos según el puesto. Con ellos se ordena el ranking.', 'Proba bakoitzak puntuak banatzen ditu postuaren arabera. Haiekin osatzen da sailkapena.')}</p>
        <div className="cifras" style={{ marginTop: 14 }}>
          {p.map((n, i) => <div key={i}><b>{n}</b><span style={{ display: 'grid', justifyItems: 'center', gap: 4, marginTop: 4 }}><Medalla tipo={(['oro', 'plata', 'bronce', 'vacia'] as const)[i]} t={26}>{i + 1}</Medalla></span></div>)}
        </div>
        <p className="suave" style={{ marginTop: 14 }}>{di('Si dos comparten puesto, se reparten los puntos a partes iguales y los dos se llevan la medalla.', 'Bik postua partekatzen badute, puntuak erdibana banatuko dira, eta biek jasoko dute domina.')}</p>
      </Tarjeta>
      <Seccion titulo={di('Liguillas uno contra uno', 'Buruz buruko ligaxkak')} />
      <Tarjeta i={1} className="rellena pila">
        <p>{di(`Todos contra todos, un partido por pareja. Ganar vale ${l.victoria}, empatar ${l.empate} y perder ${l.derrota}.`, `Denak denen kontra, partida bat bikoteko. Irabazteak ${l.victoria} puntu balio ditu, berdintzeak ${l.empate} eta galtzeak ${l.derrota}.`)}</p>
        <p className="suave">{di(`A igualdad de puntos decide ${lista(CONFIG.desempates.map((d) => CRITERIO[d]))}, por ese orden.`, `Puntuetan berdinduta badaude, honek erabakitzen du, ordena honetan: ${lista(CONFIG.desempates.map((d) => CRITERIO[d]))}.`)}</p>
      </Tarjeta>
      <Seccion titulo={di('Partidas conjuntas', 'Denak batera jokatzekoak')} />
      <Tarjeta i={2} className="rellena"><p>{di('Una sola partida con todos a la vez. Cuenta el orden de llegada.', 'Partida bakarra, denak batera. Azken sailkapenak balio du.')}</p></Tarjeta>
      <Seccion titulo={di('Exentos y comodín', 'Libreak eta komodina')} />
      <Tarjeta i={3} className="rellena pila">
        <p>{di(<>Si alguien no sabe jugar a algo, la organización puede dejarle fuera de esa prueba. A cambio gana un comodín <X2 />.</>, <>Norbaitek jokoren batean ez badaki, antolakuntzak proba horretatik kanpo utz dezake. Trukean, <X2 /> komodina irabaziko du.</>)}</p>
        <p>{di(`El comodín multiplica por ${puntos(CONFIG.multiplicadorComodin)} sus puntos olímpicos en otra prueba. Solo los suyos; las medallas no cambian.`, `Komodinak bider ${puntos(CONFIG.multiplicadorComodin)} egiten ditu bere puntu olinpikoak beste proba batean. Bereak bakarrik; dominak ez dira aldatzen.`)}</p>
        <p className="suave">{di('Hay que colocarlo antes de jugar el primer partido de esa prueba. Uno por prueba como mucho, y si llega Reyes sin usarlo, se pierde.', 'Proba horretako lehen partida jokatu aurretik jarri behar da. Gehienez bat proba bakoitzeko, eta Errege eguna erabili gabe iristen bada, galdu egingo da.')}</p>
      </Tarjeta>
      <Seccion titulo={di('Fecha límite', 'Azken eguna')} />
      <Tarjeta i={4} className="rellena pila">
        <p>{di(`El ${limite}. Ni un minuto más.`, `${limite}. Minutu bat gehiago ere ez.`)}</p>
        <p className="suave">{di('Los uno contra uno sin jugar cuentan como derrota para los dos. Una prueba en la que nadie haya jugado nada queda anulada.', 'Jokatu gabeko buruz burukoak porrota dira bientzat. Inork jokatu ez duen proba baliogabe geratuko da.')}</p>
      </Tarjeta>
      <Seccion titulo={di('Empates al final', 'Berdinketak amaieran')} />
      <Tarjeta i={5} className="rellena"><p>{di('Si hay empate en el ranking, habrá prueba de desempate. Decide el orden, pero no da puntos ni medallas.', 'Sailkapenean berdinketa badago, desenpate-proba bat jokatuko da. Ordena erabakitzen du, baina ez du punturik ez dominarik ematen.')}</p></Tarjeta>
    </Pantalla>
  );
}
