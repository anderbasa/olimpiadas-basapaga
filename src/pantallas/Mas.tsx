import { useEffect, useState } from 'react';
import { entrarComoAdmin, prepararAdmin, salirDeAdmin, useAdmin } from '../datos/admin';
import { useAlmacen } from '../datos/almacen';
import { enlaceMovil, enlaceTv, guardarYo, useYo } from '../datos/sesion';
import { CONFIG } from '../config';
import { avisar, intentar } from '../ui/avisos';
import { Avatar, Boton, Emoji, Pulsable, Seccion, Tarjeta } from '../ui/basicos';
import { IcoSeguir } from '../ui/iconos';
import { Pantalla, useNav } from '../ui/navegacion';
import { useTareasVotacion } from './Votacion';

interface EventoInstalar extends Event { prompt: () => Promise<void> }
let instalador: EventoInstalar | null = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalador = e as EventoInstalar; });
const instalada = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

export async function copiar(texto: string, hecho: string) {
  try { await navigator.clipboard.writeText(texto); avisar(hecho, { icono: '📋' }); } catch { avisar(texto, { dura: 12000, icono: '📋' }); }
}
export async function compartir(texto: string, url: string) {
  if (navigator.share) { try { await navigator.share({ text: texto, url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  await copiar(url, 'Enlace copiado');
}

export function Mas({ verIntro, verCeremonia }: { verIntro: () => void; verCeremonia: () => void }) {
  const s = useAlmacen();
  const nav = useNav();
  const yo = useYo();
  const { estado, esAdmin } = useAdmin();
  const tareas = useTareasVotacion();
  const { fase } = s.datos.sala;
  return (
    <Pantalla titulo="Más">
      {yo && (
        <Tarjeta>
          <div className="fila" style={{ padding: 16 }}>
            <Avatar id={yo} t={58} /><span className="crece"><b className="corta" style={{ display: 'block', fontSize: '1.1875rem', letterSpacing: '-.02em' }}>{s.atleta(yo).nombre}</b><span className="mini suave">{esAdmin ? 'Atleta y organización' : 'Este móvil es tuyo'}</span></span>
            <Boton chico tono="gris" onClick={async () => { if (await nav.confirmar({ titulo: '¿Cambiar de atleta?', texto: 'Los resultados que apuntes llevarán el nombre de quien elijas.', aceptar: 'Cambiar' })) guardarYo(null); }}>No soy yo</Boton>
          </div>
        </Tarjeta>
      )}

      {esAdmin && (
        <Tarjeta i={1} className="lista" style={{ marginTop: 16 }}>
          <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrir({ tipo: 'gestion' })}><Emoji>🎛️</Emoji><span className="crece" style={{ fontWeight: 650 }}>Gestión</span><span className="etiqueta azul">Solo tú</span><IcoSeguir /></Pulsable>
        </Tarjeta>
      )}

      <Tarjeta i={2} className="lista" style={{ marginTop: 16 }}>
        <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrir({ tipo: 'votacion' })}><Emoji>🗳️</Emoji><span className="crece">Premio y castigo</span>{tareas > 0 && <span className="globo en-fila">{tareas}</span>}<IcoSeguir /></Pulsable>
        <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrir({ tipo: 'reglamento' })}><Emoji>📖</Emoji><span className="crece">Reglamento</span><IcoSeguir /></Pulsable>
        {(fase === 'fin' || fase === 'ceremonia') && <Pulsable hundir={0.98} className="opcion" onClick={verCeremonia}><Emoji>🎆</Emoji><span className="crece">{fase === 'fin' ? 'Revivir la ceremonia' : 'Ver la ceremonia'}</span><IcoSeguir /></Pulsable>}
        <Pulsable hundir={0.98} className="opcion" onClick={verIntro}><Emoji>🎬</Emoji><span className="crece">Ver la intro otra vez</span><IcoSeguir /></Pulsable>
      </Tarjeta>

      <Seccion titulo="Compartir" />
      <Tarjeta i={3} className="lista">
        <Pulsable hundir={0.98} className="opcion" onClick={() => compartir(`Estás dentro de las ${CONFIG.nombre}. Ábrelo en tu móvil:`, enlaceMovil(s.codigo))}><Emoji>💌</Emoji><span className="crece">Invitar a la familia<span className="mini suave" style={{ display: 'block' }}>El enlace lleva el código secreto</span></span><IcoSeguir /></Pulsable>
        <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrirHoja('Modo TV', <ModoTv url={enlaceTv(s.codigo)} />)}><Emoji>📺</Emoji><span className="crece">Modo TV</span><IcoSeguir /></Pulsable>
        {!instalada() && <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrirHoja('Instalar la app', <Instalar />)}><Emoji>📲</Emoji><span className="crece">Instalar en la pantalla de inicio</span><IcoSeguir /></Pulsable>}
      </Tarjeta>

      <div style={{ textAlign: 'center', marginTop: 26, display: 'grid', gap: 6, justifyItems: 'center' }}>
        {esAdmin ? <Boton chico tono="gris" onClick={() => intentar(salirDeAdmin)}>Salir de la organización</Boton>
          : <Boton chico tono="gris" disabled={estado.tipo === 'comprobando'} onPointerDown={prepararAdmin} onClick={entrar}>{estado.tipo === 'comprobando' ? 'Comprobando…' : 'Soy de la organización'}</Boton>}
        {estado.tipo === 'intruso' && <Intruso uid={estado.uid} />}
        <p className="mini suave" style={{ marginTop: 10 }}>{CONFIG.nombre}, {CONFIG.edicion}</p>
      </div>
    </Pantalla>
  );
}

