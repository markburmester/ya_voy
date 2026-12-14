# FE-011 — Mostrar el plan activo con cuenta atrás, editar y cancelar

Modelo: gpt-6.1-sol | claude-sonnet-5.5

## Explicación y base teórica

- Es la pantalla del plan activo: mientras el plan está en marcha muestra una **cuenta atrás en vivo** (tarea actual, tiempo para la siguiente y tiempo para salir de casa) y ofrece **Editar** y **Cancelar plan**. Hasta ahora, tras confirmar, la usuaria caía en el inicio provisional sin ver nada de su plan.
- **Qué toca en cada momento es lógica pura.** `armarPlanActivo` (nuevo, `src/calculo/planActivo.ts`) recibe el plan ya cargado y `ahora` inyectado y devuelve la fase y los tiempos en milisegundos; la pantalla solo la llama cada segundo y la pinta. Así los criterios se prueban con horas fijas, sin reloj real. Se apoya en `calcularHorario` (FE-002), igual que `armarResultado` (FE-009) y `armarAvisos` (FE-010).
- Las fases salen de tres instantes del horario (`horaEmpezar`, `horaSalida`, `horaPlan`):
  - `antes`: `ahora < horaEmpezar`. Aún no toca empezar.
  - `preparando`: `horaEmpezar <= ahora < horaSalida`. Hay una tarea actual (la que contiene `ahora`).
  - `salida`: `horaSalida <= ahora < horaPlan`. Toca salir de casa.
  - `pasado`: `ahora >= horaPlan`. El plan ya pasó; la revisión es de FE-013.
- **Editar reutiliza el asistente y actualiza el mismo plan.** El borrador (`src/asistente/`) gana `planId`: `null` al crear, el id del plan al editar. Una ruta nueva `/plan/editar?id=N` (dentro del layout del asistente, que es quien tiene el borrador) carga el plan en el borrador y sustituye a `/plan/hora` ya rellena. En el paso 4, con `planId`, «Guardar cambios» llama a `planes.reemplazarActivo(planId, datos)` (ya existe desde FE-001: mismo id, mismos estado y `creado_en`, sustituye hora, nombre, destino y `plan_tareas` en una transacción) y reprograma los avisos con `programarAvisosDelPlan`, que ya cancela antes de programar (FE-010). Salir del asistente sin guardar descarta el borrador y deja el plan como estaba.
- **Cancelar** pide confirmación en pantalla, llama a `planes.cancelar(id)` (el plan queda `cancelado` en el historial, no se borra) y a `cancelarAvisosDelPlan` (FE-010), que cancela todo lo programado. Cumple la regla de la constitución: toda escritura de un plan deja los avisos coherentes en el mismo flujo.
- Las duraciones de las tareas al editar se recalculan sin código nuevo: el paso 3 (`/plan/tareas`) ya vuelve a calcular la estimación pesimista de cada tarea elegida cada vez que se avanza (`aTareasDelBorrador`, FE-008). Si no se pasa por ese paso, se conservan las guardadas.
- **No se crean ni modifican tablas, columnas ni claves de ajustes** (ni hay migración): el esquema y el repositorio no cambian. Las notificaciones programadas **no se crean con tipos nuevos**: se reprograman al guardar una edición y se cancelan todas al cancelar el plan, con las funciones de FE-010.
- Coordinación con FE-013 (revisión): esta spec solo usa los estados `activo` y `cancelado` y no llama a `planes.terminar`. Cerrar el plan en el historial, la pregunta de puntualidad y las mediciones son de FE-013. FE-013 (spec pendiente) deja la ruta `/revision` y mantiene el plan `activo` pasada su `horaPlan` hasta revisarlo; esta pantalla enlaza a esa ruta desde la fase `pasado` (ver «Enlace a FE-013»), sin tocar su lógica. FE-012 decide cuándo abrir esta pantalla o la revisión al arrancar.

## Comportamiento

### Archivos

