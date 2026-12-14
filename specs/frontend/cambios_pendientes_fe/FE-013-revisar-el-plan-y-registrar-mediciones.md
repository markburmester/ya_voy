# FE-013 — Revisar el plan terminado y registrar mediciones

Modelo: gpt-6.1-sol | claude-sonnet-5.5

## Explicación y base teórica

- Cuando llega la hora del plan, la usuaria puede abrir la **revisión**: «¿Te has equivocado en algo?». Es la forma en que la app aprende: corrige el tiempo de las tareas que no salieron como se esperaba, dice si llegó a tiempo y cuánto tarde, y puede corregir el trayecto del destino. Al terminar, el plan pasa a `terminado` y queda en el historial.
- **No hay estado de «revisión pendiente»** (`modelo.md`): el plan sigue `activo` hasta que se termina la revisión. «Se puede revisar» es lógica pura sobre `hora_plan`: `ahora >= horaPlan` (`revisionDisponible`). Las notificaciones y el inicio según el estado (FE-012) solo la ofrecen; esta spec deja la **ruta** `/revision` y la pulsación del aviso `revision`.
- **Solo las tareas cambiadas generan medición.** Una tarea cuenta como cambiada si los minutos que la usuaria deja en la revisión difieren de `plan_tareas.duracion_min` (la duración con la que se planificó). La medición guarda **los minutos editados**. Las demás no registran nada. `plan_tareas.duracion_min` no se modifica: es lo planificado, no lo medido.
- **Todo o nada.** Nada se guarda mientras se edita. «Terminar» escribe en **una sola transacción** las mediciones, el trayecto corregido (si cambió) y el cierre del plan (`estado = 'terminado'` y `minutos_tarde`). Si sale sin terminar, el plan sigue activo y lo editado se pierde. Eso evita planes medio revisados y no necesita borrador persistente.
- **Puntualidad obligatoria.** «Llegué a tiempo» guarda `minutos_tarde = 0`; «Llegué tarde» guarda `n ≥ 1`. En un plan `terminado` por revisión nunca queda `NULL`.
- **Corregir el trayecto cambia el destino para siempre** (`destinos.trayecto_min`): los planes futuros a ese destino usarán el nuevo. No se toca el colchón.
- **Coherencia de avisos** (constitución: toda escritura de un plan deja los avisos coherentes): al terminar se llama a `cancelarAvisosDelPlan` (FE-010), porque si se revisó pronto aún quedan programados, por ejemplo, el recordatorio de salida y la propia revisión.
- **Tocar el aviso.** La notificación `revision` ya lleva `datos: { tipo: 'revision', planId }` (FE-010). `_layout.tsx` navega a `/revision` cuando se pulsa, con una función pequeña y pura (`rutaDeAviso`); FE-011 podrá ampliarlo con los demás tipos.
- Cambios de datos: **no hay tablas, columnas ni claves de ajustes nuevas** (no hay migración). Se escribe en `mediciones`, `destinos.trayecto_min` y `planes.estado` / `planes.minutos_tarde`. Se cancelan las notificaciones programadas; no se programa ninguna.

### Coordinación con FE-011

FE-011 (`FE-011-mostrar-el-plan-activo-con-cuenta-atras.md`) se escribió a la vez y **no choca** con esta spec: en su fase `pasado` (`ahora >= horaPlan`, la misma frontera que `revisionDisponible`) enlaza a `/revision` con `router.push`, no llama a `planes.terminar` ni a `cerrarRevision`, y no toca `_layout.tsx` ni `src/avisos/`. Lo que FE-013 da por supuesto y FE-011 respeta:

- Un plan sigue `activo` después de su `horaPlan` hasta que se revisa; FE-011 puede mostrarlo en esa franja (p. ej. con un acceso a `/revision`), pero no lo cierra ni lo marca de otra forma. FE-013 **no toca** la pantalla del plan activo.
- «Cancelar» (FE-011) deja el plan `cancelado`: un plan cancelado no se revisa ni genera mediciones. Cancelar y reprogramar avisos cancelan también el aviso `revision`.
- La revisión usa `planes.cerrarRevision`, nuevo y propio; no cambia `terminar`, `cancelar` ni `reemplazarActivo`.

## Comportamiento

### Archivos

