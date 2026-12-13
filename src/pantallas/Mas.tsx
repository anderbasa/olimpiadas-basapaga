import { useEffect, useState } from 'react';
import { entrarComoAdmin, prepararAdmin, salirDeAdmin, useAdmin } from '../datos/admin';
import { useAlmacen } from '../datos/almacen';
import { instalada } from '../datos/entorno';
import { enlaceMovil, enlaceTv, guardarYo, useYo } from '../datos/sesion';
import { CONFIG } from '../config';
import { avisar, intentar } from '../ui/avisos';
import { Avatar, Boton, Emoji, Pulsable, Seccion, Segmentos, Tarjeta } from '../ui/basicos';
import { IcoSeguir } from '../ui/iconos';
import { Pantalla, useNav } from '../ui/navegacion';
import { useTareasVotacion } from './Votacion';
import { cambiarIdioma, di, idioma } from '../nucleo/idioma';

interface EventoInstalar extends Event { prompt: () => Promise<void> }
let instalador: EventoInstalar | null = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalador = e as EventoInstalar; });

export async function copiar(texto: string, hecho: string) {
  try { await navigator.clipboard.writeText(texto); avisar(hecho, { icono: '📋' }); } catch { avisar(texto, { dura: 12000, icono: '📋' }); }
}
export async function compartir(texto: string, url: string) {
  if (navigator.share) { try { await navigator.share({ text: texto, url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  await copiar(url, di('Enlace copiado', 'Esteka kopiatuta'));
}

export function Mas({ verIntro, verCeremonia }: { verIntro: () => void; verCeremonia: () => void }) {
  const s = useAlmacen();
  const nav = useNav();
  const yo = useYo();
  const { estado, esAdmin } = useAdmin();
  const tareas = useTareasVotacion();
  const { fase } = s.datos.sala;
  return (
    <Pantalla titulo={di('Más', 'Gehiago')}>
      {yo && (
        <Tarjeta>
          <div className="fila" style={{ padding: 16 }}>
            <Avatar id={yo} t={58} /><span className="crece"><b className="corta" style={{ display: 'block', fontSize: '1.1875rem', letterSpacing: '-.02em' }}>{s.atleta(yo).nombre}</b><span className="mini suave">{esAdmin ? di('Atleta y organización', 'Atleta eta antolatzailea') : di('Este móvil es tuyo', 'Mugikor hau zurea da')}</span></span>
          </div>
        </Tarjeta>
      )}

      {esAdmin && (
        <Tarjeta i={1} className="lista" style={{ marginTop: 16 }}>
          <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrir({ tipo: 'gestion' })}><Emoji>🎛️</Emoji><span className="crece" style={{ fontWeight: 650 }}>{di('Gestión', 'Kudeaketa')}</span><span className="etiqueta azul">{di('Solo tú', 'Zuk bakarrik')}</span><IcoSeguir /></Pulsable>
        </Tarjeta>
      )}

      <Tarjeta i={2} className="lista" style={{ marginTop: 16 }}>
        <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrir({ tipo: 'votacion' })}><Emoji>🗳️</Emoji><span className="crece">{di('Premio y castigo', 'Saria eta zigorra')}</span>{tareas > 0 && <span className="globo en-fila">{tareas}</span>}<IcoSeguir /></Pulsable>
        <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrir({ tipo: 'reglamento' })}><Emoji>📖</Emoji><span className="crece">{di('Reglamento', 'Araudia')}</span><IcoSeguir /></Pulsable>
        {(fase === 'fin' || fase === 'ceremonia') && <Pulsable hundir={0.98} className="opcion" onClick={verCeremonia}><Emoji>🎆</Emoji><span className="crece">{fase === 'fin' ? di('Revivir la ceremonia', 'Bizi berriro zeremonia') : di('Ver la ceremonia', 'Ikusi zeremonia')}</span><IcoSeguir /></Pulsable>}
        <Pulsable hundir={0.98} className="opcion" onClick={verIntro}><Emoji>🎬</Emoji><span className="crece">{di('Ver la intro otra vez', 'Ikusi berriro sarrera')}</span><IcoSeguir /></Pulsable>
      </Tarjeta>

      <Seccion titulo={di('Idioma', 'Hizkuntza')} />
      <Segmentos etiqueta={di('Idioma', 'Hizkuntza')} valor={idioma} alCambiar={cambiarIdioma} opciones={[{ id: 'eu', texto: 'Euskara' }, { id: 'es', texto: 'Castellano' }]} />

      <Seccion titulo={di('Compartir', 'Partekatu')} />
      <Tarjeta i={3} className="lista">
        <Pulsable hundir={0.98} className="opcion" onClick={() => compartir(di(`Estás dentro de las ${CONFIG.nombre}. Ábrelo en tu móvil:`, `${CONFIG.nombre}: barruan zaude! Ireki zure mugikorrean:`), enlaceMovil(s.codigo))}><Emoji>💌</Emoji><span className="crece">{di('Invitar a la familia', 'Gonbidatu familia')}<span className="mini suave" style={{ display: 'block' }}>{di('El enlace lleva el código secreto', 'Estekak kode sekretua darama')}</span></span><IcoSeguir /></Pulsable>
        <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrirHoja(di('Modo TV', 'Telebista modua'), <ModoTv url={enlaceTv(s.codigo)} />)}><Emoji>📺</Emoji><span className="crece">{di('Modo TV', 'Telebista modua')}</span><IcoSeguir /></Pulsable>
        {!instalada() && <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrirHoja(di('Instalar la app', 'Instalatu aplikazioa'), <Instalar />)}><Emoji>📲</Emoji><span className="crece">{di('Instalar en la pantalla de inicio', 'Instalatu hasierako pantailan')}</span><IcoSeguir /></Pulsable>}
      </Tarjeta>

      <div style={{ textAlign: 'center', marginTop: 26, display: 'grid', gap: 6, justifyItems: 'center' }}>
        {esAdmin ? <Boton chico tono="gris" onClick={() => intentar(salirDeAdmin)}>{di('Salir de la organización', 'Irten antolakuntzatik')}</Boton>
          : <Boton chico tono="gris" disabled={estado.tipo === 'comprobando'} onPointerDown={prepararAdmin} onClick={entrar}>{estado.tipo === 'comprobando' ? di('Comprobando…', 'Egiaztatzen…') : di('Soy de la organización', 'Antolatzailea naiz')}</Boton>}
        {estado.tipo === 'intruso' && <Intruso uid={estado.uid} />}
        {yo && <button type="button" className="suave mini" style={{ padding: 10 }} onClick={async () => { if (await nav.confirmar({ titulo: di('¿Cambiar de atleta?', 'Atletaz aldatu?'), texto: di('Los resultados que apuntes llevarán el nombre de quien elijas.', 'Apuntatzen dituzun emaitzek aukeratzen duzunaren izena eramango dute.'), aceptar: di('Cambiar', 'Aldatu') })) guardarYo(null); }}>{di(`¿No eres ${s.atleta(yo).nombre}?`, `Ez zara ${s.atleta(yo).nombre}?`)}</button>}
        <p className="mini suave" style={{ marginTop: 4 }}>{CONFIG.nombre}, {CONFIG.edicion}</p>
      </div>
    </Pantalla>
  );
}

