# FE-023 — Abrir la base de datos sin bloqueos en la web

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- En web (`npx expo start --web`), `expo-sqlite` guarda `yavoy.db` en el almacenamiento privado del origen (OPFS) con `AccessHandlePoolVFS` (`node_modules/expo-sqlite/web/wa-sqlite/`). Ese motor abre un *sync access handle* por archivo, que es **exclusivo**, y lo conserva mientras viva el worker de la página.
- Por eso `createSyncAccessHandle` falla con «Access Handles cannot be created if there is another open Access Handle» en dos casos: (1) **dos pestañas del mismo origen** a la vez (reproducido: la segunda muestra `textos.ajustes.errorCargar` y los campos vacíos, con el error en consola); (2) **recarga**: el worker de la carga anterior tarda en morir y en soltar el handle, y la nueva carga abre antes (carrera; en la investigación no fallaron cinco recargas seguidas, pero la tarea la observó). La propia librería lo avisa: `terminate()` no cierra los handles de OPFS.
- No es un fallo de cómo se abre la base: `abrirBase()` ya es un singleton por carga de página y lo llaman `ajustes/index`, `ajustes/destino`, `onboarding`, `perfil`, `plan/destino` y `plan/tareas`, todas reutilizando la misma promesa. Tampoco lo causa la configuración de Metro (FE-001 añadió `wasm`; las cabeceras COOP/COEP de la documentación no han hecho falta para abrir).
- Qué se hará: `abrirBase()` reintenta durante unos segundos cuando la apertura falla por ese handle ocupado, para absorber la carrera de la recarga. Con dos pestañas simultáneas el reintento no puede arreglarlo (el handle sigue ocupado): queda como limitación de la web, documentada en `validacion.md`.
- No hay cambios en tablas, columnas, notificaciones ni claves de ajustes.

## Comportamiento

- `YaVoy_FRONT/src/datos/abrirBase.ts`, sin cambiar la firma `abrirBase(): Promise<BaseDatos>` ni el singleton:
  - `abrir()` envuelve `openDatabaseAsync(NOMBRE_BASE)` (solo esa llamada, no el PRAGMA ni `migrar`) en un reintento.
  - Función pura exportada `abrirConReintento(abrir, { intentos, esperaMs, esperar })` con `esperar` inyectable para testear sin reloj. Valores por defecto: 10 intentos separados 500 ms (≈5 s).
  - Solo reintenta si el error es de handle ocupado: `Platform.OS === 'web'` y el mensaje contiene `createSyncAccessHandle` o `Access Handle`. Cualquier otro error se relanza al primer intento. Agotados los intentos, se relanza el último error (la pantalla muestra su `errorCargar` como hasta ahora).
  - Si falla, `abierta` se pone a `null` como ya ocurre, para que volver a abrir la pantalla pueda reintentar.
- Consumidores: los seis archivos de `src/app/` que llaman `abrirBase()` no cambian; solo notarán una carga hasta ~5 s más lenta cuando el handle esté ocupado.
- Android (y iOS): sin cambios. `Platform.OS !== 'web'` nunca reintenta y el flujo es idéntico al actual.
- `specs/validacion.md`, sección «Dispositivo» o «Interfaz»: añadir que en web hay que usar **una sola pestaña del origen**; si una carga muestra `errorCargar` con `createSyncAccessHandle` en consola, cerrar las demás pestañas del origen y recargar. Actualizar la línea de `abrirBase.ts` en `specs/mapa.md` con el reintento.
- No cambia: el esquema, el repositorio, `BaseDatos`, WAL, claves foráneas ni `migrar`.

## Criterios

