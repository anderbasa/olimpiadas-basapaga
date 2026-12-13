import type { PruebaCalculada } from './clasificacion';
import { CONFIG } from '../config';
import type { Atleta, AtletaId, Conjunta, Duelo, Resultado } from './tipos';
import { non, noren, nori, nork } from './euskara';
import { di } from './idioma';
import { lista, ordinal } from './texto';

/**
 * El comentarista oficial. Las frases se eligen por el identificador del resultado,
 * así que todos los móviles y la tele cantan lo mismo a la vez.
 * Comodines: {G} gana, {P} pierde, {m} marcador, {j} juego, {1}, {2} y {U} orden de llegada.
 * En euskera llevan su caso detrás: {G-k} Leok, {P-ri} Verari, {P-ren} Veraren, {j-n} xakean.
 */
const PALIZA = di([
  ['¡HISTÓRICO!', '{G} pasa por encima de {P} {m} en {j}. {P} pide el VAR, un abogado y la baja laboral.'],
  ['¡SIN PIEDAD!', '{m} en {j}. {G} no ha venido a hacer amigos y {P} no ha venido a jugar, por lo visto.'],
  ['¡ESCÁNDALO OLÍMPICO!', '{G} arrasa a {P} {m} en {j}. El comité estudia declararlo zona catastrófica.'],
  ['¡PALIZA DE LAS QUE SE CUENTAN!', '{G} {m} {P}. Esto sale en cada cena de Navidad hasta 2050.'],
  ['¡QUE ALGUIEN LLAME A UNA AMBULANCIA!', '{G} destroza a {P} {m} en {j}. La moral de {P} sigue en paradero desconocido.'],
], [
  ['HISTORIKOA!', '{G} {P-ren} gainetik pasatu da {j-n}: {m}. {P-k} VARa, abokatu bat eta lan-baja eskatu ditu.'],
  ['ERRUKIRIK GABE!', '{m} {j-n}. {G} ez da lagunak egitera etorri, eta {P}, antza, ez da jokatzera etorri.'],
  ['ESKANDALU OLINPIKOA!', '{G-k} {m} txikitu du {P} {j-n}. Batzordeak hondamendi-eremu izendatu nahi du egongela.'],
  ['HAU DA HAU JIPOIA!', '{G} {m} {P}. Hau Gabonetako afari guztietan kontatuko da 2050era arte.'],
  ['DEITU ANBULANTZIARI!', '{G-k} {m} xehatu du {P} {j-n}. {P-ren} moralaren arrastorik ez dago oraindik.'],
]);
const CLARA = di([
  ['¡VICTORIA!', '{G} tumba a {P} {m} en {j} y ya está practicando el saludo del podio.'],
  ['¡BOOM!', '{G} se impone a {P} {m} en {j}. {P} asegura que el sol le daba en los ojos. Era de noche.'],
  ['¡SEÑORAS Y SEÑORES!', '{G} gana a {P} {m} en {j}. El turrón de hoy sabe a gloria olímpica.'],
  ['¡SE ACABÓ LO QUE SE DABA!', '{G} despacha a {P} {m} en {j} sin despeinarse.'],
  ['¡PUNTOS QUE VALEN ORO!', '{G} supera a {P} {m} en {j}. {P} ya busca excusas en internet.'],
], [
  ['GARAIPENA!', '{G-k} {m} irabazi dio {P-ri} {j-n}, eta podiumeko agurra entseatzen ari da dagoeneko.'],
  ['BUM!', '{G} {m} nagusitu zaio {P-ri} {j-n}. {P-k} dio eguzkiak itsutu duela. Gaua zen.'],
  ['JAUN-ANDREOK!', '{G-k} {m} irabazi dio {P-ri} {j-n}. Gaurko turroiak loria olinpikoaren zaporea du.'],
  ['AKABO FESTA!', '{G-k} {m} menderatu du {P} {j-n}, izerdi tantarik bota gabe.'],
  ['URREA BALIO DUTEN PUNTUAK!', '{G-k} {m} gainditu du {P} {j-n}. {P} aitzakia bila dabil Interneten.'],
]);
const AJUSTADA = di([
  ['¡DE INFARTO!', '{G} gana a {P} {m} en {j} por los pelos. Se recomienda una tila a toda la grada.'],
  ['¡POR LA MÍNIMA!', '{G} {m} {P} en {j}. {P} exige la revancha, y con razón.'],
  ['¡AGÓNICO!', '{G} se lleva {j} ante {P} {m}. El sofá de la grada no sobrevivirá a otro partido así.'],
  ['¡QUÉ FINAL!', '{G} araña la victoria ante {P} {m} en {j}. Épica pura, con olor a polvorón.'],
], [
  ['INFARTUKOA!', '{G-k} {m} irabazi dio {P-ri} {j-n}, justu-justu. Harmaila osoari tila bat hartzea gomendatzen zaio.'],
  ['ESTU-ESTU!', '{G} {m} {P}, {j-n}. {P-k} errebantxa eskatu du, eta arrazoiz.'],
  ['AGONIKOA!', '{G-k} {m} irabazi dio {P-ri} {j-n}. Harmailako sofak ez du halako beste partidarik jasango.'],
  ['HAU AMAIERA!', '{G-k} {m} kendu dio garaipena {P-ri} {j-n}. Epika hutsa, polboroi-usainekoa.'],
]);
const SIN_MARCADOR = di([
  ['¡MOVIMIENTO MAESTRO!', '{G} derrota a {P} en {j}. {P} lleva diez minutos mirando el tablero en silencio.'],
  ['¡CEREBRO PRIVILEGIADO!', '{G} gana a {P} en {j}. Dicen que lo tenía calculado desde el desayuno.'],
  ['¡SENTENCIA!', '{G} acaba con {P} en {j}. Ni el grupo de WhatsApp de la familia se atreve a comentar.'],
  ['¡FIN DE LA PARTIDA!', '{G} vence a {P} en {j}. {P} pide que conste en acta que iba ganando.'],
], [
  ['MAISU-JOKALDIA!', '{G-k} irabazi dio {P-ri} {j-n}. {P-k} hamar minutu daramatza taulari isilik begira.'],
  ['BURU ARGIA!', '{G-k} irabazi dio {P-ri} {j-n}. Gosaritatik omen zeukan dena kalkulatuta.'],
  ['EPAIA EMANDA!', '{G-k} garbitu du {P} {j-n}. Familiako WhatsApp taldean ere ez da inor ezer esatera ausartzen.'],
  ['PARTIDA AMAITU DA!', '{G-k} garaitu du {P} {j-n}. {P-k} aktan jasotzeko eskatu du irabazten ari zela.'],
]);
const EMPATE = di([
  ['¡TABLAS!', '{G} y {P} firman la paz en {j} {m}. Aburrido para la grada, histórico para la diplomacia.'],
  ['¡REPARTO DE PUNTOS!', '{G} y {P} empatan {m} en {j}. Nadie gana, nadie friega.'],
  ['¡NI PA TI NI PA MÍ!', '{G} y {P} quedan en paz en {j} {m}. La ONU manda un telegrama de felicitación.'],
], [
  ['BERDINKETA!', '{G-k} eta {P-k} {m} berdindu dute {j-n}. Harmailarentzat aspergarria, diplomaziarentzat historikoa.'],
  ['PUNTUAK ERDIBANA!', '{G-k} eta {P-k} {m} berdindu dute {j-n}. Inork ez du irabazi, eta inork ez du ontzirik garbituko.'],
  ['EZ ZURETZAT, EZ NIRETZAT!', '{G} eta {P} bakean geratu dira {m} {j-n}. NBEk zorion-telegrama bidali du.'],
]);
const CONJUNTA = di([
  ['¡TENEMOS ORO!', '{1} conquista {j}. {2} roza la gloria y {U} ya está recogiendo las fichas.'],
  ['¡IMPERIO BASAPAGA!', '{1} manda en {j} por delante de {2}. A {U} se le ha visto negociando con el banco.'],
  ['¡PARTIDA PARA LA HISTORIA!', '{1} se corona en {j}. {U} cierra la clasificación con una dignidad discutible.'],
], [
  ['URREA DUGU!', '{1-k} irabazi du {j-n}. {2} loriaren atarian geratu da, eta {U} fitxak jasotzen ari da jada.'],
  ['BASAPAGA INPERIOA!', '{1} nagusi {j-n}, {2-ren} aurretik. {U} bankuarekin negoziatzen ikusi dute.'],
  ['HISTORIARAKO PARTIDA!', '{1-k} jantzi du koroa {j-n}. {U-k} duintasun zalantzagarriz itxi du sailkapena.'],
]);
const DESEMPATE = di([
  ['¡DESEMPATE RESUELTO!', '{G} deja sin argumentos a {P} en {j}. Aquí no hay medias tintas.'],
  ['¡A VIDA O MUERTE!', '{G} gana a {P} en el desempate de {j}. {P} impugnará el resultado en Nochevieja.'],
], [
  ['BERDINKETA HAUTSI DA!', '{G-k} argudiorik gabe utzi du {P} {j-n}. Hemen ez dago erdibiderik.'],
  ['BIZI ALA HIL!', '{G-k} irabazi dio {P-ri} desenpatean, {j-n}. {P-k} helegitea jarriko du Gabon zaharrean.'],
]);

