# FE-015 — Configurar margen, preaviso y destinos en ajustes

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Se crea la pantalla de **ajustes** con tres partes: el margen de seguridad (10 min por defecto), el preaviso antes de empezar a prepararse (10 min por defecto) y la gestión de **destinos frecuentes** (listar, añadir, editar y borrar). Todo se guarda con el repositorio de FE-001; no hay tablas nuevas.
- La validación es una **función pura** (`src/calculo/ajustes.ts`) que recibe el texto escrito y el rango permitido y devuelve el valor o el motivo del error. Las pantallas solo la llaman y muestran el mensaje. Así los rangos y los casos límite se prueban con Jest sin React.
- Los rangos son decisión de producto (el repositorio solo exige enteros ≥ 0): margen 0–60, preaviso 0–120, trayecto 0–240 y colchón 0–60. Con 0 el margen o el preaviso quedan desactivados.
- **Borrar un destino lo archiva** (`destinos.archivar`), como dicta [el modelo](../../modelo.md): desaparece de la lista y de los planes nuevos, pero los planes históricos y el plan activo lo siguen viendo. Se pide confirmación porque no hay deshacer.
- **Cambiar el margen o el preaviso solo afecta a los planes que se creen después.** Un plan activo conserva su horario y sus avisos; recalcular al editar un plan es cosa de FE-010 y FE-011 (que leerán los ajustes en ese momento).
- Esta spec **absorbe FE-018** (ordenar destinos con acentos y eñes): `destinos.listar` pasa a ordenar en JavaScript con `localeCompare`, porque `COLLATE NOCASE` de SQLite solo pliega las mayúsculas ASCII. Y absorbe **la parte de destinos de FE-017**: `destinos.actualizar` rechaza ids archivados. La parte de tareas de FE-017 (`renombrar`, `fijarEstimacion`) sigue pendiente para FE-014 y no se toca aquí.
- No se crean ni modifican tablas, columnas, notificaciones programadas ni claves de ajustes: se usan `ajustes.margen_min`, `ajustes.preaviso_min` y `destinos` tal como están. **No hay migración.** (FE-005 puede añadir un ajuste de «onboarding hecho» con su migración; esta spec no depende de él, y la pantalla de ajustes no lo muestra.) Sin dependencias nuevas.

## Comportamiento

### Rutas en `src/app/`

| Archivo | Ruta | Contenido |
|---|---|---|
| `ajustes/index.tsx` | `/ajustes` | Margen, preaviso y lista de destinos. |
| `ajustes/destino.tsx` | `/ajustes/destino` | Formulario de destino; parámetro opcional `id`. Sin `id` crea; con `id` edita. |

- `_layout.tsx` sigue con `Stack` sin cabecera: cada pantalla trae su botón «Atrás» (`textos.general.atras`), que llama a `router.back()`.
- `src/app/index.tsx` añade un botón **provisional** «Ajustes» que hace `router.push("/ajustes")` (lo retira o reubica FE-012 cuando el inicio dependa del estado).
- Todas las pantallas usan `Pantalla`, `Texto` y `Boton` (FE-016), colores solo con `useTema()` y todos los textos en `src/tema/textos.ts`, en un grupo nuevo `ajustes` (la forma de añadirlos está en la spec de FE-016). Los mensajes de error de validación también salen de `textos`. Sin colores `#…` sueltos.
- Los datos se leen y se escriben con `crearRepositorio(await abrirBase())`. Las pantallas no escriben SQL.

### Control de entrada de minutos

Un componente `CampoMinutos` (`src/componentes/CampoMinutos.tsx`) con la forma:

```ts
export function CampoMinutos(props: {
  etiqueta: string;
  valor: string;
  onCambio: (texto: string) => void;
  rango: Rango;
  error?: string;
}): JSX.Element;
```

