# FE-014 — Ver y editar los tiempos en el perfil

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Se crea la pantalla de **perfil** (`/perfil`): lista cada tarea activa con la duración pesimista que usará el horario y, si lo que ella dice difiere de lo que suele tardar, la frase con humor de FE-003. Desde cada fila se puede **editar la estimación inicial**, **renombrar** y, si la tarea es propia, **borrar**.
- «Editar el tiempo» cambia la **estimación inicial** (`tareas.fijarEstimacion`), no registra una medición: las mediciones solo las genera la revisión de FE-013, como fija `plan_v1.md`. Las mediciones se conservan; por eso, si hay mediciones, la pesimista no se mueve y solo cambia la diferencia con humor («dices 20, pero sueles tardar 18»); sin mediciones, la pesimista pasa a ser la nueva estimación.
- «Borrar» es **archivar** (`tareas.archivar`): la tarea desaparece del perfil y del asistente, pero el historial, las mediciones y un plan activo que ya la use no se tocan (el plan conserva `duracion_min`). Por eso la confirmación avisa de ello. Las predefinidas se editan y se renombran, pero no se borran.
- Esta spec **absorbe la parte de tareas de FE-017**: `tareas.renombrar` y `tareas.fijarEstimacion` pasan a lanzar `ErrorDatos` ante una tarea archivada. Así una pantalla con datos viejos no puede editar una tarea ya borrada. La parte de destinos de FE-017 la absorbe FE-015, así que FE-017 se retira de la lista.
- La lógica de la pantalla va en funciones puras (`src/calculo/perfil.ts`) con tests: armar las filas con `estimarPesimista` y validar lo tecleado. La pantalla solo las llama y habla con el repositorio.
- No se crean ni modifican tablas, columnas, notificaciones programadas ni claves de ajustes. No hay migración: cambia solo una regla de validación del repositorio.

## Comportamiento

### Repositorio — `src/datos/repositorio.ts`

Firmas sin cambios. Cambia el comportamiento:

- `tareas.renombrar(id, nombre)` y `tareas.fijarEstimacion(id, estimacionMin)`: tras validar el argumento, si la tarea existe pero está archivada lanzan `ErrorDatos` («La tarea {id} está archivada») sin escribir nada. Siguen sirviendo a predefinidas y propias activas.
- El resto (`listar`, `obtener`, `crear`, `archivar`, `mediciones.*`) no cambia. `archivar` una ya archivada sigue sin hacer nada.

### Lógica pura — `src/calculo/perfil.ts`

Sin imports de React ni de Expo. Importa `estimarPesimista` y los tipos de `@/calculo/estimacion` y los de `@/datos/tipos`.

```ts
import type { Diferencia } from '@/calculo/estimacion';
import type { Medicion as MedicionGuardada, Tarea } from '@/datos/tipos';

export type FilaPerfil = {
  id: number;
  nombre: string;
  predefinida: boolean;
  estimacionMin: number; // la estimación inicial
  pesimistaMin: number;
  diferencia: Diferencia | null;
};

export function armarFilasPerfil(
  tareas: readonly Tarea[],
  medicionesPorTarea: ReadonlyMap<number, readonly MedicionGuardada[]>,
): FilaPerfil[];

export type EdicionValida = { nombre: string; estimacionMin: number };
export type ResultadoEdicion =
  | { ok: true; valor: EdicionValida }
  | { ok: false; error: 'nombreVacio' | 'minutosInvalidos' };

export function validarEdicion(nombre: string, minutos: string): ResultadoEdicion;
```

- `armarFilasPerfil`: devuelve una fila por tarea, **en el orden recibido** (el del repositorio, `orden`). Convierte cada medición guardada (`medidaEn` en milisegundos) al tipo de FE-003 (`{ minutos, medidaEn: new Date(medidaEn).toISOString() }`) y llama `estimarPesimista(tarea.estimacionMin, mediciones)`. Una tarea sin entrada en el mapa se trata como sin mediciones. No modifica los argumentos.
- `validarEdicion`: recorta `nombre` (`trim`); si queda vacío → `nombreVacio`. `minutos` debe ser un entero decimal positivo escrito solo con dígitos (tras `trim`; `"15"` vale; `""`, `"0"`, `"-3"`, `"2.5"`, `"1e2"`, `"abc"` → `minutosInvalidos`). Si ambos valen, `{ ok: true, valor: { nombre recortado, estimacionMin } }`. Si fallan los dos, `nombreVacio` (se comprueba antes).