- `YaVoy_FRONT/src/calculo/planActivo.ts` (nuevo, puro): tipos, `armarPlanActivo` y `formatearCuentaAtras`. Reutiliza `formatearHora` y `TareaDelResultado` de `src/calculo/pasoResultado.ts`.
- `YaVoy_FRONT/src/app/plan-activo.tsx` (nuevo): ruta `/plan-activo`, fuera del layout `plan/` (no necesita borrador).
- `YaVoy_FRONT/src/app/plan/editar.tsx` (nuevo): ruta `/plan/editar`, parámetro `id`.
- `YaVoy_FRONT/src/asistente/borrador.ts`: `planId` y acción `cargarPlan`.
- `YaVoy_FRONT/src/app/plan/resultado.tsx`: modo edición y nuevo destino tras guardar.
- `YaVoy_FRONT/src/app/index.tsx`: botón provisional «Ver plan activo» (lo retira FE-012, como los demás provisionales).
- `YaVoy_FRONT/src/tema/textos.ts`: grupo `textos.planActivo` y claves nuevas en `textos.asistente` (ver «Textos»).
- `specs/mapa.md` y `specs/modelo.md`: se actualizan al cerrar (rutas nuevas, `Borrador.planId`, `planActivo.ts`; el modelo no cambia salvo anotar que `reemplazarActivo` y `cancelar` ya tienen consumidor).
- **No cambian** `src/datos/` (ni `reemplazarActivo` ni `cancelar`), `src/avisos/`, `src/calculo/horario.ts`, `src/app/_layout.tsx` ni `src/app/plan/_layout.tsx`.

### Lógica pura: `planActivo.ts`

```ts
export type FasePlan = 'antes' | 'preparando' | 'salida' | 'pasado';

export type EntradaPlanActivo = {
  horaPlan: number;
  margenMin: number;
  trayectoMin: number;
  colchonMin: number;
  tareas: readonly TareaDelResultado[];
  ahora: number;
};

export type FilaPlanActivo = {
  tareaId: number;
  nombre: string;
  duracionMin: number;
  inicio: string;           // HH:mm
  fin: string;              // HH:mm
  estado: 'hecha' | 'actual' | 'pendiente';
};

export type VistaPlanActivo = {
  fase: FasePlan;
  horaPlan: string;         // HH:mm
  horaEmpezar: string;
  horaSalida: string;
  filas: FilaPlanActivo[];
  msParaEmpezar: number | null;   // solo en 'antes'
  msParaSalir: number | null;     // en 'antes' y 'preparando'
  msParaElPlan: number | null;    // solo en 'salida'
  actual: { nombre: string; msRestantes: number } | null;       // solo en 'preparando'
  siguiente: { nombre: string; msParaEmpezar: number } | null;  // en 'preparando', null si la actual es la última
};

export function armarPlanActivo(entrada: EntradaPlanActivo): VistaPlanActivo;
export function formatearCuentaAtras(ms: number): string;
```

- `armarPlanActivo` llama a `calcularHorario` con `horaPlan: new Date(horaPlan)` y la misma entrada que `armarResultado`. Los `RangeError` de `calcularHorario` se propagan. No lee el reloj ni muta la entrada.
- **Fase.** Comparaciones sobre milisegundos, con el intervalo cerrado por la izquierda y abierto por la derecha, como en la lista de arriba. Si `horaSalida === horaPlan` (margen, trayecto y colchón a 0), no hay fase `salida`: de `preparando` se pasa a `pasado`. Si la suma de tareas es 0 min, no hay fase `preparando`.
- **Tarea actual.** En `preparando`, la que cumple `inicio <= ahora < fin`; `msRestantes = fin − ahora`. Las tareas con `fin <= ahora` son `hecha`, las posteriores `pendiente`. Con una tarea de 0 min (que `calcularHorario` admite) no puede ser actual. `siguiente` es la primera tarea posterior a la actual con `inicio > ahora`, con `msParaEmpezar = inicio − ahora`; `null` si la actual es la última.
- **Estados de las filas por fase.** En `antes` todas son `pendiente`; en `salida` y `pasado`, todas `hecha`.
- **Cuenta atrás.** `msParaEmpezar = horaEmpezar − ahora` (solo `antes`); `msParaSalir = horaSalida − ahora` (`antes` y `preparando`); `msParaElPlan = horaPlan − ahora` (solo `salida`). El resto de campos vale `null`. Todos son positivos en la fase en que se informan.
- **`formatearCuentaAtras(ms)`**: redondea hacia arriba a segundos enteros (`Math.ceil(ms / 1000)`, para que el reloj no muestre `0:00` con tiempo aún por delante), recorta a 0 si es negativo y devuelve `mm:ss` con minutos de dos cifras (`"05:07"`, `"12:34"`, `"00:00"`); a partir de 3600 s devuelve `h:mm:ss` (`"1:05:00"`). Lanza `RangeError` si `ms` no es un número finito.

