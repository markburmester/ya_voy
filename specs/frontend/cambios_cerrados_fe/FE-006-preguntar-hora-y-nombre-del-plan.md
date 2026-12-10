# FE-006 — Preguntar la hora y el nombre del plan en el asistente

Modelo: gpt-6.1-sol | claude-sonnet-5.5

## Explicación y base teórica

- Es el **primer paso del asistente** de creación de plan (FE-006 hora y nombre → FE-007 destino → FE-008 tareas → FE-009 resultado). La usuaria elige la hora de hoy a la que ha quedado y, si quiere, le pone nombre («Cena con Laura»).
- Esta tarea también fija **dónde vive el borrador** del plan mientras se recorre el asistente, porque FE-007, FE-008 y FE-009 lo reutilizan. Decisión: **estado en memoria con contexto de React**, montado en el layout de la ruta `plan/`. No se toca la base: el asistente dura segundos y un plan a medias no merece un estado nuevo en `planes` (el modelo solo admite `activo`, `cancelado` y `terminado`). Al salir del grupo de rutas `plan/` el layout se desmonta y el borrador se descarta; si se cierra la app, se pierde.
- El borrador tiene la forma de `DatosPlan` (FE-001) pero con campos aún vacíos. FE-009 lo convierte en `DatosPlan` completo y llama a `planes.crear`; hasta entonces **no se escribe nada en la base**.
- La hora se elige con un **selector propio** (horas y minutos con botones). Funciona igual en Android y en web y no añade dependencias. La lógica (hora inicial, validación, nombre) es pura, con tests, y recibe `ahora` por parámetro para no depender del reloj.
- «Hoy» y «no pasada»: la hora elegida (hoy, en la zona horaria del dispositivo) debe ser **posterior a ahora**. No hay antelación mínima: si la hora es tan cercana que ya no da tiempo, este paso deja continuar. La v1 no avisa del retraso ni propone recortes (FE-004 quedó fuera de la v1).
- No hay cambios de tablas, columnas, notificaciones programadas ni claves de ajustes. No se añaden dependencias.

## Comportamiento

### Archivos nuevos (en `YaVoy_FRONT/`, alias `@/` → `src/`)

| Archivo | Contenido |
|---|---|
| `src/calculo/pasoHora.ts` | Lógica pura del paso: `horaInicial`, `validarPasoHora`, constantes. Sin React ni Expo. |
| `src/asistente/borrador.ts` | Tipo `Borrador`, `BORRADOR_VACIO`, `reducirBorrador` y `aDatosPlan`. Puro. |
| `src/asistente/BorradorContexto.tsx` | `BorradorProveedor` y el hook `useBorrador`. |
| `src/componentes/SelectorHora.tsx` | Selector de horas y minutos. Colores y medidas solo con `useTema()`. |
| `src/app/plan/_layout.tsx` | `Stack` sin cabecera envuelto en `BorradorProveedor`. |
| `src/app/plan/hora.tsx` | Pantalla del paso 1. |
| `__tests__/calculo/pasoHora.test.ts`, `__tests__/asistente/borrador.test.ts` | Tests. |

Además de `pasoHora.ts` se exporta `ajustarHoraDelDia(hora, columna, sentido)`, que da las vueltas del selector (horas 23↔0, minutos 55↔0) para que sea puro y esté probado. Se modifican `src/tema/textos.ts` (textos del paso, en el grupo `textos.asistente` con claves `hora…` (el catálogo es plano: grupo → clave → texto); los mensajes de error y los de humor van como variantes si encajan) y `src/app/index.tsx` (un botón provisional, abajo).

### `src/calculo/pasoHora.ts`

```ts
export const PASO_MINUTOS = 5;
export const LONGITUD_MAX_NOMBRE = 40;

export type HoraDelDia = { horas: number; minutos: number };

export type EntradaPasoHora = { horas: number; minutos: number; nombre: string };

export type ResultadoPasoHora =
  | { ok: true; horaPlan: number; nombre: string | null }
  | { ok: false; errorHora?: 'pasada'; errorNombre?: 'largo' };

export function horaInicial(ahora: number): HoraDelDia | null;
export function validarPasoHora(entrada: EntradaPasoHora, ahora: number): ResultadoPasoHora;
```

