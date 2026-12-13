export const IDS = ['a1', 'a2', 'a3', 'a4'] as const;
export type AtletaId = (typeof IDS)[number];
export type ColorAro = 'azul' | 'amarillo' | 'negro' | 'verde' | 'rojo';
export type Trato = 'm' | 'f' | 'n';

export interface Atleta {
  id: AtletaId;
  nombre: string;
  apodo: string;
  trato: Trato;
  color: ColorAro;
}

export type TipoPrueba = 'liguilla' | 'conjunta';
export type Marcador = 'goles' | 'sets' | 'puntos' | 'dinero' | 'ninguno';

export interface Prueba {
  id: string;
  nombre: string;
  emoji: string;
  descripcion: string;
  tipo: TipoPrueba;
  marcador: Marcador;
  orden: number;
  exentos: AtletaId[];
  comodines: AtletaId[];
  /** Momento en que el admin la cerró a mano (null si no). */
  cerradaEn: number | null;
  /** Si es una prueba de desempate, los atletas empatados. */
  desempate: AtletaId[] | null;
  creada: number;
}

interface ResultadoBase {
  id: string;
  prueba: string;
  autor: AtletaId;
  creado: number;
  editadoPor: AtletaId | null;
  editado: number | null;
}
export interface Duelo extends ResultadoBase {
  clase: 'duelo';
  jugadores: [AtletaId, AtletaId];
  marcador: [number, number] | null;
  ganador: AtletaId | 'tablas';
}
export interface Conjunta extends ResultadoBase {
  clase: 'conjunta';
  orden: AtletaId[];
  puntuacion: Partial<Record<AtletaId, number>> | null;
}
export type Resultado = Duelo | Conjunta;

export type Fase = 'juego' | 'votacion' | 'ceremonia' | 'fin';
export interface Sala {
  fase: Fase;
  configurada: boolean;
  /** Momento en que el admin aplicó la fecha límite (null si no). */
  cierre: number | null;
}

export interface Datos {
  sala: Sala;
  atletas: Atleta[];
  pruebas: Prueba[];
  resultados: Resultado[];
}

export type Medalla = 'oro' | 'plata' | 'bronce';
export type TipoPropuesta = 'premio' | 'castigo';

export interface Propuesta {
  id: string;
  tipo: TipoPropuesta;
  texto: string;
}

export interface Veredicto {
  texto: string;
  autor: AtletaId | null;
  votos: number;
  /** Textos que entran en el sorteo si hubo empate (vacío si no lo hubo). */
  sorteo: string[];
}
export interface Ceremonia {
  paso: number;
  podio: AtletaId[];
  puestos: { atleta: AtletaId; puesto: number; puntos: number }[];
  premio: Veredicto | null;
  castigo: Veredicto | null;
}