export async function entrar() {
  try { await entrarComoAdmin(); } catch (e) {
    const c = (e as { code?: string }).code ?? '';
    if (c.includes('popup-closed') || c.includes('cancelled-popup')) return;
    avisar(c.includes('popup-blocked') ? di('El navegador ha bloqueado la ventana de Google. Toca el botón otra vez.', 'Nabigatzaileak Googleren leihoa blokeatu du. Sakatu botoia berriro.')
      : c.includes('unauthorized-domain') ? di('Falta autorizar este dominio en Firebase Authentication.', 'Domeinu hau baimentzea falta da Firebase Authentication-en.')
        : di('No se ha podido entrar. Prueba desde Safari, Chrome o el ordenador.', 'Ezin izan da sartu. Saiatu Safaritik, Chrometik edo ordenagailutik.'), { icono: '🚫', dura: 7000 });
    console.error(e);
  }
}

export function Intruso({ uid }: { uid: string }) {
  return (
    <div className="carta rellena" style={{ textAlign: 'left', maxWidth: 360 }}>
      <b>{di('Esta cuenta no es la de la organización', 'Kontu hau ez da antolakuntzarena')}</b>
      <p className="mini suave" style={{ margin: '6px 0 10px' }}>{di('Si eres tú quien manda, copia tu identificador y pégalo en las reglas de Firestore.', 'Agintzen duena zu bazara, kopiatu zure identifikatzailea eta itsatsi Firestoreren arauetan.')}</p>
      <code style={{ display: 'block', fontSize: '.8125rem', background: 'var(--hundido)', padding: '9px 12px', borderRadius: 10, overflowWrap: 'anywhere', userSelect: 'all' }}>{uid}</code>
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><Boton chico tono="claro" onClick={() => copiar(uid, di('Identificador copiado', 'Identifikatzailea kopiatuta'))}>{di('Copiar', 'Kopiatu')}</Boton><Boton chico tono="gris" onClick={() => intentar(salirDeAdmin)}>{di('Salir', 'Irten')}</Boton></div>
    </div>
  );
}