const CASOS: Record<string, (n: string) => string> = { k: nork, ri: nori, ren: noren, n: non };

function semilla(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export interface Comentario { titular: string; texto: string }

export function comentar(r: Resultado, pc: PruebaCalculada | undefined, atletas: Atleta[]): Comentario {
  const nombre = (id: AtletaId) => atletas.find((a) => a.id === id)?.nombre ?? '¿?';
  const juego = pc?.prueba.nombre ?? di('la prueba', 'proba');
  const elegir = (banco: string[][], datos: Record<string, string>): Comentario => {
    const contenido = r.clase === 'duelo' ? `${r.marcador}${r.ganador}` : r.orden.join();
    const [titular, texto] = banco[semilla(r.id + contenido) % banco.length];
    return { titular, texto: texto.replace(/\{(\w)(?:-(\w+))?\}/g, (_, k, caso) => (caso ? CASOS[caso](datos[k]) : datos[k] ?? '')).replace(/ {2,}/g, ' ').replace(/ ([.,])/g, '$1') };
  };
  if (r.clase === 'conjunta') return comentarConjunta(r, nombre, juego, elegir);
  return comentarDuelo(r, pc, nombre, juego, elegir);
}

type Elegir = (banco: string[][], datos: Record<string, string>) => Comentario;

function comentarConjunta(r: Conjunta, nombre: (a: AtletaId) => string, j: string, elegir: Elegir) {
  return elegir(CONJUNTA, { '1': nombre(r.orden[0]), '2': nombre(r.orden[1]), U: nombre(r.orden.at(-1)!), j });
}

function comentarDuelo(d: Duelo, pc: PruebaCalculada | undefined, nombre: (a: AtletaId) => string, j: string, elegir: Elegir) {
  if (d.ganador === 'tablas') {
    return elegir(EMPATE, { G: nombre(d.jugadores[0]), P: nombre(d.jugadores[1]), m: d.marcador ? di(`a ${d.marcador[0]}`, d.marcador.join('-')) : '', j });
  }
  const i = d.jugadores.indexOf(d.ganador);
  const base = { G: nombre(d.ganador), P: nombre(d.jugadores[1 - i]), j };
  if (pc?.prueba.desempate) return elegir(DESEMPATE, { ...base, m: '' });
  if (!d.marcador) return elegir(SIN_MARCADOR, { ...base, m: '' });
  const [mio, suyo] = [d.marcador[i], d.marcador[1 - i]];
  const unidad = pc?.prueba.marcador ?? 'puntos';
  const dif = mio - suyo;
  const banco = unidad !== 'ninguno' && dif >= CONFIG.logros.paliza[unidad] ? PALIZA : dif <= (unidad === 'puntos' ? 2 : 1) ? AJUSTADA : CLARA;
  return elegir(banco, { ...base, m: `${mio}-${suyo}` });
}

/** Resumen corto, para listas y avisos. */
export function resumen(r: Resultado, atletas: Atleta[]): string {
  const nombre = (id: AtletaId) => atletas.find((a) => a.id === id)?.nombre ?? '¿?';
  if (r.clase === 'conjunta') return lista(r.orden.map((a, i) => `${ordinal(i + 1)} ${nombre(a)}`));
  const [x, y] = r.jugadores.map(nombre);
  if (r.marcador) return `${x} ${r.marcador[0]}-${r.marcador[1]} ${y}`;
  if (r.ganador === 'tablas') return di(`${x} y ${y}, tablas`, `${x} eta ${y}, berdinketa`);
  const [gana, pierde] = r.ganador === r.jugadores[0] ? [x, y] : [y, x];
  return di(`${gana} gana a ${pierde}`, `${nork(gana)} irabazi dio ${nori(pierde)}`);
}