### Textos — `src/tema/textos.ts`

Nuevo grupo `perfil` (cadenas fijas, sin variantes; el texto exacto es libre): `titulo`, `vacio` (sin tareas), `minutos` («{n} min»), `editar`, `nombre` (etiqueta del campo), `estimacion` (etiqueta del campo, minutos), `errorNombre`, `errorMinutos`, `errorGuardar`, `confirmarBorrar` («¿Borrar {nombre}?»), `avisoBorrar` (dice que no se pierde el historial ni se toca un plan activo), `predefinida` (etiqueta de las de serie), `volver`. La diferencia con humor sigue saliendo de `textoDiferencia`. Los textos se añaden al grupo sin tocar los de otras specs.

### Pantalla — `src/app/perfil.tsx`

Ruta `/perfil`, `export default function Perfil()`, dentro de `Pantalla`, con `Texto`, `Boton` y `useTema()` (sin colores literales ni cadenas sueltas). Un `ScrollView` con la lista.

- **Carga.** Al montar: `repo = crearRepositorio(await abrirBase())`, `tareas = await repo.tareas.listar()` y, para cada una, `repo.mediciones.ultimas(tarea.id, NUM_MEDICIONES)`; con eso, `armarFilasPerfil`. Si falla, muestra `errorGuardar` y registra el error en consola. Sin tareas, muestra `perfil.vacio`.
- **Fila.** Muestra el nombre (con la etiqueta `predefinida` si lo es), `{pesimistaMin} min` y, si `diferencia` no es `null`, `textoDiferencia(diferencia)`. Un toque en la fila (o en «Editar») la abre en modo edición; solo una fila a la vez.
- **Edición** (en la propia fila): dos campos de texto, nombre y minutos, rellenos con el nombre y `estimacionMin` actuales, y los botones «Guardar» y «Cancelar»; en las tareas propias, además «Borrar».
  - **Guardar:** `validarEdicion`; si falla, muestra `errorNombre` o `errorMinutos` y no escribe nada. Si vale, llama `tareas.renombrar` solo si el nombre cambió y `tareas.fijarEstimacion` solo si los minutos cambiaron (si no cambió nada, solo cierra la edición). Si el repositorio lanza `ErrorDatos`, muestra `errorGuardar` y recarga la lista. Al terminar bien, recarga la lista y cierra la edición. Si renombrar funciona y fijar falla, la lista recargada muestra lo que quedó guardado.
  - **Cancelar:** cierra la edición sin escribir.
  - **Borrar:** pide confirmación **en la propia pantalla** (no `Alert`, que no funciona en web): muestra `confirmarBorrar` con el nombre, `avisoBorrar` y los botones «Borrar» y «Cancelar». Al confirmar llama `tareas.archivar(id)`, recarga la lista y cierra la edición.
- **Orden.** El de `tareas.listar()` (`orden`): predefinidas primero y luego las propias por creación. No cambia al editar.
- **Provisional en `src/app/index.tsx`:** un botón «Mis tiempos» que hace `router.push('/perfil')`, igual que los de otras specs (lo retira o reubica FE-012 cuando el inicio dependa del estado). Si otro cambio ya reordenó esa pantalla, el botón se añade al final sin tocar lo demás. En `perfil.tsx`, un botón `volver` con `router.back()`.

### Qué no puede cambiar

- Las firmas de `Repositorio` y de `estimarPesimista`, `textoDiferencia`; `NUM_MEDICIONES = 5`.
- `tareas.archivar` rechaza predefinidas (la pantalla no ofrece borrarlas, pero la regla es del repositorio).
- `plan_tareas.duracion_min` no se toca al editar o borrar una tarea.
- El alias `@/`, `app.json` y las dependencias de `package.json` (no se añade ninguna).

### Documentación

Al cerrar: `specs/mapa.md` (fila de `src/app/` con `perfil.tsx`, de `src/calculo/` con `perfil.ts`, y el botón provisional «Mis tiempos» en `index.tsx`) y `specs/modelo.md` (la regla «Archivar en vez de borrar»: `renombrar` y `fijarEstimacion` rechazan tareas archivadas; la «Validación» lo recoge).

## Criterios

Tests en `YaVoy_FRONT/__tests__/` (`calculo/perfil.test.ts` y los casos nuevos en `datos/repositorioTareas.test.ts`), horas fijas, sin reloj real.