1. `npm run typecheck`, `npm test` y `npm run lint` pasan, o no empeoran frente a una ejecución anterior.
2. Test de `abrirConReintento` (Jest, `esperar` falso): (a) con dos fallos de handle ocupado y luego éxito devuelve la base tras 3 llamadas; (b) tras agotar los intentos relanza el último error; (c) un error distinto se relanza sin reintentar; (d) fuera de web no reintenta.
3. Recorrido en web (`npx expo start --web`, navegador integrado, puerto libre), **antes del cambio** para demostrar el fallo: abrir `/ajustes` en una pestaña y, sin cerrarla, abrir `/ajustes` en una segunda → la segunda muestra «No he podido cargar los ajustes…» y la consola, `createSyncAccessHandle`. Intentar además recargar `/ajustes` ≥10 veces con ≤500 ms entre cargas y anotar si aparece.
4. **Después del cambio**: recargar `/ajustes` ≥10 veces seguidas (≤500 ms entre cargas) → cada carga muestra los campos y no hay error en consola.
5. **Después del cambio**, con dos pestañas abiertas a la vez: la segunda sigue sin poder abrir (limitación esperada); al cerrar la primera y recargar la segunda, carga bien. Se anota como limitación en «Verificación», no como fallo.
6. `specs/validacion.md` y `specs/mapa.md` actualizados como se describe.

## Fuera

- Evitar el fallo con dos pestañas (`navigator.locks`, aviso en la segunda pestaña, `BroadcastChannel`): no se hace; se documenta.
- Cerrar la base al descargar la página (`pagehide`): el cierre no es fiable y `terminate()` no suelta los handles.
- Cambiar el motor o el almacenamiento web, o añadir las cabeceras COOP/COEP a `metro.config.js`.
- Cualquier cambio en Android, el esquema o las pantallas.

## Verificación

Entorno: Metro en `127.0.0.1:8081` (ya levantado, PID 23824), navegador integrado con una sola pestaña. No se usó el móvil.

1. **Typecheck, tests y lint.** `npm run typecheck` (exit 0), `npm test` (23 suites, 247 tests, todos pasan, incluidos los 4 nuevos) y `npm run lint` (exit 0). No se midió una ejecución previa al cambio; ningún comando falla.
2. **Tests de `abrirConReintento`** (`YaVoy_FRONT/__tests__/datos/abrirBase.test.ts`, 4 tests, todos pasan): (a) en web, dos fallos de handle ocupado y luego éxito devuelve el valor tras 3 llamadas y 2 esperas de 500 ms; (b) en web agota 3 intentos y relanza el último error; (c) un error ajeno («disco lleno») se relanza al primer intento sin esperar; (d) con `Platform.OS` a `android` no reintenta aunque el mensaje sea de handle ocupado.
3. **Antes del cambio, recorrido de recargas en web.** Una pestaña, `http://127.0.0.1:8081/ajustes`, 11 cargas seguidas: todas muestran «Margen de seguridad», «Preaviso», «Destinos frecuentes» y los destinos («En casa», «Gimnasio»). No se observó «No he podido cargar…». **No se reprodujo el fallo de dos pestañas**: la regla de una sola pestaña lo impide. La consola no mostró mensajes `createSyncAccessHandle` durante esas cargas.
4. **Después del cambio, recargas en web.** Una pestaña, 12 cargas seguidas de `/ajustes`: todas muestran los campos y los destinos. `read_console_messages` con patrón `AccessHandle|errorCargar|No he podido` no devolvió nada, y con `onlyErrors` tampoco hubo entradas. Limitación: las cargas se lanzaron en un lote secuencial sin medir los 500 ms entre ellas.
5. **Dos pestañas a la vez: no verificado.** Requiere dos pestañas del origen, y la instrucción de usar una sola lo impide. Queda como limitación de la web, documentada en `validacion.md`.
6. **Documentación.** `specs/validacion.md` (sección «Interfaz») documenta la limitación de una sola pestaña y qué hacer si aparece `createSyncAccessHandle`. `specs/mapa.md` describe el reintento en la línea de `abrirBase.ts`. `specs/modelo.md` no cambia: no hay tablas, columnas ni claves nuevas.

Limitaciones: el criterio 5 no se ha comprobado; el criterio 4 no midió el intervalo de 500 ms. Ninguna comprobación se hizo en Android (regla vigente: no se comprueba nada en el móvil).

Hallazgos fuera de alcance: ninguno nuevo. Los puntos «Fuera» de esta spec (bloqueo entre pestañas, cierre en `pagehide`, cambio de motor, cabeceras COOP/COEP) ya están excluidos de forma explícita y no se registran como tareas.