- Es un `TextInput` con teclado numérico (`keyboardType="number-pad"`) entre dos botones «−» y «+» (accesibles, con `accessibilityLabel`). Los botones llaman a `ajustarMinutos(valor, ∓1, rango)` y `onCambio`.
- El valor se guarda como **texto**; se convierte a número solo al validar. Si hay `error`, se muestra bajo el campo con el color `error` de la paleta.
- No valida por sí mismo: la validación la hace la función pura al pulsar «Guardar» (y la pantalla limpia el error de un campo cuando se edita).

### Validación: `src/calculo/ajustes.ts`

Sin React ni Expo. Importa solo tipos si hace falta.

```ts
export type Rango = { minimo: number; maximo: number };

export const RANGOS = {
  margenMin: { minimo: 0, maximo: 60 },
  preavisoMin: { minimo: 0, maximo: 120 },
  trayectoMin: { minimo: 0, maximo: 240 },
  colchonMin: { minimo: 0, maximo: 60 },
} as const satisfies Record<string, Rango>;

export const COLCHON_POR_DEFECTO_MIN = 5;

export type ErrorMinutos = "vacio" | "noEntero" | "fueraDeRango";
export type ResultadoMinutos =
  | { ok: true; valor: number }
  | { ok: false; error: ErrorMinutos };

export function validarMinutos(texto: string, rango: Rango): ResultadoMinutos;
export function ajustarMinutos(texto: string, delta: 1 | -1, rango: Rango): string;

export type ResultadoAjustes =
  | { ok: true; ajustes: { margenMin: number; preavisoMin: number } }
  | { ok: false; errores: { margenMin?: ErrorMinutos; preavisoMin?: ErrorMinutos } };
export function validarAjustes(entrada: { margen: string; preaviso: string }): ResultadoAjustes;

export type ErrorNombre = "vacio";
export type ResultadoDestino =
  | { ok: true; destino: { nombre: string; trayectoMin: number; colchonMin: number } }
  | {
      ok: false;
      errores: { nombre?: ErrorNombre; trayectoMin?: ErrorMinutos; colchonMin?: ErrorMinutos };
    };
export function validarDestino(entrada: {
  nombre: string;
  trayecto: string;
  colchon: string;
}): ResultadoDestino;
```

**`validarMinutos(texto, rango)`.** Recorta el texto con `trim` y:
1. vacío → `{ ok: false, error: "vacio" }`;
2. si no cumple `/^-?\d+$/` (decimales, letras, `1e2`, `+5`, espacios internos) → `"noEntero"`;
3. si el número queda fuera de `[minimo, maximo]` (ambos incluidos; también `-3`) → `"fueraDeRango"`;
4. si no → `{ ok: true, valor }`. `"007"` vale 7.

**`ajustarMinutos(texto, delta, rango)`.** Devuelve el texto nuevo para los botones «−»/«+»: si `texto` es un entero válido (según el punto 2 de arriba), suma `delta` y limita el resultado a `[minimo, maximo]`; si el texto está vacío o no es un entero, devuelve `String(rango.minimo)`. Un valor fuera de rango se lleva al extremo más cercano en la dirección pedida (p. ej. `"90"` con `+1` y máximo 60 devuelve `"60"`).

**`validarAjustes`.** Valida `margen` con `RANGOS.margenMin` y `preaviso` con `RANGOS.preavisoMin`. Si ambos son válidos devuelve los números; si no, `errores` con **todos** los campos inválidos (no solo el primero).

**`validarDestino`.** `nombre` con `trim`; vacío → `"vacio"` (el nombre guardado va recortado). `trayecto` con `RANGOS.trayectoMin`; `colchon` con `RANGOS.colchonMin`. Devuelve todos los errores a la vez. El trayecto **es obligatorio** (campo vacío → `"vacio"`; no hay valor por defecto). No se comprueba que el nombre sea único.

### Pantalla `/ajustes`