- `YaVoy_FRONT/src/calculo/revision.ts` (nuevo, puro): `revisionDisponible`, `armarCierreRevision`, `ajustarMinutosTarde`, tipos y rango.
- `YaVoy_FRONT/src/avisos/respuestaAviso.ts` (nuevo, puro): `rutaDeAviso`, `seguirRespuestasDeAviso` y las interfaces `FuenteRespuestas` y `RespuestaAviso`.
- `YaVoy_FRONT/src/avisos/revisionPlan.ts` (nuevo): `terminarRevisionDelPlan`. No importa `expo-notifications`.
- `YaVoy_FRONT/src/avisos/expo.ts`: se añade `fuenteRespuestasExpo`; lo ya existente no cambia.
- `YaVoy_FRONT/src/datos/repositorio.ts`: nuevo método `planes.cerrarRevision` y su tipo `CierreRevision`. `src/datos/tipos.ts`: se añade `CierreRevision`.
- `YaVoy_FRONT/src/app/revision.tsx` (nuevo): la pantalla, ruta `/revision`.
- `YaVoy_FRONT/src/app/_layout.tsx`: además del manejador en primer plano, que se queda, escucha la pulsación de una notificación (ver «Tocar el aviso»).
- `YaVoy_FRONT/src/tema/textos.ts`: grupo nuevo `textos.revision`.
- `YaVoy_FRONT/src/calculo/minutosOnboarding.ts`, `ajustes.ts` y `src/componentes/CampoMinutos.tsx`: se reutilizan sin cambios (`ajustarMinutos`, `SALTOS`, `RANGOS.trayectoMin`, `validarMinutos`, `CampoMinutos`).
- No cambia `src/avisos/` salvo el archivo nuevo, ni `src/asistente/`, ni `planes.terminar`/`cancelar`/`crear`/`reemplazarActivo`, ni el esquema, ni `src/app/index.tsx` (lo toca FE-012).

### Lógica pura: `revision.ts`

```ts
export const RANGO_MINUTOS_TARDE = { minimo: 1, maximo: 240 } as const;
export const MINUTOS_TARDE_INICIAL = 5;

export type Puntualidad =
  | { estado: 'sinResponder' }
  | { estado: 'aTiempo' }
  | { estado: 'tarde'; minutos: number };

export type EntradaCierre = {
  previstas: readonly { tareaId: number; duracionMin: number }[];
  editadas: Readonly<Record<number, number>>; // tareaId → minutos dejados en la revisión
  puntualidad: Puntualidad;
  trayectoActualMin: number;
  trayectoNuevoMin: number;
};

export type CierreRevision = {
  minutosTarde: number;
  mediciones: { tareaId: number; minutos: number }[];
  trayectoMin: number | null; // null = no cambia
};

export function revisionDisponible(horaPlan: number, ahora: number): boolean;
export function ajustarMinutosTarde(actual: number, salto: number): number;
export function armarCierreRevision(entrada: EntradaCierre): CierreRevision;
```

- `revisionDisponible`: `ahora >= horaPlan`, en milisegundos. Sin reloj interno.
- `ajustarMinutosTarde`: `actual + salto` acotado a `RANGO_MINUTOS_TARDE` (1 a 240).
- `armarCierreRevision`:
  - `minutosTarde`: 0 si `aTiempo`, `minutos` si `tarde`. Con `sinResponder` lanza `RangeError`; también si `minutos` no es entero o está fuera de `RANGO_MINUTOS_TARDE`.
  - `mediciones`: una por cada tarea de `previstas` (en su orden) cuyo valor en `editadas` existe y es **distinto** de su `duracionMin`. Los minutos son enteros entre `MINUTOS_MIN` y `MINUTOS_MAX` (1 a 180, `minutosOnboarding.ts`); si no, `RangeError`. Las tareas sin entrada en `editadas`, o con el mismo valor, no generan medición. Una `tareaId` en `editadas` que no está en `previstas` lanza `RangeError`.
  - `trayectoMin`: `trayectoNuevoMin` si difiere de `trayectoActualMin`; `null` si es igual. Entero entre `RANGOS.trayectoMin.minimo` y `.maximo`, o `RangeError`.
  - No muta la entrada ni lee el reloj.

### Respuesta a un aviso: `respuestaAviso.ts`

```ts
export function rutaDeAviso(datos: unknown): string | null;
```

Devuelve `'/revision'` si `datos` es un objeto con `tipo === 'revision'`; en cualquier otro caso (otro tipo, `undefined`, no objeto) devuelve `null`. No importa React ni Expo.