- `ahora` es un instante en ms (`Date.now()`); «hoy» es el día local de `ahora`.
- `horaInicial(ahora)`: el primer múltiplo de 5 minutos **estrictamente posterior** a `ahora` (14:07:00 → 14:10; 14:10:00 → 14:15). Si ese múltiplo cae ya mañana (a partir de las 23:55), devuelve `null`: hoy no quedan horas.
- `validarPasoHora`:
  - `horaPlan` = hoy a `horas:minutos:00.000` en hora local, en ms. Es válida si `horaPlan > ahora`; si no, `errorHora: 'pasada'` (también la hora exactamente igual a ahora).
  - `horas` debe ser entero 0–23 y `minutos` entero 0–59; fuera de rango es un error de programación y lanza `RangeError` (el selector nunca los produce). El selector avanza de 5 en 5, pero la función acepta cualquier minuto válido.
  - `nombre` se recorta con `trim`. Vacío tras el recorte → `nombre: null` (coincide con FE-001, que guarda un plan sin nombre como `null` y rechaza un nombre vacío). Más de `LONGITUD_MAX_NOMBRE` (40) caracteres tras el recorte → `errorNombre: 'largo'`; nunca se corta en silencio.
  - Los dos errores pueden darse a la vez. Con `ok: true`, `nombre` ya viene recortado y con longitud válida, listo para `DatosPlan`.

### `src/asistente/borrador.ts`

```ts
import type { DatosPlan } from '@/datos/tipos';

export type Borrador = {
  nombre: string | null;
  horaPlan: number | null;
  destinoId: number | null;
  tareas: DatosPlan['tareas'];
};

export const BORRADOR_VACIO: Borrador; // nombre null, horaPlan null, destinoId null, tareas []

export type AccionBorrador =
  | { tipo: 'fijarHoraYNombre'; horaPlan: number; nombre: string | null }
  | { tipo: 'fijarDestino'; destinoId: number }
  | { tipo: 'fijarTareas'; tareas: DatosPlan['tareas'] }
  | { tipo: 'reiniciar' };

export function reducirBorrador(borrador: Borrador, accion: AccionBorrador): Borrador;
export function aDatosPlan(borrador: Borrador): DatosPlan | null;
```

- Cada acción cambia solo sus campos y devuelve un objeto nuevo; `reiniciar` devuelve `BORRADOR_VACIO`.
- `aDatosPlan` devuelve `DatosPlan` solo si hay `horaPlan` y `destinoId` y al menos una tarea; si no, `null`. No valida más (eso lo hace el repositorio).
- **Contrato para FE-007/008/009**: cada paso lee y escribe el borrador solo con `useBorrador()`, que devuelve `{ borrador: Borrador; despachar: (accion: AccionBorrador) => void }`. Fuera de `BorradorProveedor` el hook lanza un error claro. Ningún paso guarda su estado del asistente en parámetros de ruta ni en la base. FE-009 llama `aDatosPlan(borrador)` y `planes.crear(datos, Date.now())`, y despacha `reiniciar` al confirmar.

### Rutas en `src/app/`

- `plan/_layout.tsx`: `<BorradorProveedor><Stack screenOptions={{ headerShown: false }} /></BorradorProveedor>`. Su ruta es `/plan`; las pantallas de cada paso son `/plan/hora`, `/plan/destino` (FE-007), `/plan/tareas` (FE-008) y `/plan/resultado` (FE-009).
- `plan/hora.tsx` (`/plan/hora`), dentro de `Pantalla`, con `Texto` y `Boton` (FE-016):
  - **Estado inicial**: si el borrador ya tiene `horaPlan` (volver desde el paso 2), se muestra esa hora y ese nombre; si esa hora ya ha pasado, se usa `horaInicial(Date.now())`. Si no, `horaInicial(Date.now())`.
  - **Sin horas hoy** (`horaInicial` devuelve `null`): no hay selector ni botón «Siguiente»; se muestra un texto que dice que hoy ya no quedan horas y que el plan es solo para hoy.
  - **Selector** (`SelectorHora`): muestra `HH:MM` en 24 h con dos controles por columna (más y menos). Las horas suben y bajan de 1 en 1, con vuelta 23↔0; los minutos, de `PASO_MINUTOS` en `PASO_MINUTOS`, con vuelta 55↔0 sin cambiar la hora. Cada botón lleva `accessibilityLabel` (por ejemplo «Más horas»).
  - **Nombre**: `TextInput` opcional, con marcador de ejemplo. No limita la escritura con `maxLength`: muestra el error «máximo 40 caracteres» (con el recuento) en cuanto se excede y bloquea «Siguiente».
  - **Error de hora**: si la hora elegida no es posterior a ahora, se muestra un mensaje debajo del selector («esa hora ya ha pasado») y «Siguiente» queda deshabilitado. Se revalida al cambiar el selector y otra vez al pulsar «Siguiente» con `Date.now()` (el tiempo pasa mientras se mira la pantalla).
  - **Siguiente**: con `validarPasoHora(...).ok`, despacha `fijarHoraYNombre` y navega con `router.push('/plan/destino')`. Hasta que FE-007 cree esa ruta, Expo Router mostrará su pantalla de ruta no encontrada: es esperado y no se crea una pantalla provisional.
  - **Atrás**: `router.back()` (o el botón atrás de Android) vuelve a la pantalla de origen y descarta el borrador al desmontarse el layout.