function ModoTv({ url }: { url: string }) {
  return (
    <div className="pila" style={{ gap: 16 }}>
      <p>{di('Abre este enlace en el ordenador conectado a la tele y pulsa F11 para ponerlo a pantalla completa. Cambia solo de pantalla y salta en cuanto alguien apunta un resultado.', 'Ireki esteka hau telebistara konektatutako ordenagailuan, eta sakatu F11 pantaila osoan jartzeko. Berez aldatzen da pantailaz, eta jauzi egiten du norbaitek emaitza bat apuntatu bezain laster.')}</p>
      <code className="carta rellena" style={{ overflowWrap: 'anywhere', fontSize: '.875rem', userSelect: 'all' }}>{url}</code>
      <Boton ancho onClick={() => compartir(di('Modo TV de las olimpiadas:', 'Olinpiadak telebistan:'), url)}>{di('Compartir enlace', 'Partekatu esteka')}</Boton>
      <Boton ancho tono="claro" onClick={() => window.open(url, '_blank')}>{di('Abrir aquí', 'Ireki hemen')}</Boton>
    </div>
  );
}

function Instalar() {
  const [listo, setListo] = useState(!!instalador);
  useEffect(() => { const f = () => setListo(true); addEventListener('beforeinstallprompt', f); return () => removeEventListener('beforeinstallprompt', f); }, []);
  const pasos = 'standalone' in navigator
    ? [di('Abre esta página en Safari.', 'Ireki orri hau Safarin.'), di('Toca el botón de compartir.', 'Sakatu partekatzeko botoia.'), di('Elige «Añadir a pantalla de inicio».', 'Aukeratu «Añadir a pantalla de inicio».'), di('Toca «Añadir».', 'Sakatu «Añadir».')]
    : [di('Abre el menú del navegador.', 'Ireki nabigatzailearen menua.'), di('Elige «Instalar aplicación» o «Añadir a pantalla de inicio».', 'Aukeratu «Instalar aplicación» edo «Añadir a pantalla de inicio».'), di('Confirma.', 'Berretsi.')];
  return (
    <div className="pila" style={{ gap: 16 }}>
      {listo && instalador ? <><p>{di('Se abrirá a pantalla completa, como una app de verdad.', 'Pantaila osoan irekiko da, benetako aplikazio bat bezala.')}</p><Boton ancho onClick={() => instalador?.prompt()}>{di('Instalar', 'Instalatu')}</Boton></>
        : <ol className="carta lista">{pasos.map((p, i) => <li key={p} className="fila"><span className="medalla oro" style={{ '--t': '28px' } as never}><span style={{ position: 'relative' }}>{i + 1}</span></span><span className="crece">{p}</span></li>)}</ol>}
    </div>
  );
}