### Repositorio: `planes.cerrarRevision`

```ts
// src/datos/tipos.ts
export type CierreRevision = {
  minutosTarde: number;
  mediciones: { tareaId: number; minutos: number }[];
  trayectoMin: number | null;
};

// src/datos/repositorio.ts, dentro de `planes`
cerrarRevision(id: number, cierre: CierreRevision, medidaEn: number): Promise<void>;
```

En una sola transacción (`db.withTransactionAsync`), y sin escribir nada ante cualquier infracción (`ErrorDatos`, como el resto del repositorio):

1. El plan existe y está `activo` (`filaPlanActivo`).
2. `minutosTarde` es entero ≥ 0. Cada `mediciones[i].minutos` es entero ≥ 1 (misma validación que `mediciones.registrar`), y su `tareaId` pertenece al plan y no se repite. Si no, `ErrorDatos`.
3. Registra cada medición con `medidaEn` (el instante en que se termina la revisión, `Date.now()` en la pantalla; el repositorio no lee el reloj). Aunque la tarea esté archivada, se registra: `mediciones.registrar` ya lo permite.
4. Si `trayectoMin !== null`: lo escribe en `destinos.trayecto_min` del destino del plan (entero ≥ 0). Si el destino está **archivado**, no se escribe y no es un error (`destinos.actualizar` rechaza los archivados, pero aquí cerrar la revisión no debe fallar por eso).
5. `UPDATE planes SET estado = 'terminado', minutos_tarde = ?`.

Devuelve `void`. `planes.terminar` sigue igual y ya no lo usa la app (queda para quien lo necesite; no se elimina en esta spec).

### Pantalla: `revision.tsx`

Ruta `/revision`, sin parámetros: revisa **el plan activo**. Usa `Pantalla`, `Texto` y `Boton` (FE-016).

- **Carga.** `crearRepositorio(await abrirBase())`; `planes.obtenerActivo()` y `destinos.obtener(plan.destinoId)`. Si no hay plan activo o `revisionDisponible(plan.horaPlan, Date.now())` es falso: `router.replace('/')`. Si la lectura lanza o el destino es `null`: texto `errorCargar`. Mientras carga, texto `cargando`.
- **Título y subtítulo.** `textos.revision.titulo` («¿Te has equivocado en algo?») y, si el plan tiene nombre, ese nombre.
- **Tareas.** Una fila por tarea del plan, en su orden, con su nombre y los minutos previstos (`duracionMin`). Cada fila tiene el botón `corregir` («Me equivoqué»):
  - Al tocarlo la fila pasa a modo edición con los minutos iniciales igual a los previstos, y el stepper −5, −1, +1, +5 (`SALTOS` y `ajustarMinutos` de `minutosOnboarding.ts`, límites 1 a 180) y el botón `dejarComoEstaba` que vuelve la fila a no editada y borra su entrada de `editadas`.
  - Una fila cuyo valor editado es distinto de lo previsto se muestra marcada como cambiada («previsto X min → ahora Y min»). Si el valor editado vuelve a ser igual al previsto, deja de contar como cambiada (no genera medición) aunque siga en modo edición.
  - Al editar no se guarda nada.
- **Puntualidad.** Dos botones de elección `llegueATiempo` y `llegueTarde`. Con «tarde» aparece un stepper de minutos (−5, −1, +1, +5 con `ajustarMinutosTarde`, 1 a 240) que empieza en `MINUTOS_TARDE_INICIAL` (5). Vuelve a `sinResponder` al principio: no hay ninguna opción marcada de partida.
- **Trayecto.** `CampoMinutos` (FE-015) con etiqueta `trayecto` que incluye el nombre del destino, relleno con el `trayectoMin` actual del destino, `RANGOS.trayectoMin` y los errores de `validarMinutos` con `textoErrorMinutos`. Solo se usa si cambia: no hay botón propio.
- **«Terminar»** (`terminar`): deshabilitado mientras la puntualidad esté `sinResponder`, el trayecto no valide o haya una escritura en curso (`ocupado`). Al pulsarlo:
  1. `armarCierreRevision` con la entrada de la pantalla.
  2. `terminarRevisionDelPlan({ repo, programador: programadorExpo, planId: plan.id, cierre, ahora: Date.now() })` (ver abajo).
  3. Si devuelve `'error'`: texto `errorGuardar` en pantalla, sin navegar, sin haber guardado nada y con lo editado conservado para reintentar. Si devuelve `'ok'`: `router.replace('/')`.