1. Carga `ajustes.leer()` y `destinos.listar()` al abrir y cada vez que la pantalla recupera el foco (`useFocusEffect` de `expo-router`), para ver el destino recién guardado.
2. **Margen** y **preaviso**: dos `CampoMinutos` precargados con los valores guardados, con una ayuda breve de lo que significan (con el tono de la app). Un botón «Guardar» llama a `validarAjustes`: si hay errores, los muestra y no escribe; si no, `ajustes.guardar({ margenMin, preavisoMin })`, refresca los campos con lo devuelto y muestra una confirmación breve («Guardado»). Un fallo de escritura (`ErrorDatos` o cualquier error) se muestra como mensaje y no vacía los campos.
3. **Destinos**: lista de `destinos.listar()`, cada fila con nombre y «N min de trayecto + M de colchón». Tocar una fila abre `/ajustes/destino` con `id`. Cada fila tiene un botón «Borrar». Un botón «Añadir destino» abre `/ajustes/destino` sin `id`.
4. **Borrar**: pide confirmación con `Alert.alert` (nativo) o, en web, `window.confirm`, con el texto «¿Borrar {nombre}?» y las acciones «Cancelar» y «Borrar». Si se confirma, `destinos.archivar(id)` y se recarga la lista. Se puede borrar también el destino de un plan activo (el plan lo sigue viendo vía `destinos.obtener`).
5. **Lista vacía**: un texto con humor invita a añadir el primer destino.
6. Un cambio de margen o preaviso **sin pulsar «Guardar»** no se guarda. No hay aviso al salir con cambios pendientes.

### Pantalla `/ajustes/destino`

1. Si hay `id`, lo carga con `destinos.obtener(id)`; si no existe o está archivado, muestra un texto «Este destino ya no existe» con el botón «Atrás» y no ofrece guardar. Sin `id` el formulario parte vacío, con el colchón en `String(COLCHON_POR_DEFECTO_MIN)` y el trayecto vacío.
2. Campos: nombre (`TextInput`) y dos `CampoMinutos` (trayecto y colchón).
3. «Guardar» llama a `validarDestino`: con errores, los muestra y no escribe; sin errores, crea con `destinos.crear({ nombre, trayectoMin, colchonMin })` o edita con `destinos.actualizar(id, { nombre, trayectoMin, colchonMin })` y vuelve a la lista con `router.back()`.
4. «Atrás» vuelve sin guardar.

### Cambios en el repositorio (`src/datos/repositorio.ts`)

Firmas sin cambios; cambia el comportamiento de dos métodos de `destinos`:

- `listar()`: sigue devolviendo solo los destinos con `archivado = 0`, pero ordenados **en JavaScript**: primero por `nombre.localeCompare(otro.nombre, "es", { sensitivity: "base" })` y, a igualdad, por `id` ascendente. Ya no usa `ORDER BY nombre COLLATE NOCASE`: la consulta ordena solo por `id` para que el desempate sea estable. «Álamo» queda antes que «Zapatería» y «Ñandú» entre «Nuria» y «Olmo».
- `actualizar(id, cambios)`: además de lanzar `ErrorDatos` ante un `id` inexistente o un valor inválido, lanza `ErrorDatos` si el destino está archivado, sin escribir nada. Los valores inválidos se siguen comprobando antes de tocar la base. `archivar` sigue siendo idempotente y `obtener` sigue devolviendo archivados.
- `tareas.listar` **no cambia** (se ordena por `orden`). `tareas.renombrar` y `tareas.fijarEstimacion` tampoco: su regla de archivados sigue en FE-017 para FE-014.

Si Hermes no trajera `Intl` para `localeCompare` con locale, el criterio 4 falla en el dispositivo y se anota como hallazgo; en Jest (Node) y en web el comportamiento es el de la plataforma.

### Qué no puede cambiar

- Las firmas de `crearRepositorio` y de `Repositorio`, y el esquema (versión 1, sin migración).
- `RANGOS` y `COLCHON_POR_DEFECTO_MIN` son la única fuente de los límites: las pantallas no repiten los números.
- Los valores por defecto de `ajustes` (10 y 10) y el colchón por defecto de la base (5).
- `ajustes.guardar` y `destinos.crear` siguen sin límites superiores: los rangos son de la interfaz.