### Pantalla `/plan-activo`

- Al ganar el foco (`useFocusEffect`, como FE-019) carga con `crearRepositorio(await abrirBase())`: `planes.obtenerActivo()`, `ajustes.leer()` y `destinos.obtener(plan.destinoId)` (que ve también destinos archivados). Usa el margen **actual** de ajustes, igual que `programarAvisosDelPlan` (FE-010) y que el resultado (FE-009).
- Estados de carga: `cargando`; `errorCarga` (texto de error y «Reintentar»); `sinPlan` si `obtenerActivo()` devuelve `null` (texto «No tienes ningún plan activo» y «Crear plan», que abre `/plan/hora`); `listo`.
- **Refresco.** En `listo` un `setInterval` de 1000 ms actualiza `ahora` con `Date.now()` y la vista se recalcula con `armarPlanActivo`; se limpia al desmontar, al perder el foco y al entrar en `pasado` (ahí no hay nada que contar). Al volver al primer plano tras estar en segundo plano la siguiente actualización (≤ 1 s) ya usa la hora real, porque cada tick lee `Date.now()`.
- **Contenido por fase.** Cabecera con nombre del plan (si lo tiene), destino y hora del plan, y debajo, según la fase:
  - `antes`: «Empiezas a las `horaEmpezar`», cuenta atrás grande `msParaEmpezar` («Faltan mm:ss para empezar») y, debajo, «Sales de casa a las `horaSalida`» con `msParaSalir`.
  - `preparando`: tarea `actual.nombre` y `actual.msRestantes` en grande; «Después: `siguiente.nombre`, en mm:ss», o «Es la última tarea» si `siguiente` es `null`; y «Para salir de casa: mm:ss» con `msParaSalir`.
  - `salida`: «¡Sal de casa ya!» y «Para la hora del plan: mm:ss» con `msParaElPlan`.
  - `pasado`: texto con humor «Tu plan ya pasó» (sin cuenta atrás). Ver «Enlace a FE-013».
  - En `antes`, `preparando` y `salida`: lista del horario (filas de `filas` con inicio–fin y minutos, marcando `actual`, `hecha` y `pendiente`) y la fila «Sal de casa a las `horaSalida`».
- **Botones.** «Editar» (en `antes`, `preparando` y `salida`; no en `pasado`) hace `router.push({ pathname: '/plan/editar', params: { id: String(plan.id) } })`. «Cancelar plan» está en todas las fases.
- **Cancelar.** «Cancelar plan» muestra en la propia pantalla (no un `Alert` nativo, como el borrado del perfil, FE-014) «¿Cancelar este plan?» con «Sí, cancelar» y «No». «No» vuelve a la vista normal sin cambios. «Sí, cancelar», con el botón deshabilitado mientras corre:
  1. `repo.planes.cancelar(plan.id)`. Si falla (`ErrorDatos`: el plan ya no está activo, u otro error), muestra «No he podido cancelar el plan» y deja el plan como estaba, sin tocar los avisos.
  2. `cancelarAvisosDelPlan(programadorExpo)`. Si lanza, el plan ya está `cancelado`; se muestra «Plan cancelado, pero no he podido quitar sus avisos: pueden sonar igualmente» y un único botón «Volver al inicio». Si no lanza, vuelve al inicio sin más.
  3. Vuelta al inicio con `router.dismissAll(); router.replace('/')`.
- La pantalla no usa `router.canGoBack()` ni manejadores propios del botón atrás.

### Editar: `/plan/editar` y borrador