1. `npm run typecheck`, `npm test` y `npm run lint` pasan sin errores nuevos.
2. `tareas.renombrar` y `tareas.fijarEstimacion` sobre una tarea propia archivada lanzan `ErrorDatos` y no cambian nombre ni estimación (se lee con `obtener`); sobre una activa siguen funcionando; sobre un id inexistente lanzan como antes. Un argumento inválido sobre una archivada también lanza `ErrorDatos`.
3. `armarFilasPerfil` sin mediciones: `pesimistaMin` igual a `estimacionMin` y `diferencia = null`.
4. `armarFilasPerfil` con mediciones: la pesimista es el máximo de las 5 más recientes (con 6 mediciones, la más antigua y alta queda fuera) y la `diferencia` coincide con `estimarPesimista` (por ejemplo, estimación 10 y mediciones hasta 18 → `mayor` con `estimada: 10` y `pesimista: 18`). La conversión de `medidaEn` de milisegundos a ISO conserva el orden.
5. `armarFilasPerfil` conserva el orden de las tareas recibidas, trata una tarea sin entrada en el mapa como sin mediciones, copia `predefinida` y no modifica los argumentos. Con una lista vacía devuelve `[]`.
6. `validarEdicion`: `("Ducha", "15")` → `ok` con `{ nombre: "Ducha", estimacionMin: 15 }`; `("  Ducha  ", " 15 ")` → recortado; `("", "15")` y `("   ", "15")` → `nombreVacio`; `("Ducha", "")`, `"0"`, `"-3"`, `"2.5"`, `"1e2"`, `"abc"` → `minutosInvalidos`; nombre y minutos inválidos a la vez → `nombreVacio`.
7. `src/calculo/perfil.ts` no importa React ni Expo (lectura del archivo). Ningún archivo nuevo de `src/app/` contiene colores `#…` literales ni textos sueltos fuera de `textos.ts` (`Grep`).
8. `(dispositivo)` Recorrido web, con `npx expo start --web` y el navegador integrado (según `validacion.md`; la base en web es la de `expo-sqlite` en el navegador): desde el inicio, «Mis tiempos» abre `/perfil` y lista las seis tareas de serie en su orden con su minutaje (`Ducha con pelo` 25 min…). Sin consola con errores.
9. `(dispositivo)` Recorrido web, editar: abrir «Vestirse», cambiar los minutos a 20 y guardar → la fila muestra 20 min (sin mediciones, la pesimista sigue a la estimación) y no sale diferencia. Cambiar el nombre a «Vestirme» → la fila lo muestra; recargar la página y comprobar que se conserva. Minutos `0` o `abc` o nombre vacío → mensaje de error y nada se guarda.
10. `(dispositivo)` Recorrido web, diferencia con humor: con una tarea con mediciones (se insertan con `repo.mediciones.registrar` desde la consola del navegador o una ruta temporal que no se commitea; por ejemplo, Vestirse con 18 min), la fila muestra su pesimista (18 min) y la frase «Dices {estimación} min, pero sueles tardar 18»; al subir la estimación a 18 la frase desaparece.
11. `(dispositivo)` Recorrido web, borrar: añadir una tarea propia (ruta temporal o consola con `repo.tareas.crear`); en el perfil, «Borrar» pide confirmación en pantalla con el aviso; «Cancelar» no hace nada; confirmar la quita de la lista y sigue existiendo con `repo.tareas.obtener(id)` como archivada. Las seis predefinidas no muestran «Borrar».
12. Limitación declarada: el comportamiento de `expo-sqlite` en el Android real (persistencia nativa) no se comprueba; lo cubren los tests del repositorio con `node:sqlite`.

## Fuera

- Crear tareas nuevas (se hace en el asistente, FE-008) y reordenar las tareas por defecto.
- Registrar mediciones a mano o desde el perfil; las genera la revisión (FE-013). Borrar o recalcular mediciones al editar la estimación.
- Cambiar la duración de un plan ya creado, o recalcular el plan activo y sus avisos al editar o borrar una tarea.
- Deshacer un borrado, desarchivar tareas, ver las archivadas o borrarlas definitivamente.
- Destinos y ajustes (FE-015, que absorbe la parte de destinos de FE-017 y FE-018), el onboarding (FE-005) y la reubicación del botón en el inicio (FE-012).
- Los umbrales de diferencia, el redondeo y las variantes aleatorias del texto de diferencia (FE-003, FE-016).
