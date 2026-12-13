# Olimpiadas Basapaga

Web app para unas olimpiadas familiares de Navidad: cuatro atletas, las pruebas que hagan falta, ranking en directo, medallero, comodines, modo TV y ceremonia de clausura.

- **Móvil**: `https://anderbasa.github.io/olimpiadas-basapaga/#CÓDIGO`
- **Tele**: `https://anderbasa.github.io/olimpiadas-basapaga/tv/#CÓDIGO`

El código secreto se crea solo la primera vez que entra la organización. Ni nombres, ni fotos, ni código están en este repositorio: viven en la base de datos.

Todo es gratis: GitHub Pages para la web y el plan Spark de Firebase (sin tarjeta) para los datos. No usa Cloud Functions, Storage ni ninguna API de pago. **No vincules una cuenta de facturación al proyecto**: eso lo pasaría al plan Blaze.

## Puesta en marcha de Firebase

1. Entra en [console.firebase.google.com](https://console.firebase.google.com) con tu cuenta de Google y pulsa **Crear un proyecto**. Ponle nombre y di que no a Google Analytics y a Gemini.
2. Menú **Firestore Database** → **Crear base de datos**. Edición *Standard*, ubicación `eur3` (Europa), y empieza en **modo de producción**.
3. Menú **Authentication** → **Comenzar** → **Google** → **Habilitar**, elige tu correo de asistencia y guarda.
4. En **Authentication → Configuración → Dominios autorizados**, añade `anderbasa.github.io`.
5. Rueda dentada → **Configuración del proyecto** → **Tus apps** → icono web `</>`. Ponle un nombre, **no** marques Firebase Hosting y registra la app. Copia el bloque `firebaseConfig` en [`src/firebase.config.ts`](src/firebase.config.ts).
6. Publica la web, ábrela y pulsa **Soy de la organización**. Como aún no hay reglas, te enseñará tu identificador. Cópialo.
7. Ejecuta `npm run reglas -- TU_IDENTIFICADOR`, abre `reglas-para-pegar.txt`, copia todo y pégalo en **Firestore Database → Reglas → Publicar**.
8. Vuelve a la web, pulsa otra vez **Soy de la organización** y crea las olimpiadas.

## Cambiar las normas

Todos los valores están en [`src/config.ts`](src/config.ts): puntos por puesto, puntos por victoria, orden de los desempates, fecha límite, segundos de cada pantalla de la tele y umbrales de los logros.

Para añadir juegos no hace falta tocar código: **Más → Gestión → Añadir prueba**.

## Desarrollo

| Orden | Qué hace |
| --- | --- |
| `npm install` | Instala todo |
| `npm run simulador` y `npm run dev:simulador` | La app entera en local, con un Firebase de mentira |
| `npm run dev` | La app en local contra tu Firebase de verdad |
| `npm test` | Comprueba puntos, desempates, rachas y logros |
| `npm run test:reglas` | Comprueba las reglas de seguridad (necesita Java) |
| `npm run test:completo` | Recorre las olimpiadas enteras con varios móviles y la tele (necesita Java y Edge) |
| `npm run iconos` | Regenera los iconos |

Cada `git push` a `main` pasa las pruebas y publica la web.

En el simulador puedes viajar en el tiempo: `localStorage['basapaga:hora'] = '2027-01-04T12:00:00+01:00'` y recarga.