export async function entrar() {
  try { await entrarComoAdmin(); } catch (e) {
    const c = (e as { code?: string }).code ?? '';
    if (c.includes('popup-closed') || c.includes('cancelled-popup')) return;
    avisar(c.includes('popup-blocked') ? 'El navegador ha bloqueado la ventana de Google. Toca el botón otra vez.'
      : c.includes('unauthorized-domain') ? 'Falta autorizar este dominio en Firebase Authentication.'
        : 'No se ha podido entrar. Prueba desde Safari, Chrome o el ordenador.', { icono: '🚫', dura: 7000 });
    console.error(e);
  }
}

export function Intruso({ uid }: { uid: string }) {
  return (
    <div className="carta rellena" style={{ textAlign: 'left', maxWidth: 360 }}>
      <b>Esta cuenta no es la de la organización</b>
      <p className="mini suave" style={{ margin: '6px 0 10px' }}>Si eres tú quien manda, copia tu identificador y pégalo en las reglas de Firestore.</p>
      <code style={{ display: 'block', fontSize: '.8125rem', background: 'var(--hundido)', padding: '9px 12px', borderRadius: 10, overflowWrap: 'anywhere', userSelect: 'all' }}>{uid}</code>
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><Boton chico tono="claro" onClick={() => copiar(uid, 'Identificador copiado')}>Copiar</Boton><Boton chico tono="gris" onClick={() => intentar(salirDeAdmin)}>Salir</Boton></div>
    </div>
  );
}

function ModoTv({ url }: { url: string }) {
  return (
    <div className="pila" style={{ gap: 16 }}>
      <p>Abre este enlace en el ordenador conectado a la tele y pulsa F11 para ponerlo a pantalla completa. Cambia solo de pantalla y salta en cuanto alguien apunta un resultado.</p>
      <code className="carta rellena" style={{ overflowWrap: 'anywhere', fontSize: '.875rem', userSelect: 'all' }}>{url}</code>
      <Boton ancho onClick={() => compartir('Modo TV de las olimpiadas:', url)}>Compartir enlace</Boton>
      <Boton ancho tono="claro" onClick={() => window.open(url, '_blank')}>Abrir aquí</Boton>
    </div>
  );
}

function Instalar() {
  const [listo, setListo] = useState(!!instalador);
  useEffect(() => { const f = () => setListo(true); addEventListener('beforeinstallprompt', f); return () => removeEventListener('beforeinstallprompt', f); }, []);
  const pasos = 'standalone' in navigator
    ? ['Abre esta página en Safari.', 'Toca el botón de compartir.', 'Elige «Añadir a pantalla de inicio».', 'Toca «Añadir».']
    : ['Abre el menú del navegador.', 'Elige «Instalar aplicación» o «Añadir a pantalla de inicio».', 'Confirma.'];
  return (
    <div className="pila" style={{ gap: 16 }}>
      {listo && instalador ? <><p>Se abrirá a pantalla completa, como una app de verdad.</p><Boton ancho onClick={() => instalador?.prompt()}>Instalar</Boton></>
        : <ol className="carta lista">{pasos.map((p, i) => <li key={p} className="fila"><span className="medalla oro" style={{ '--t': '28px' } as never}><span style={{ position: 'relative' }}>{i + 1}</span></span><span className="crece">{p}</span></li>)}</ol>}
    </div>
  );
}