- **Salir sin terminar.** «Atrás» (`atras`, y el botón atrás del sistema) vuelve (`router.back()` si `router.canGoBack()`, si no `router.replace('/')`) sin guardar: no hay confirmación ni diálogo de «¿perder los cambios?». El plan sigue activo y la revisión sigue disponible.
- **Un plan por vez.** No hay paso a revisar otro plan ni historial en pantalla.

### Orquestación del cierre: `revisionPlan.ts`

```ts
// src/avisos/revisionPlan.ts (nuevo; no importa expo-notifications)
export async function terminarRevisionDelPlan(args: {
  repo: Repositorio;
  programador: ProgramadorAvisos;
  planId: number;
  cierre: CierreRevision;
  ahora: number;
}): Promise<'ok' | 'error'>;
```

1. `repo.planes.cerrarRevision(planId, cierre, ahora)`. Si lanza: se registra con `console.error`, **no** se cancelan avisos y devuelve `'error'` (el plan sigue activo, con sus avisos).
2. Si tiene éxito: `cancelarAvisosDelPlan(programador)` (FE-010). Si **eso** lanza, se registra con `console.error` y se devuelve `'ok'`: el plan ya está cerrado y un aviso residual solo llevaría a `/revision`, que redirige a `/` al no haber plan activo.

### Tocar el aviso: `respuestaAviso.ts` y `_layout.tsx`

Para poder probarlo sin renderizar (el proyecto no tiene tests de componentes ni se añaden), la lógica va en `respuestaAviso.ts`, puro, junto a `rutaDeAviso`:

```ts
export type RespuestaAviso = { id: string; datos: unknown };

export interface FuenteRespuestas {
  escuchar(alRecibir: (respuesta: RespuestaAviso) => void): () => void; // devuelve la baja
  ultima(): Promise<RespuestaAviso | null>;                              // arranque en frío
}

export function seguirRespuestasDeAviso(
  fuente: FuenteRespuestas,
  navegar: (ruta: string) => void,
): () => void; // devuelve la baja
```

- `seguirRespuestasDeAviso` se suscribe con `escuchar` y consulta `ultima()` una vez. Cada respuesta con `rutaDeAviso(datos)` distinto de `null` llama a `navegar(ruta)`, **una sola vez por `id`** (la misma respuesta recibida por el listener y por `ultima()` no navega dos veces). Si `escuchar` o `ultima` lanzan o no existen, se registra con `console.error` y no se rompe nada. La baja cancela la suscripción y descarta una `ultima()` que llegue después.
- `src/avisos/expo.ts` añade `fuenteRespuestasExpo: FuenteRespuestas` con `Notifications.addNotificationResponseReceivedListener` y `Notifications.getLastNotificationResponse()`, traduciendo `respuesta.notification.request.identifier` a `id` y `respuesta.notification.request.content.data` a `datos`. En web puede no existir alguna de estas funciones: lo cubre el `try/catch` de arriba.
- `_layout.tsx`: un `useEffect` en `Layout` hace `return seguirRespuestasDeAviso(fuenteRespuestasExpo, (ruta) => router.push(ruta))` con el `router` de `expo-router`. El manejador en primer plano (`setNotificationHandler`) no cambia.

### Textos

Grupo `textos.revision` en `textos.ts`, con tono cercano y humor. Textos de partida (se pueden afinar al implementar sin spec; lo que manda es que existan las claves):

| Clave | Texto de partida |
|---|---|
| `titulo` | «¿Te has equivocado en algo?» |
| `ayuda` | «Toca la tarea en la que fallaste y dime cuánto tardaste de verdad. Si no cambias nada, no apunto nada.» |
| `cargando` | «Mirando tu plan…» |
| `errorCargar` | «No he podido cargar tu plan. Vuelve a abrir la revisión.» |
| `corregir` / `dejarComoEstaba` | «Me equivoqué» · «Lo dejo como estaba» |
| `previstoAhora` | «Previsto {previsto} min → ahora {ahora} min» |
| `minutos` | «{min} min» |
| `puntualidadPregunta` | «¿Llegaste a tiempo?» |
| `llegueATiempo` / `llegueTarde` | «Sí, a tiempo» · «Qué va, tarde» |
| `cuantoTarde` | «¿Cuánto tarde?» |
| `trayecto` | «Trayecto a {destino}» |
| `trayectoAyuda` | «Si el camino fue más largo o más corto, cámbialo y lo recordaré para la próxima.» |
| `terminar` / `atras` | «Terminar» · «Atrás» |
| `errorGuardar` | «No he podido guardar la revisión. Inténtalo otra vez.» |