```ts
// src/asistente/borrador.ts
export type Borrador = {
  planId: number | null;      // null al crear; el id del plan activo al editar
  nombre: string | null;
  horaPlan: number | null;
  destinoId: number | null;
  tareas: DatosPlan['tareas'];
};
export const BORRADOR_VACIO: Borrador = { planId: null, nombre: null, horaPlan: null, destinoId: null, tareas: [] };

export type AccionBorrador =
  | /* las actuales */
  | { tipo: 'cargarPlan'; plan: Plan };
```

- `reducirBorrador(…, { tipo: 'cargarPlan', plan })` devuelve `{ planId: plan.id, nombre: plan.nombre, horaPlan: plan.horaPlan, destinoId: plan.destinoId, tareas: plan.tareas.map(({ tareaId, duracionMin }) => ({ tareaId, duracionMin })) }`. `reiniciar` sigue devolviendo `BORRADOR_VACIO` (con `planId: null`). Las demás acciones conservan `planId`. `aDatosPlan` no cambia y no incluye `planId` (`DatosPlan` es el mismo).
- `src/app/plan/editar.tsx`: lee `id` con `useLocalSearchParams` y, una sola vez, `crearRepositorio(await abrirBase()).planes.obtenerActivo()`.
  - Si no hay plan activo, o su `id` no coincide con el parámetro, o `id` no es un entero, o la carga falla: `router.replace('/plan-activo')` (que mostrará `sinPlan` o el plan real) y no se toca el borrador.
  - Si coincide: `despachar({ tipo: 'cargarPlan', plan })`. Cuando el borrador ya tiene `planId === id` (efecto sobre `borrador.planId`, para no navegar antes de que el borrador esté listo), `router.replace('/plan/hora')`. Mientras tanto, muestra un indicador de carga.
- Los pasos 1 a 3 no cambian: parten del borrador ya cargado. El paso 1 (`hora.tsx`) conserva su regla (hoy, posterior a ahora): si la hora del plan ya pasó, `horaDelBorrador` ofrece la inicial. El botón «Atrás» del paso 1 vuelve a la pantalla anterior (`/plan-activo`) y, al desmontarse el layout `plan/`, el borrador se descarta.

### Paso 4 (`resultado.tsx`) en modo edición

- `const planId = borrador.planId`. Si `planId !== null`:
  - El botón principal dice `t.resultadoGuardarCambios` («Guardar cambios») en lugar de «Confirmar».
  - `crearYProgramar` llama a `repo.planes.reemplazarActivo(planId, datos)` en lugar de `planes.crear(datos, Date.now())`. Si falla, muestra `t.resultadoErrorEditar` («No he podido guardar los cambios. Inténtalo otra vez.») y deja la fase `horario`; no navega ni toca los avisos. En el caso de error de «ya hay un plan activo» (solo existe al crear) no se hace la comprobación de `obtenerActivo()`.
  - Tras guardar, programa con `programarAvisosDelPlan` con el `Plan` devuelto (que cancela los avisos anteriores antes de programar). El flujo de permisos (consulta, panel de explicación con «Continuar» / «Ahora no», fase `final` con los textos de FE-010) es **el mismo** que al crear.
- Destino tras guardar o «Seguir» (en ambos modos, crear y editar): `irAlInicio()` pasa a llamarse `irAlPlanActivo()` y hace

```ts
router.dismissAll();
router.replace('/plan-activo');
```

  Conserva `dismissAll()` antes del `replace` (FE-025): sin él, el botón atrás volvería a un paso del asistente con el borrador desmontado. Se retira el comentario provisional de FE-011 sobre el destino. El botón «Atrás» del paso 4 no cambia.
- La pantalla `/plan-activo` recarga al ganar el foco, así que muestra los datos nuevos tras editar aunque `replace` reutilice la instancia.

### Inicio provisional

`src/app/index.tsx` añade un botón secundario «Ver plan activo» (`textos.planActivo.abrir`) que hace `router.push('/plan-activo')`, para poder llegar a la pantalla hasta que FE-012 decida el arranque según el estado. Los botones provisionales existentes no cambian. FE-012 retira este botón junto con los demás.

### Textos

Los textos no necesitan spec (constitución); se nombran las claves para que la implementación y los tests coincidan. Español, tono cercano y con humor ligero, en `src/tema/textos.ts`:

