import { useSyncExternalStore } from 'react';
import { SIMULADOR } from './entorno';
import { guardarCodigo, ponerBandera, tieneBandera } from './sesion';
import { sinCambiarDeVersion } from './version';

/**
 * Sesión del admin. La librería de login solo se descarga si se usa:
 * el resto de la familia ni se entera de que existe.
 */
export type EstadoAdmin =
  | { tipo: 'no' }
  | { tipo: 'comprobando' }
  | { tipo: 'si'; sala: string | null }
  | { tipo: 'intruso'; uid: string };

let estado: EstadoAdmin = { tipo: 'no' };
const oyentes = new Set<() => void>();
const poner = (e: EstadoAdmin) => { estado = e; oyentes.forEach((f) => f()); };

const cargarAuth = async () => {
  const [m, { app }] = await Promise.all([import('firebase/auth'), import('./firebase')]);
  const auth = m.getAuth(app);
  if (SIMULADOR && !auth.emulatorConfig) m.connectAuthEmulator(auth, 'http://127.0.0.1:9199', { disableWarnings: true });
  return { m, auth };
};

/** Safari bloquea la ventana de Google si la librería aún se está descargando: se adelanta la descarga. */
export const prepararAdmin = () => { cargarAuth().catch(() => {}); };

async function comprobar(uid: string) {
  try {
    const { salaDelAdmin } = await import('./escrituras');
    const sala = await salaDelAdmin();
    ponerBandera('admin');
    poner({ tipo: 'si', sala });
  } catch (e) {
    if ((e as { code?: string }).code !== 'permission-denied') throw e;
    poner({ tipo: 'intruso', uid });
  }
}

export const entrarComoAdmin = () => sinCambiarDeVersion(async () => {
  const { m, auth } = await cargarAuth();
  const cred = SIMULADOR
    ? await m.signInWithCredential(auth, m.GoogleAuthProvider.credential(
      JSON.stringify({ sub: localStorage.getItem('basapaga:cuenta') ?? 'admin', email: `${localStorage.getItem('basapaga:cuenta') ?? 'admin'}@ejemplo.test`, email_verified: true })))
    : await m.signInWithPopup(auth, new m.GoogleAuthProvider());
  poner({ tipo: 'comprobando' });
  try { await comprobar(cred.user.uid); } catch (e) { poner({ tipo: 'no' }); throw e; }
});

export async function salirDeAdmin() {
  const { auth } = await cargarAuth();
  await auth.signOut();
  ponerBandera('admin', false);
  poner({ tipo: 'no' });
}

/** Si este dispositivo ya entró como admin, recupera la sesión al abrir. */
if (tieneBandera('admin')) {
  poner({ tipo: 'comprobando' });
  cargarAuth().then(async ({ auth }) => {
    await auth.authStateReady();
    if (auth.currentUser) await comprobar(auth.currentUser.uid);
    else { ponerBandera('admin', false); poner({ tipo: 'no' }); }
  }).catch(() => poner({ tipo: 'no' }));
}

const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const useAdmin = () => {
  const e = useSyncExternalStore(suscribir, () => estado);
  return { estado: e, esAdmin: e.tipo === 'si' };
};

export async function recordarSala(sala: string) {
  await (await import('./escrituras')).apuntarSalaDelAdmin(sala);
  guardarCodigo(sala);
  poner({ tipo: 'si', sala });
}