- `index.tsx`: se añade un botón provisional «Crear plan» que hace `router.push('/plan/hora')`. Lo retira FE-012 (inicio según estado). No se toca nada más de esa pantalla.

### Lo que no puede cambiar

- La firma de `DatosPlan` y de `planes.crear(datos, creadoEn)` (FE-001), y el invariante de plan sin nombre = `null`.
- `Pantalla`, `Texto` y `Boton` (FE-016) y `calcularHorario` (FE-002): este paso no los modifica.
- Ninguna escritura en la base ni notificación en este paso.

## Criterios

Con tests y compilador (desde `YaVoy_FRONT`: `npm test`, `npm run typecheck`, `npm run lint`):

1. `horaInicial`: 14:07:00 → 14:10; 14:10:00 → 14:15; 14:10:30 → 14:15; 00:00:00 → 00:05; 23:54:00 → 23:55; 23:55:00 y 23:59:59 → `null`.
2. `validarPasoHora`: hora futura → `ok: true` con `horaPlan` igual al ms del día local a esa hora; hora pasada → `errorHora: 'pasada'`; hora igual a `ahora` (con segundos y ms a 0) → `pasada`; hora con ahora a mitad de minuto (14:10:30 y 14:10) → `pasada`; hora válida un segundo después de `ahora` → `ok`.
3. `validarPasoHora`: nombre `"  Cena con Laura  "` → `"Cena con Laura"`; `""` y `"   "` → `null`; 40 caracteres tras `trim` → `ok`; 41 → `errorNombre: 'largo'`; 40 caracteres con 5 espacios alrededor → `ok`; hora pasada y nombre largo a la vez → los dos errores.
4. `validarPasoHora` con `horas` 24 o -1, `minutos` 60, o un no entero lanza `RangeError`.
5. `reducirBorrador`: cada acción cambia solo sus campos, no muta el original, `reiniciar` devuelve `BORRADOR_VACIO`; `aDatosPlan` devuelve `null` sin destino, sin hora o sin tareas y el `DatosPlan` exacto cuando está completo.
6. `npm run typecheck` sin errores nuevos y `npm run lint` sin avisos nuevos en los archivos del cambio.

Recorridos en el navegador (`npx expo start --web`, según [la guía de validación](../../validacion.md); sin móvil). El día y la hora los fija el reloj del equipo; usa el selector para probar cada caso:

7. **Caso principal.** Abrir la app, pulsar «Crear plan»: aparece `/plan/hora` con una hora inicial posterior a ahora, múltiplo de 5. Subir 2 veces los minutos, escribir un nombre y pulsar «Siguiente»: la URL pasa a `/plan/destino`. Se comprueba que no hay errores nuevos en consola salvo el de ruta no encontrada de `/plan/destino` (esperado hasta FE-007).
8. **Hora pasada.** Bajar el selector por debajo de ahora: aparece el mensaje de hora pasada y «Siguiente» queda deshabilitado; al volver a una hora futura se habilita.
9. **Vueltas del selector.** Minutos de 55 → 00 sin cambiar la hora; horas de 23 → 0 y de 0 → 23.
10. **Nombre.** Sin nombre se puede continuar. Con 41 caracteres aparece el error con el recuento y se bloquea «Siguiente»; con 40 se habilita; con espacios alrededor no cuentan.
11. **Volver y conservar.** Tras «Siguiente» e ir atrás (`router.back()` o el botón del navegador), `/plan/hora` conserva la hora y el nombre elegidos mientras sigan siendo posteriores a ahora. Si se sale a `/` y se pulsa «Crear plan» otra vez, el borrador está vacío (hora inicial y nombre en blanco).
12. **Sin horas hoy.** Con el reloj a las 23:55 o después, `/plan/hora` muestra el texto de que hoy ya no quedan horas y no hay botón «Siguiente». Si no se puede cambiar el reloj del equipo, este recorrido se sustituye por el test del criterio 1 y se anota como limitación en «Verificación».
13. **Tema.** En modo claro y en oscuro (`resize_window` con `colorScheme`), los textos y botones del paso se leen bien y el foco del teclado no tapa el campo del nombre.