- `textos.planActivo`: `abrir`, `titulo`, `sinPlan`, `crearPlan`, `errorCargar`, `reintentar`, `empiezasA` (`{hora}`), `faltaParaEmpezar`, `salesA` (`{hora}`), `ahoraToca` / `despues` (`{tarea}`) / `ultimaTarea`, `paraSalir`, `salYa`, `paraElPlan`, `planPasado`, `revisar`, `editar`, `cancelar`, `confirmarCancelar`, `siCancelar`, `noCancelar`, `errorCancelar`, `avisosNoQuitados`, `volverAlInicio`, y una `etiqueta` por estado de fila (`hecha`, `actual`, `pendiente`).
- `textos.asistente`: `resultadoGuardarCambios` y `resultadoErrorEditar`.

### Enlace a FE-013

- En la fase `pasado` la pantalla muestra, además de «Tu plan ya pasó», el botón «Revisar el plan» (`textos.planActivo.revisar`), que hace `router.push('/revision')`. La ruta `/revision` y la regla «se puede revisar cuando `ahora >= horaPlan`» (`revisionDisponible`) son de FE-013, que coincide con la frontera de la fase `pasado` de esta spec. FE-011 no importa `revision.ts` (la fase sale de `armarPlanActivo`) ni toca la ruta: si FE-011 se implementa antes que FE-013, el botón lleva a una ruta aún inexistente, así que en ese caso se añade en el mismo cambio que cree `/revision` o se implementa FE-013 primero.
- Un plan `pasado` sigue `activo` hasta que FE-013 lo termine; «Cancelar plan» sigue disponible y lo deja `cancelado` (FE-013: un plan cancelado no se revisa ni genera mediciones). Tras terminar la revisión FE-013 vuelve a `/`, y «Ver plan activo» mostrará `sinPlan`.
- Si la spec de FE-013 cambia la ruta o la regla de disponibilidad antes de implementar, esta spec se ajusta.

## Criterios