Los tests del catálogo (`__tests__/tema-textos.test.ts`) comprueban que cada clave existe, no está vacía y que `{previsto}`, `{ahora}`, `{min}` y `{destino}` aparecen donde se indica y no quedan llaves sin sustituir.

## Criterios

1. **Cuándo se puede revisar.** `revisionDisponible(h, h − 1)` es falso; `revisionDisponible(h, h)` y `revisionDisponible(h, h + 3_600_000)` son verdaderos. (Test.)
2. **Solo cambian las modificadas.** `armarCierreRevision` con previstas Ducha 30, Vestirse 20 y Bolso 15 y `editadas` `{Vestirse: 28, Bolso: 15}` devuelve una sola medición `{Vestirse, 28}`; con `editadas` vacío, ninguna; el orden de `mediciones` es el de `previstas`. (Test.)
3. **Puntualidad.** `aTiempo` da `minutosTarde` 0; `tarde` con 12 da 12; `sinResponder`, `tarde` con 0, 241 o 3,5 lanzan `RangeError`. `ajustarMinutosTarde` acota a 1 y 240. (Test.)
4. **Trayecto.** `trayectoNuevoMin` igual al actual da `trayectoMin: null`; distinto, el nuevo; fuera de 0 a 240 o no entero, `RangeError`. (Test.)
5. **Validaciones y pureza.** Minutos editados 0, 181 o no enteros, o una `tareaId` ajena al plan, lanzan `RangeError`; la función no muta la entrada y da lo mismo repetida. (Test.)
6. **Repositorio: guarda todo.** Con `crearBaseEnMemoria()`, un plan activo con tres tareas y un destino con trayecto 25: `planes.cerrarRevision(id, { minutosTarde: 7, mediciones: [{Vestirse, 28}], trayectoMin: 40 }, t)` deja el plan `terminado` con `minutosTarde` 7, una fila en `mediciones` `(Vestirse, 28, t)` y las demás tareas sin filas, el destino con trayecto 40 (colchón intacto) y `plan_tareas.duracion_min` sin cambios. (Test.)
7. **Repositorio: a tiempo y sin cambios.** Con `minutosTarde` 0, `mediciones` vacío y `trayectoMin` `null`: el plan queda `terminado` con `minutosTarde` 0, sin mediciones nuevas y el destino igual. (Test.)
8. **Repositorio: todo o nada.** Con una medición válida y otra con una tarea ajena al plan, o con minutos 0, o con `tareaId` repetida, o un plan no activo o inexistente, o `minutosTarde` negativo o no entero: lanza `ErrorDatos` y el plan sigue `activo` sin `minutosTarde`, sin mediciones nuevas y con el trayecto sin cambiar. (Test.)
9. **Repositorio: destino archivado.** Con el destino del plan archivado después de crear el plan y `trayectoMin` 40: el cierre se completa y el trayecto del destino no cambia. (Test.)
10. **Las mediciones afectan a la estimación.** Tras cerrar con `{Vestirse, 28}`, `mediciones.ultimas` devuelve esa medición y `estimarPesimista` (FE-003) con ella da 28 como pesimista de Vestirse. (Test.)
11. **Un solo plan activo tras terminar.** Tras `cerrarRevision`, `planes.obtenerActivo()` es `null`, se puede `crear` otro plan y el cerrado aparece en `listarHistorial` como `terminado`. (Test.)
12. **Tocar el aviso.** `rutaDeAviso({ tipo: 'revision', planId: 3 })` da `'/revision'`; con `{ tipo: 'inicio', planId: 3 }`, `undefined`, `null`, una cadena o un objeto sin `tipo` da `null`. (Test.)
13. **Seguir respuestas.** `seguirRespuestasDeAviso` con una `FuenteRespuestas` simulada: una respuesta `revision` llama a `navegar('/revision')`; una de tipo `inicio` no navega; la misma `id` recibida por `escuchar` y por `ultima()` navega una sola vez; si `escuchar` o `ultima` lanzan no se propaga el error; la baja cancela la suscripción y una `ultima()` posterior no navega. (Test.)
13b. **Fuente con Expo.** `fuenteRespuestasExpo` con `expo-notifications` simulado traduce `identifier` y `content.data` y devuelve la baja del listener. (Test.)
14. **Textos.** Las claves de `textos.revision` existen, no están vacías y los marcadores aparecen donde se indica. (Test.)
15. **Compilador, tests y lint.** `npm run typecheck`, `npm test` y `npm run lint` desde `YaVoy_FRONT` pasan. Los tests de FE-010 siguen en verde.
16. **Revisión del diff.** `revision.ts` no importa `react`, `react-native`, `expo-*` ni `src/datos/`; `respuestaAviso.ts` y `revisionPlan.ts` tampoco importan `expo-notifications`; solo `expo.ts` lo toca; el esquema y `planes.terminar`, `cancelar`, `crear`, `reemplazarActivo` no cambian.
17. **Recorrido web: revisión sin cambios.** (navegador, `http://127.0.0.1:8081`, una sola pestaña por FE-023.) Crear un plan con la primera hora que acepte el asistente y esperar a que pase su `horaPlan`; abrir `http://127.0.0.1:8081/revision`: se ven las tareas con sus minutos y los botones «Me equivoqué». «Terminar» está deshabilitado hasta elegir «Sí, a tiempo» o «Qué va, tarde»; al elegir «a tiempo» y pulsar «Terminar» vuelve a `/`, y al leer la base el plan está `terminado` con `minutos_tarde` 0 y `mediciones` sigue vacía.
18. **Recorrido web: con cambios.** Con otro plan (otro origen, `http://127.0.0.2:8081`, por tener base limpia) pasado su `horaPlan`: «Me equivoqué» en una tarea y +5; «Qué va, tarde» con 12 minutos; cambiar el trayecto a 40; «Terminar». En la base: una fila en `mediciones` para esa tarea con los minutos editados, `minutos_tarde` 12 y `trayecto_min` 40 en el destino. Volver a abrir `/revision` redirige a `/`.
19. **Antes de la hora y sin plan.** Con un plan activo cuya `horaPlan` aún no ha llegado, y con la base sin plan, abrir `/revision` redirige a `/` sin romper la pantalla. (Recorrido web.)
20. **Salir sin terminar.** Editar una tarea y el trayecto, pulsar «Atrás»: el plan sigue `activo`, `mediciones` y `destinos` sin cambios. (Recorrido web, leyendo la base.)
21. **Orquestación del cierre.** `terminarRevisionDelPlan` con la base en memoria y un `ProgramadorAvisos` simulado: éxito → `'ok'`, plan `terminado` y una llamada a `cancelarTodos`; `cerrarRevision` lanzando (p. ej. plan no activo) → `'error'`, sin llamar a `cancelarTodos`; `cancelarTodos` lanzando tras el éxito → `'ok'` con el plan ya `terminado`. La pantalla muestra `errorGuardar` solo con `'error'` (revisión de código). (Test.)
22. **Limitación.** El navegador no programa ni entrega notificaciones: **no se puede probar tocar el aviso `revision` en web** (los criterios 13 y 13b lo cubren con simulados) ni que el arranque en frío desde la notificación abra la revisión en Android, ni que se cancelen de verdad los avisos del sistema al terminar. Se anota en «Verificación». No hay criterios `(dispositivo)`.

## Fuera

- La pantalla de inicio según el estado y llevar a la revisión desde ahí (FE-012); esta spec solo deja la ruta `/revision`. No hay botón provisional en el inicio.
- La pantalla del plan activo, la cuenta atrás, editar y cancelar el plan (FE-011), y mostrar allí un acceso a la revisión.
- Pantalla de historial de planes (fuera de la v1) y revisar planes terminados o cancelados.
- Guardar un borrador de la revisión o pedir confirmación al salir; borrar o deshacer mediciones tras terminar.
- Corregir el colchón del destino, el margen o el preaviso, o cambiar `plan_tareas.duracion_min`.
- Cambiar la estimación inicial de la tarea (perfil, FE-014) a partir de las mediciones; la pesimista (FE-003) ya las usa.
- Medir tareas que no estaban en el plan, o más de una medición por tarea y revisión.
- Revisar un plan antes de su hora, o un plan de otro día.
- Cambios en el esquema, en `planes.terminar`, en `programarAvisosDelPlan` o en el canal de avisos; manejar al tocar otros tipos de aviso.
- Pedir un cambio de tarea «en directo» durante el plan (FE-011).