Limitación esperada: `expo-sqlite` no interviene en este paso, así que el navegador demuestra todo el comportamiento; no hay criterios `(dispositivo)`.

## Fuera

- Elegir el destino (FE-007), las tareas (FE-008) y el resultado y la activación del plan (FE-009).
- Calcular el retraso o proponer recortes si la hora es muy cercana (fuera de la v1, antes FE-004); este paso solo exige hora posterior a ahora.
- Crear el plan en la base, programar avisos (FE-010) y decidir qué pantalla se abre al iniciar (FE-012, que retira el botón «Crear plan»).
- Planes de otros días, selector nativo del sistema y persistir el borrador entre cierres de la app.
- Editar un plan activo (el asistente crea planes nuevos).

## Verificación

Desde `YaVoy_FRONT`: `npm run typecheck` sin errores, `npm test` 20 suites y 216 tests en verde (nuevos: `__tests__/calculo/pasoHora.test.ts` y `__tests__/asistente/borrador.test.ts`), `npm run lint` sin avisos. Recorridos en web con `npx expo start --web --port 8081` en `http://127.0.0.1:8081` (reloj del equipo: 10-12-2026 08:55).

1. `horaInicial`: test con 14:07:00, 14:10:00, 14:10:30, 00:00:00, 23:54:00, 23:55:00 y 23:59:59. Pasa con los resultados de la spec.
2. `validarPasoHora` (hora): tests de hora futura, pasada, igual a `ahora`, mitad de minuto y un segundo posterior. Pasan.
3. `validarPasoHora` (nombre): tests de recorte, vacío y espacios a `null`, 40 y 41 caracteres, 40 con 5 espacios alrededor y los dos errores a la vez. Pasan.
4. `RangeError` con horas 24 y -1, minutos 60 y -1, no enteros y NaN: tests en verde.
5. `reducirBorrador` y `aDatosPlan`: tests de cada acción, no mutación, `reiniciar` y los cuatro casos de `aDatosPlan`. Pasan.
6. Typecheck y lint sin errores ni avisos (ver arriba).
7. Caso principal: en `/` el botón «Crear plan» abre `/plan/hora` con 09:00 (el siguiente múltiplo de 5 tras 08:55). Dos pulsaciones de «Más minutos» dan 09:10; con nombre escrito, «Siguiente» lleva a `/plan/destino`. Consola sin errores. Se usó una ruta `plan/destino.tsx` temporal solo para esta comprobación y la del criterio 11; está borrada. Sin ella, `/plan/destino` cae en ruta no encontrada, como dice la spec.
8. Hora pasada: con el selector en 00:00 y 03:00 aparece «Esa hora ya ha pasado…» y «Siguiente» queda con `aria-disabled`; con 18:00 el mensaje desaparece y se habilita.
9. Vueltas: minutos 55 → 00 con la hora 09 sin cambio; horas 23 → 00 y 00 → 23.
10. Nombre: vacío deja continuar; 41 caracteres muestra «Máximo 40 caracteres (llevas 41)» y bloquea; 40 habilita; 40 con 5 espacios por lado habilita.
11. Volver y conservar: tras «Siguiente» y `history.back()`, `/plan/hora` muestra 09:10 y «Cena con Laura». Con `/` y «Crear plan» otra vez, aparece 09:00 y el nombre vacío. Sin la ruta temporal, al ir a la ruta no encontrada el layout se desmonta y el borrador se pierde (esperado hasta FE-007).
12. Sin horas hoy: sustituyendo `Date.now` en la página por 23:57, `/plan/hora` muestra «Hoy ya no quedan horas…» y no hay botón «Siguiente». Respaldado además por el test del criterio 1.
13. Tema: capturas con `colorScheme` oscuro y claro en 400×800; textos, selector y botones se leen bien. Limitación: el navegador de escritorio no tiene teclado en pantalla, así que no se comprobó que el foco del teclado no tape el campo del nombre; la pantalla usa `ScrollView` con `keyboardShouldPersistTaps`.

Ajustes respecto a la spec original: los textos van como claves `hora…` del grupo plano `textos.asistente` (el test del catálogo exige grupo → clave → texto), y se exporta además `ajustarHoraDelDia` para las vueltas del selector. Se retiraron las menciones a FE-004 (fuera de la v1). Navegación a `/plan/destino` con `as never` porque las rutas tipadas aún no la conocen (hallazgo FE-022).