1. **Compilador, tests y lint.** `npm run typecheck`, `npm test` y `npm run lint` desde `YaVoy_FRONT` pasan para los archivos del cambio. (Compilador y tests.)
2. **Fases.** Tests de `armarPlanActivo` con horas fijas: plan a las 20:00, margen 10, trayecto 15 y colchón 5, tareas de 30 y 20 min (salida 19:30, empezar 18:40; tarea 1 de 18:40 a 19:10, tarea 2 de 19:10 a 19:30). `ahora` 18:39:59 → `antes`; 18:40:00 → `preparando` con la tarea 1 actual; 19:09:59 → tarea 1; 19:10:00 → tarea 2 (la frontera pertenece a la tarea que empieza); 19:29:59 → tarea 2; 19:30:00 → `salida`; 19:59:59 → `salida`; 20:00:00 → `pasado`. (Tests.)
3. **Tiempos.** Los tests comprueban `msParaEmpezar`, `msParaSalir`, `msParaElPlan`, `actual.msRestantes` y `siguiente.msParaEmpezar` en cada fase y que los campos que no corresponden valen `null`; `siguiente` es `null` en la última tarea; las filas tienen `hecha`/`actual`/`pendiente` correctos por fase. (Tests.)
4. **Casos límite.** Tests con margen, trayecto y colchón a 0 (no hay fase `salida`), con una tarea de 0 min (nunca es actual) y con `ahora` muy anterior y muy posterior al plan. Entradas inválidas propagan el `RangeError` de `calcularHorario`. (Tests.)
5. **`formatearCuentaAtras`.** Tests: `0` → `"00:00"`; `1` → `"00:01"` (redondeo hacia arriba); `59_000` → `"00:59"`; `65_000` → `"01:05"`; `3_599_000` → `"59:59"`; `3_600_000` → `"1:00:00"`; `3_900_000` → `"1:05:00"`; negativo → `"00:00"`; `NaN` e `Infinity` lanzan `RangeError`. (Tests.)
6. **Borrador.** Tests de `reducirBorrador`: `cargarPlan` fija `planId`, nombre, hora, destino y tareas (solo `tareaId` y `duracionMin`); `reiniciar` devuelve `BORRADOR_VACIO` con `planId: null`; las demás acciones conservan `planId`; `aDatosPlan` no incluye `planId`. Se actualizan los tests existentes de `BORRADOR_VACIO`. (Tests.)
7. **Repositorio sin cambios.** `git diff` no toca `src/datos/`. Los tests existentes de `reemplazarActivo` y `cancelar` siguen pasando sin modificarlos. (Tests y diff.)
8. **Cancelar y avisos.** Test con `ProgramadorAvisos` simulado y la base en memoria que reproduce el orden de la pantalla: `planes.cancelar` deja el plan `cancelado` y fuera de `obtenerActivo`, y `cancelarAvisosDelPlan` llama a `cancelarTodos` una vez. Si `planes.cancelar` falla (plan ya no activo), no se llama a `cancelarTodos`. Si `cancelarTodos` lanza, el plan sigue `cancelado`. La lógica de orquestación que use la pantalla se prueba así; no depende de React. (Tests.)
9. **Editar reprograma.** Test con la base en memoria y `ProgramadorAvisos` simulado: tras `reemplazarActivo` (hora, destino o tareas cambiadas) y `programarAvisosDelPlan` con el plan devuelto, el simulado recibe `cancelarTodos` y después los avisos del **nuevo** horario, ninguno del antiguo; el plan conserva `id`, `estado` y `creadoEn`. (Tests.)
10. **Recorrido web, cuenta atrás (dispositivo).** En una base limpia (`http://127.0.0.2:8081`, una sola pestaña, FE-023): completar el asistente con una hora del plan unos 15 min por delante, una tarea de 5 min y trayecto 0 con margen 5 y colchón 0 (ajustes y destino «En casa»), y confirmar. Se llega a `/plan-activo` (URL) y se ve la fase `antes` con «Empiezas a las…» y los tiempos bajando cada segundo; al pasar la hora de empezar se ve la tarea actual con su cuenta atrás y «Es la última tarea»; al llegar a la hora de salir, «¡Sal de casa ya!»; tras la hora del plan, «Tu plan ya pasó» con «Revisar el plan» (que abre `/revision` si FE-013 ya está implementada) y sin botón «Editar». Para no esperar, se admite crear el plan con un horario que ya esté en `preparando` (por ejemplo un plan a +8 min con tareas que sumen 20 min, lo que arranca en «ya vas tarde»). El botón atrás del navegador tras confirmar **no** vuelve a `/plan/...` (FE-025 sigue vigente).
11. **Recorrido web, editar (dispositivo).** Con un plan activo en `antes`: pulsar «Editar» abre `/plan/editar?id=N` y termina en `/plan/hora` con la hora y el nombre del plan ya rellenos; en el paso 2 el destino aparece elegido y en el 3 las tareas ya marcadas y en orden. Cambiar la hora, avanzar hasta el paso 4: el botón dice «Guardar cambios». Al pulsarlo se vuelve a `/plan-activo` con los datos nuevos (misma `id`, sin duplicar el plan) y atrás no vuelve al asistente. Con «Atrás» desde el paso 1 sin guardar, `/plan-activo` sigue mostrando el plan anterior. Lectura de la base (guía de validación): una sola fila `planes` con estado `activo`.
12. **Recorrido web, cancelar (dispositivo).** «Cancelar plan» muestra «¿Cancelar este plan?»; «No» no cambia nada; «Sí, cancelar» vuelve al inicio, y «Ver plan activo» muestra «No tienes ningún plan activo». La base tiene la fila con `estado = 'cancelado'` y ningún plan activo. En web `cancelarTodos` no hace nada (FE-010): la cancelación real de las notificaciones se anota como limitación y se demuestra con el test del criterio 8.
13. **Estados de error y vacío (dispositivo).** Con base limpia, «Ver plan activo» muestra `sinPlan` con «Crear plan». Abrir `/plan/editar?id=999` sin ese plan redirige a `/plan-activo` sin error en consola.
14. **Limitaciones de la web.** El sonido, la entrega en segundo plano y las alarmas exactas de los avisos que se reprograman al editar no se pueden demostrar en web; se anotan en «Verificación». No se hace ningún recorrido en el móvil (decisión del 2026-12-09).