### Documentación

Al cerrar: `specs/mapa.md` (filas de `src/app/` con las rutas `ajustes/`, `src/calculo/` con `ajustes.ts` y `src/componentes/` con `CampoMinutos`) y `specs/modelo.md` (la regla «Archivar en vez de borrar»: `destinos.actualizar` rechaza archivados; el orden de `destinos.listar`; los rangos de la interfaz). Se retiran de `tasks/mark/tareas_fe.md` FE-015 y FE-018, y de la entrada de FE-017 la parte de destinos.

## Criterios

Tests en `__tests__/calculo/ajustes.test.ts` y `__tests__/datos/repositorioDestinos.test.ts`, desde `YaVoy_FRONT`.

1. `npm run typecheck` y `npm run lint` terminan sin errores en los archivos del cambio, y `npm test` pasa entero.
2. `validarMinutos`: `"10"` con rango 0–60 es `{ ok: true, valor: 10 }`; `" 7 "` y `"007"` valen 7; `""` y `"   "` dan `"vacio"`; `"2.5"`, `"abc"`, `"1e2"`, `"+5"` y `"1 0"` dan `"noEntero"`; `"-1"`, `"61"` dan `"fueraDeRango"`; los extremos `"0"` y `"60"` son válidos.
3. `ajustarMinutos`: `("10", 1)` → `"11"`; `("10", -1)` → `"9"`; `("0", -1)` → `"0"`; `("60", 1)` → `"60"` con máximo 60; `("90", 1)` y `("-5", -1)` se limitan al extremo; `("", 1)` y `("abc", -1)` devuelven `String(minimo)`.
4. `validarAjustes`: con `{ margen: "10", preaviso: "10" }` devuelve `{ margenMin: 10, preavisoMin: 10 }`; con margen `"61"` y preaviso `""` devuelve ambos errores (`fueraDeRango` y `vacio`); preaviso `"120"` es válido y `"121"` no; margen `"0"` y preaviso `"0"` son válidos.
5. `validarDestino`: devuelve el nombre recortado y los números; nombre `"  "` → `nombre: "vacio"`; trayecto `""` → `"vacio"`; trayecto `"241"` → `"fueraDeRango"`; colchón `"61"` → `"fueraDeRango"`; todos los errores a la vez cuando hay varios; trayecto `"0"` y `"240"` válidos.
6. `RANGOS` tiene exactamente los límites de arriba y `COLCHON_POR_DEFECTO_MIN` vale 5.
7. `destinos.listar` ordena «Zapatería», «Álamo», «Ñandú», «nuria», «Olmo» como «Álamo», «nuria», «Ñandú», «Olmo», «Zapatería»; dos destinos con el mismo nombre salen por `id` ascendente; los archivados no salen. (FE-018.)
8. `destinos.actualizar` lanza `ErrorDatos` sin cambiar nada sobre un destino archivado, incluso con `{}` y con un valor válido; sigue funcionando con un destino activo y lanzando con un id inexistente o un valor inválido. `destinos.archivar` sigue siendo idempotente y `obtener` devuelve el archivado. (FE-017, parte de destinos.)
9. Ningún archivo de `src/app/ajustes/` ni `CampoMinutos.tsx` contiene colores `#…` literales ni SQL, y los límites `60`, `120`, `240` no aparecen fuera de `src/calculo/ajustes.ts` (se comprueba con `Grep`).
10. En `npx expo start --web`, en `/ajustes`: el margen y el preaviso aparecen con 10 y 10 en una base nueva; escribir `61` en el margen y pulsar «Guardar» muestra el error y no cambia el valor guardado; escribir `15` y guardar muestra la confirmación y, tras recargar la página, el campo sigue en 15. Los botones «−»/«+» cambian el valor de 1 en 1 y se detienen en 0 y en el máximo. Se registra lo observado y la consola sin errores.
11. En web, en `/ajustes`: «Añadir destino» → nombre «Álamo», trayecto `20`, colchón con 5 por defecto → «Guardar» vuelve a la lista y muestra «Álamo» con «20 min de trayecto + 5 de colchón». Añadir «Zapatería» y «Ñandú» y comprobar el orden Álamo, Ñandú, Zapatería. Trayecto vacío o `300` muestra el error y no crea nada.
12. En web: tocar «Álamo» abre el formulario con sus datos; cambiar el trayecto a `35` y guardar actualiza la lista. «Borrar» → la confirmación se cancela sin borrar; se confirma y el destino desaparece de la lista y sigue ausente tras recargar. Con la lista vacía aparece el texto de invitación. Abrir `/ajustes/destino?id=<id de uno borrado>` muestra «Este destino ya no existe» sin ofrecer guardar. Se registra lo observado.
13. `(dispositivo)` Con el development build y Metro levantado, repetir los criterios 10 a 12 en Android, incluido el teclado numérico y el botón atrás del sistema. Según la decisión del 2026-12-09 este criterio **se verifica en el navegador** (`validacion.md`): se anota como limitación que el teclado numérico, el `Alert` nativo y el botón atrás de Android no se ven en web, y no impide el cierre.

