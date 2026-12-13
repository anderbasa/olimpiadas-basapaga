import { useRef, useState, type CSSProperties } from 'react';
import { guardarAtleta } from '../datos/acciones';
import { useAlmacen } from '../datos/almacen';
import { IDS, type Atleta, type AtletaId, type ColorAro, type Trato } from '../nucleo/tipos';
import { avisar, intentar } from '../ui/avisos';
import { Boton, Foto, Pulsable, Segmentos } from '../ui/basicos';
import { IcoCamara, IcoOk } from '../ui/iconos';
import { useNav } from '../ui/navegacion';
import { di, idioma } from '../nucleo/idioma';

const COLORES: ColorAro[] = ['azul', 'amarillo', 'negro', 'rojo', 'verde'];
const COLOR: Record<ColorAro, string> = di(
  { azul: 'azul', amarillo: 'amarillo', negro: 'negro', rojo: 'rojo', verde: 'verde' },
  { azul: 'urdina', amarillo: 'horia', negro: 'beltza', rojo: 'gorria', verde: 'berdea' },
);
const LADO = 300;
const TOPE = 100_000;

export function FormAtleta({ id }: { id: AtletaId }) {
  const { datos, fotos, codigo } = useAlmacen();
  const nav = useNav();
  const existente = datos.atletas.find((a) => a.id === id);
  const ocupados = datos.atletas.filter((a) => a.id !== id).map((a) => a.color);
  const [a, setA] = useState<Atleta>(existente ?? { id, nombre: '', apodo: '', trato: di<Trato>('m', 'n'), color: COLORES.find((c) => !ocupados.includes(c))! });
  const [foto, setFoto] = useState<string>();
  const [original, setOriginal] = useState<HTMLImageElement>();
  const [guardando, setGuardando] = useState(false);
  const archivo = useRef<HTMLInputElement>(null);

  const elegir = async (f?: File) => {
    if (!f) return;
    const img = new Image();
    img.src = URL.createObjectURL(f);
    try { await img.decode(); setOriginal(img); } catch { avisar(di('No puedo abrir esa imagen. Prueba con otra foto.', 'Ezin dut irudi hori ireki. Saiatu beste argazki batekin.'), { icono: '🚫' }); }
  };

  if (original) return <Recortar img={original} color={a.color} alAcabar={(d) => { if (d) setFoto(d); URL.revokeObjectURL(original.src); setOriginal(undefined); }} />;
  return (
    <form className="pila" style={{ gap: 18 }} onSubmit={async (e) => {
      e.preventDefault();
      setGuardando(true);
      const ok = await intentar(() => guardarAtleta(codigo, a, foto));
      setGuardando(false);
      if (ok) nav.cerrarHoja();
    }}>
      <div style={{ textAlign: 'center' }}>
        <Pulsable aria-label={di('Elegir foto', 'Aukeratu argazkia')} onClick={() => archivo.current?.click()} style={{ position: 'relative' }}>
          <Foto nombre={a.nombre} color={a.color} foto={foto ?? fotos[id]} t={124} />
          <span className="redondo" style={{ position: 'absolute', right: -2, bottom: 2, width: 42, height: 42, background: 'var(--azul)', color: '#fff', boxShadow: '0 0 0 4px #f7f8fc' }}><IcoCamara /></span>
        </Pulsable>
        <input ref={archivo} type="file" accept="image/*" hidden onChange={(e) => { void elegir(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      <label className="campo"><span>{di('Nombre', 'Izena')}</span><input value={a.nombre} maxLength={14} autoComplete="off" onChange={(e) => setA({ ...a, nombre: e.target.value })} /></label>
      <label className="campo"><span>{di('Apodo de guerra', 'Gerrako ezizena')}</span><input value={a.apodo} maxLength={24} autoComplete="off" placeholder={di('El Martillo de Bilbao', 'Bilboko Mailua')} onChange={(e) => setA({ ...a, apodo: e.target.value })} /></label>
      <div className="campo"><span>{di('Su aro', 'Bere uztaia')}</span>
        <div className="colores" role="radiogroup" aria-label={di('Color', 'Kolorea')}>
          {COLORES.map((c) => <Pulsable key={c} hundir={0.85} role="radio" aria-checked={a.color === c} aria-label={COLOR[c]} className={`c-${c}`} disabled={ocupados.includes(c)} onClick={() => setA({ ...a, color: c })}>{a.color === c && <IcoOk />}</Pulsable>)}
        </div>
      </div>
      {/* En euskera sobra: no hay género. */}
      {idioma === 'es' && <div className="campo"><span>En los textos es…</span>
        <Segmentos<Trato> etiqueta="Trato en los textos" valor={a.trato} alCambiar={(trato) => setA({ ...a, trato })} opciones={[{ id: 'm', texto: 'Campeón' }, { id: 'f', texto: 'Campeona' }, { id: 'n', texto: 'Neutro' }]} />
      </div>}
      <Boton ancho type="submit" disabled={!a.nombre.trim() || guardando}>{guardando ? di('Guardando…', 'Gordetzen…') : di('Guardar atleta', 'Gorde atleta')}</Boton>
    </form>
  );
}

/** Encuadra la foto arrastrando y con zoom, y la comprime por debajo de 100 KB. */
function Recortar({ img, color, alAcabar }: { img: HTMLImageElement; color: ColorAro; alAcabar: (datos?: string) => void }) {
  const V = 270;
  const minimo = V / Math.min(img.naturalWidth, img.naturalHeight);
  const [zoom, setZoom] = useState(1);
  const [c, setC] = useState({ x: img.naturalWidth / 2, y: img.naturalHeight / 2 });
  const escala = minimo * zoom;
  const limitar = (p: typeof c, e = escala) => {
    const m = V / 2 / e;
    return { x: Math.min(img.naturalWidth - m, Math.max(m, p.x)), y: Math.min(img.naturalHeight - m, Math.max(m, p.y)) };
  };
  const agarre = useRef<{ x: number; y: number; c: typeof c } | null>(null);

  const acabar = () => {
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = LADO;
    const lado = V / escala;
    const ctx = lienzo.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, c.x - lado / 2, c.y - lado / 2, lado, lado, 0, 0, LADO, LADO);
    let calidad = 0.88;
    let datos = lienzo.toDataURL('image/jpeg', calidad);
    while (datos.length > TOPE && calidad > 0.3) datos = lienzo.toDataURL('image/jpeg', (calidad -= 0.1));
    alAcabar(datos);
  };

  return (
    <div className="pila" style={{ gap: 18, justifyItems: 'center' }}>
      <p className="suave">{di('Arrastra para encuadrar esa cara de medallista.', 'Arrastatu domina-irabazle aurpegi hori enkoadratzeko.')}</p>
      <div data-sin-arrastre className={`c-${color}`} style={{ width: V, height: V, borderRadius: '50%', overflow: 'hidden', position: 'relative', touchAction: 'none', cursor: 'grab', boxShadow: '0 0 0 5px #fff, 0 0 0 11px var(--aro)' } as CSSProperties}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); agarre.current = { x: e.clientX, y: e.clientY, c }; }}
        onPointerMove={(e) => { const g = agarre.current; if (g) setC(limitar({ x: g.c.x - (e.clientX - g.x) / escala, y: g.c.y - (e.clientY - g.y) / escala })); }}
        onPointerUp={() => { agarre.current = null; }} onPointerCancel={() => { agarre.current = null; }}>
        <img src={img.src} alt="" draggable={false} style={{ position: 'absolute', left: 0, top: 0, width: img.naturalWidth, height: img.naturalHeight, maxWidth: 'none', transformOrigin: '0 0', transform: `translate(${V / 2 - c.x * escala}px, ${V / 2 - c.y * escala}px) scale(${escala})` }} />
      </div>
      <label data-sin-arrastre style={{ width: '100%', padding: '8px 10px' }}><span className="sr">{di('Zoom', 'Zooma')}</span>
        <input type="range" min={1} max={4} step={0.01} value={zoom} style={{ width: '100%', accentColor: 'var(--azul)', height: 32 }} onChange={(e) => { const z = Number(e.target.value); setZoom(z); setC((p) => limitar(p, minimo * z)); }} />
      </label>
      <Boton ancho onClick={acabar}>{di('Usar esta foto', 'Erabili argazki hau')}</Boton>
      <Boton ancho tono="gris" onClick={() => alAcabar()}>{di('Cancelar', 'Utzi')}</Boton>
    </div>
  );
}

/** Las cuatro fichas, para la primera configuración y para la gestión. */
export function ListaAtletas() {
  const { datos, fotos } = useAlmacen();
  const nav = useNav();
  return (
    <div className="quien" style={{ margin: '0 auto' }}>
      {IDS.map((id, i) => {
        const a = datos.atletas.find((x) => x.id === id);
        return (
          <Pulsable key={id} onClick={() => nav.abrirHoja(a ? di('Editar atleta', 'Editatu atleta') : di(`Atleta ${i + 1}`, `${i + 1}. atleta`), <FormAtleta id={id} />)}>
            <Foto nombre={a?.nombre || `${i + 1}`} color={a?.color ?? COLORES[i]} foto={fotos[id]} t={84} />
            <span><b className="corta">{a?.nombre ?? di('Sin atleta', 'Atletarik ez')}</b><span className="mini suave corta" style={{ display: 'block' }}>{a ? (a.apodo ? `«${a.apodo}»` : di('Sin apodo', 'Ezizenik ez')) : di('Toca para añadir', 'Sakatu gehitzeko')}</span></span>
          </Pulsable>
        );
      })}
    </div>
  );
}