## Fuera

- **La ruta `/revision`, la revisión del plan, mediciones, puntualidad, cerrar el plan en el historial y el listener de la notificación `revision`**: FE-013. FE-011 solo enlaza a `/revision` y no llama a `planes.terminar` ni a `cerrarRevision`.
- **Abrir la app directamente en esta pantalla según el estado**: FE-012. Aquí solo hay el botón provisional «Ver plan activo».
- **Cancelar los recordatorios extra al reaccionar** (FE-010 los dejó fijos): sigue sin haber identificadores de avisos, así que no se cancelan por separado.
- **Cuenta atrás en segundo plano o con la pantalla apagada**: la pantalla solo cuenta mientras está abierta; los avisos programados son los que despiertan a la usuaria.
- **Editar el plan sin pasar por el asistente** (cambios sueltos de una tarea o de la hora) y **mover el plan a otro día**: no.
- **Marcar tareas como hechas a mano**: la tarea actual sale solo del reloj.
- **Borrar el plan de la base** (hard delete): cancelar lo deja `cancelado` en el historial.
- **Pantalla de historial**: fuera de la v1.

## Verificación

Desde `YaVoy_FRONT`: `npm run typecheck` sin errores, `npm test` 33 suites y 374 tests en verde, `npm run lint` sin avisos. Recorridos en el navegador integrado con Metro en 8081, origen `http://127.0.0.10:8081` (base OPFS nueva), una sola pestaña. Ajustes por defecto (margen 10 min), destino «En casa» (0 + 0), tarea «Preparar bolso» de 5 min. En esta base el margen es 10, no 5; el recorrido es equivalente.