## Fuera

- Recalcular los avisos de un plan activo al cambiar el margen o el preaviso (FE-010 y FE-011).
- Leer los ajustes para calcular el horario o programar avisos (FE-009, FE-010).
- Los ajustes de la tarea y del perfil: ver y editar tiempos, renombrar y borrar tareas (FE-014), y la regla de archivados de `tareas.renombrar` y `tareas.fijarEstimacion` (la parte de tareas de FE-017).
- Un selector manual de tema, ajustes de sonido o de notificaciones, y el ajuste de «onboarding hecho» (FE-005).
- Elegir o crear un destino dentro del asistente (FE-007); este formulario no lo reutiliza todavía.
- Deshacer un borrado, ver o restaurar destinos archivados, y borrar definitivamente.
- Evitar nombres de destino duplicados.
- Aviso al salir con cambios sin guardar.
- Orden manual de los destinos y orden de `tareas.listar`.
- Exportar o importar ajustes.

## Verificación

Desde `YaVoy_FRONT`, tras la implementación. Regla vigente: nada se comprueba en el móvil; los recorridos se hicieron en el navegador integrado con `npx expo start --web --port 8081` en segundo plano.

Notas de integración con el código actual: la base está en la versión 2 (migración de FE-005), así que el esquema sigue igual que antes de esta spec y no hay migración nueva; `Destino` no lleva el flag `archivado`, así que la pantalla de destino considera «ya no existe» a un id que `destinos.obtener` devuelve pero que no sale en `destinos.listar`. En `tasks/mark/tareas_fe.md` no había entradas FE-015, FE-017 ni FE-018 que retirar.