1. **Compilador, tests y lint.** Los tres comandos pasan (ver arriba). Resultado observado: 374 tests, 0 fallos.
2. **Fases.** `__tests__/calculo/planActivo.test.ts`: con plan a las 20:00, margen 10, trayecto 15, colchón 5 y tareas de 30 y 20 min, 18:39:59 `antes`; 18:40:00 `preparando` (Ducha); 19:09:59 Ducha; 19:10:00 Vestirse; 19:29:59 Vestirse; 19:30:00 `salida`; 19:59:59 `salida`; 20:00:00 `pasado`. Pasan.
3. **Tiempos.** Mismos tests: `msParaEmpezar`, `msParaSalir`, `msParaElPlan`, `actual.msRestantes` y `siguiente.msParaEmpezar` por fase, el resto `null`, `siguiente` `null` en la última tarea y estados `hecha`/`actual`/`pendiente` por fase. Pasan.
4. **Casos límite.** Tests con margen, trayecto y colchón a 0 (sin `salida`), tarea de 0 min (nunca actual), suma 0 min (sin `preparando`), `ahora` ±30 días y `RangeError` propagado (margen negativo, `horaPlan` NaN). Pasan.
5. **`formatearCuentaAtras`.** Los nueve casos de la spec (0, 1, 59 000, 65 000, 3 599 000, 3 600 000, 3 900 000, negativo; NaN e Infinity lanzan `RangeError`). Pasan.
6. **Borrador.** `__tests__/asistente/borrador.test.ts`: `cargarPlan` (solo `tareaId` y `duracionMin`), `reiniciar` con `planId: null`, el resto conserva `planId`, `aDatosPlan` sin `planId`; `BORRADOR_VACIO` actualizado. Pasan.
7. **Repositorio sin cambios.** `git diff --stat` no incluye nada de `src/datos/`; los tests de `reemplazarActivo` y `cancelar` existentes siguen en verde sin tocarlos.
8. **Cancelar y avisos.** `__tests__/avisos/cancelarPlan.test.ts` (base en memoria y `ProgramadorAvisos` simulado, mismo orden que la pantalla vía `cancelarPlanActivo`): plan `cancelado`, fuera de `obtenerActivo` y `cancelarTodos` una vez; plan ya no activo, devuelve `error` y no llama a `cancelarTodos`; `cancelarTodos` lanza, devuelve `avisosNoQuitados` y el plan sigue `cancelado`. Pasan.
9. **Editar reprograma.** Mismo archivo: tras `reemplazarActivo` con otra hora, nombre y tareas, `programarAvisosDelPlan` llama a `cancelarTodos` primero y programa solo avisos del nuevo horario (ninguno coincide en tipo e instante con los antiguos); el plan conserva `id`, `estado` y `creadoEn`. Pasa.
10. **Cuenta atrás (navegador).** Base nueva `127.0.0.10`. Asistente completo con hora 15:45 (a las 15:37, tarea de 5 min, empezar 15:30, así que ya vas tarde) y «Confirmar»: tras «Ahora no» y «Seguir» la URL es `/plan-activo` y se ve «¡Sal de casa ya!» con «Para la hora del plan: 07:24» y, 3 s después, `07:21`. El botón atrás del navegador llevó a `/` y no a `/plan/...`. Tras editarlo a las 16:00 (empezar 15:45, salir 15:50) se observó: `antes` a las 15:38:25 con «Empiezas a las 15:45», «Faltan 06:35 para empezar» y «Sales de casa a las 15:50 (11:35)» bajando cada segundo; `preparando` a las 15:45:43 con «Ahora toca: Preparar bolso», «04:18» y luego «04:16», «Es la última tarea» y «Para salir de casa: 04:16»; `salida` a las 15:50:22 con «¡Sal de casa ya!» y «Para la hora del plan: 09:38»; `pasado` a las 15:55:28 (tras editar la hora a 15:55) con «Tu plan ya pasó…» y «Revisar el plan», sin «Editar». «Revisar el plan» abrió `/revision` («¿Te has equivocado en algo?»). No se observó en el navegador el texto «Después: …» de `preparando` con más de una tarea (solo se recorrió con una tarea); lo cubre el criterio 3 con tests.
11. **Editar (navegador).** Con el plan en `antes`/`salida`, «Editar» abrió `/plan/editar?id=1` y terminó en `/plan/hora` con la hora (15:45) y el nombre «Cena» rellenos; el paso 2 mostró «En casa» elegido (borde resaltado) y el 3 «Preparar bolso» ya marcada. Se cambió la hora a 16:00; el paso 4 mostró el botón «Guardar cambios»; al pulsarlo (y «Ahora no» y «Seguir») se volvió a `/plan-activo` con «En casa a las 16:00» y atrás no regresó al asistente. «Editar» y «Atrás» en el paso 1 sin guardar dejó `/plan-activo` mostrando el plan anterior (16:00). Lectura de la base tras editar: una sola fila `planes` `{id:1, nombre:'Cena', hora_plan:1797260400000, estado:'activo', creado_en:1797259050420}` con su única fila de `plan_tareas`.
12. **Cancelar (navegador).** «Cancelar plan» mostró «¿Cancelar este plan?» con «Sí, cancelar» y «No»; «No» dejó la vista sin cambios (misma cuenta atrás). Con el plan en `pasado`, «Sí, cancelar» devolvió a `/` y «Ver plan activo» mostró «No tienes ningún plan activo» y «Crear plan». Lectura de la base: `{id:1, estado:'cancelado'}` y ningún plan activo. Limitación: en web `cancelarTodos` no hace nada (FE-010); la cancelación real de notificaciones solo se demuestra con el test del criterio 8.
13. **Vacío y error (navegador).** Con base limpia, `/plan-activo` mostró «No tienes ningún plan activo» y «Crear plan». `/plan/editar?id=999` terminó en `/plan-activo` (sin plan) sin ningún error de consola nuevo: el único error en consola es el de LogBox por `getLastNotificationResponse` (FE-026, ya anotado). El estado `errorCarga` y su «Reintentar» no se provocaron en el navegador; no están cubiertos por tests.
14. **Limitaciones de la web.** No se demuestran en web el sonido, la entrega en segundo plano ni las alarmas exactas de los avisos que se reprograman al editar: en web los permisos de avisos no están disponibles (siempre aparece la explicación y luego «Tu plan está guardado, pero sin permiso…») y `cancelarTodos` no hace nada. No se hizo ningún recorrido en el móvil (decisión del 2026-12-09).