1. `npm run typecheck` sin errores (exit 0); `npm run lint` sin errores (exit 0); `npm test`: 17 suites y 167 tests pasados. Cubre también los archivos del cambio.
2. `__tests__/calculo/ajustes.test.ts`, `validarMinutos`: «10», «  7 », «007», «0», «60», vacío, «2.5», «abc», «1e2», «+5», «1 0», «-1» y «61» dan los resultados de la spec. Pasa.
3. Mismo archivo, `ajustarMinutos`: («10», 1) → «11»; («10», -1) → «9»; («0», -1) → «0»; («60», 1) → «60»; («90», 1) → «60»; («-5», -1) → «0»; («», 1) y («abc», -1) → «0». Pasa.
4. Mismo archivo, `validarAjustes`: los casos de la spec, incluido que dos errores salen a la vez. Pasa.
5. Mismo archivo, `validarDestino`: nombre recortado, nombre vacío, trayecto vacío, 240 válido y 241 no, colchón 61, y todos los errores juntos. Pasa.
6. Mismo archivo, `RANGOS` y `COLCHON_POR_DEFECTO_MIN`: valores exactos y colchón 5. Pasa.
7. `__tests__/datos/repositorioDestinos.test.ts`, «listar ordena con criterio de español y desempata por id»: «Álamo», «Casa», «casa», «nuria», «Ñandú», «Olmo», «Zapatería»; el archivado no sale. Pasa. En web, la lista muestra «Álamo», «Ñandú», «Zapatería» (ver punto 11).
8. Mismo archivo: `actualizar` sobre un archivado lanza `ErrorDatos` con `{}` y con un valor válido, sin cambiar nada; sobre un activo funciona; con id inexistente o valor inválido lanza. `archivar` idempotente y `obtener` devuelve el archivado (test ya existente). Pasa.
9. Comprobación con `grep` sobre `src/app/ajustes/` y `src/componentes/CampoMinutos.tsx`: sin `#` de color, sin SQL. Sobre `src/` fuera de `src/calculo/ajustes.ts`: ninguna aparición de 60, 120 ni 240. Resultado: vacío en las tres búsquedas.
10. Web, `http://127.0.0.1:8081/ajustes` (base nueva de ese origen): margen y preaviso aparecen con 10 y 10. Margen 61 y «Guardar» muestra «Debe estar entre 0 y 60» y no cambia lo guardado (tras el error, margen 15 al recargar). Margen 15 y «Guardar» muestra «Guardado»; tras recargar el campo sigue en 15. «−» y «+» cambian de 1 en 1: preaviso 1 → 0 y «Restar» queda deshabilitado; «Sumar» pasa de 0 a 1. Margen 60: «Sumar» queda deshabilitado. Los botones que no se guardan no alteran el valor persistido (preaviso vuelve a 10 al recargar). Consola sin errores en ese origen. Limitación: en `http://localhost:8081` la carga de la base falló por un bloqueo de OPFS (`createSyncAccessHandle`) heredado de la sesión del navegador, por lo que las pruebas se hicieron en `127.0.0.1:8081`, que tiene su propio almacenamiento.
11. Web: «Añadir destino» con nombre «Álamo», trayecto 20 y colchón 5 por defecto → «Álamo», «20 min de trayecto + 5 de colchón». «Zapatería» con trayecto vacío → «Falta este dato», sin salir del formulario; con trayecto 300 → «Debe estar entre 0 y 240»; con 25 → se crea. «Ñandú» con 12 → la lista queda Álamo, Ñandú, Zapatería. Pasa.
12. Web: tocar «Álamo» abre `/ajustes/destino?id=1` con el nombre cargado; trayecto cambiado a 35 y «Guardar» → la lista muestra «35 min de trayecto + 5 de colchón». No se leyó el valor 20 del formulario antes de editarlo (se vio en la lista). «Borrar» sobre «Zapatería» con la confirmación cancelada: la pestaña respondió «Cancelar» por su cuenta y «Zapatería» siguió en la lista. Para el camino de confirmación, la página sustituyó `window.confirm` por una función que devuelve `true` (solo en esa página); con eso «Zapatería» salió de la lista, sigue fuera tras recargar, y `/ajustes/destino?id=2` muestra «Este destino ya no existe» sin campos ni «Guardar». La lista vacía con su texto de invitación se vio en la primera carga de ese origen, antes de añadir destinos. Limitación: el diálogo nativo de confirmación no se pudo pulsar en el navegador integrado; se probó el flujo con la función sustituta.
13. `(dispositivo)` Teclado numérico, `Alert` nativo y botón atrás de Android: no verificados. Se anota como limitación según la regla vigente; no impide el cierre. Tampoco se verificó en Android que `Intl` de Hermes ordene con `localeCompare` como en Node (criterio 7 de la web y de Jest, no del dispositivo).

Limitaciones: la web no demuestra persistencia nativa de `expo-sqlite`; el orden y los diálogos se verificaron con la plataforma web. Hallazgo fuera de alcance: FE-019 en `tasks/mark/tareas_fe.md` (al volver de un destino se pierden los valores sin guardar de ajustes).
