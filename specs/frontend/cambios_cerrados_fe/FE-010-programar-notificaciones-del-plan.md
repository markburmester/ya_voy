# FE-010 — Programar las notificaciones locales del plan activo

Modelo: gpt-6.1-sol | claude-sonnet-5.5

## Explicación y base teórica

- Al confirmar un plan (FE-009), la app programa en el propio teléfono, con `expo-notifications`, los avisos que lo acompañan: preaviso, inicio, cambio de cada tarea, salida, dos recordatorios extra y la revisión una hora después de la hora del plan. No hay servidor ni push remoto.
- Se separa en tres capas para poder probarlo sin móvil:
  - **Lógica pura** (`programacion.ts`): dado un plan y los ajustes, devuelve la lista de avisos con su instante y su texto. No importa React ni Expo y recibe `ahora` inyectado.
  - **Interfaces** `ProgramadorAvisos` y `GestorPermisos`: lo único que toca `expo-notifications`. En los tests se sustituyen por simulados.
  - **Orquestación** (`avisosPlan.ts`): `programarAvisosDelPlan` y `cancelarAvisosDelPlan`, que FE-011 llamará al editar y cancelar el plan. Aquí solo se engancha «Confirmar».
- **Cancelar = cancelar todo lo programado.** No se guardan identificadores de avisos: la app solo programa avisos del plan activo (que es único), así que `cancelAllScheduledNotificationsAsync` deja el estado coherente sin tabla ni columna nueva. Por la misma razón, reprogramar es cancelar todo y programar de nuevo: `programarAvisosDelPlan` ya lo hace.
- **Los avisos que ya quedaron en el pasado se descartan.** Un plan con prisa se crea igual (FE-009) y solo se programan los avisos que aún están por llegar. El texto de «ya vas tarde» del resultado ya avisó a la usuaria.
- **Los recordatorios extra son fijos.** Una notificación local no sabe si la usuaria reaccionó al aviso principal, así que el recordatorio se programa siempre, 5 min después del inicio y 5 min después de la salida. Cancelarlo al reaccionar necesitaría la pantalla de plan activo (FE-011).
- **Permisos.** Con Android 13+ hace falta `POST_NOTIFICATIONS` (diálogo del sistema) y, para que los avisos lleguen a su hora exacta, `SCHEDULE_EXACT_ALARM` (Ajustes del sistema, «Alarmas y recordatorios»). Se piden al pulsar «Confirmar» solo si faltan, con una explicación previa en pantalla. Sin permiso de notificaciones el plan se guarda igual, pero sin avisos, y se dice. Sin alarmas exactas los avisos se programan igualmente y pueden llegar con retraso.
- **Sonido.** Se usa el sonido por defecto del sistema, que es el que tiene el canal `avisos` de ENT-002. El sonido propio es **ENT-004**, con otro canal.
- **No se crean ni modifican tablas, columnas ni claves de ajustes.** Se programan notificaciones locales (hasta 6 + una por tarea a partir de la segunda) y se cancelan todas antes de programar. Se retira el botón provisional «Probar aviso» y `pruebaAviso.ts` de ENT-002.

## Comportamiento

### Archivos

- `YaVoy_FRONT/src/avisos/programacion.ts` (nuevo, puro): tipos y `armarAvisos`.
- `YaVoy_FRONT/src/avisos/avisosPlan.ts` (nuevo): interfaces `ProgramadorAvisos` y `GestorPermisos`, `programarAvisosDelPlan` y `cancelarAvisosDelPlan`. No importa `expo-notifications`.
- `YaVoy_FRONT/src/avisos/expo.ts` (nuevo): `programadorExpo` y `permisosExpo`, las implementaciones con `expo-notifications`.
- `YaVoy_FRONT/src/avisos/pruebaAviso.ts`: se elimina.
- `YaVoy_FRONT/src/app/index.tsx`: se retira el botón «Probar aviso», su estado y el import de `pruebaAviso`. El resto de botones no cambia.
- `YaVoy_FRONT/src/app/plan/resultado.tsx`: nuevo flujo de «Confirmar» (ver «Pantalla»).
- `YaVoy_FRONT/src/tema/textos.ts`: grupo `textos.avisos` (se retiran `probar`, `programado`, `sinPermiso`, `tituloPrueba` y `cuerpoPrueba`) y claves nuevas `resultado…` en `textos.asistente` (ver «Textos»).
- `YaVoy_FRONT/src/avisos/canal.ts`: no cambia. `src/app/_layout.tsx`: no cambia (el manejador en primer plano se queda).
- No cambia `src/datos/` ni `src/calculo/`.

### Lógica pura: `programacion.ts`

```ts
export type TipoAviso =
  | 'preaviso' | 'inicio' | 'tarea' | 'salida'
  | 'recordatorioInicio' | 'recordatorioSalida' | 'revision';

export type AvisoProgramable = {
  tipo: TipoAviso;
  instante: number;   // ms desde 1970
  titulo: string;
  cuerpo: string;
  datos: { tipo: TipoAviso; planId: number };
};

export type EntradaAvisos = {
  planId: number;
  horaPlan: number;
  margenMin: number;
  trayectoMin: number;
  colchonMin: number;
  preavisoMin: number;
  tareas: readonly { nombre: string; duracionMin: number }[];
  ahora: number;
};

export const MINUTOS_RECORDATORIO = 5;
export const MINUTOS_REVISION = 60;
export const MARGEN_FUTURO_MS = 5_000;

export function armarAvisos(entrada: EntradaAvisos): AvisoProgramable[];
```

`armarAvisos` llama a `calcularHorario` (FE-002) con la misma entrada que usa FE-009 (`horaPlan: new Date(horaPlan)`) y construye, con `H` = el horario:

| Tipo | Instante | Se incluye |
|---|---|---|
| `preaviso` | `horaEmpezar − preavisoMin` | solo si `preavisoMin > 0` |
| `inicio` | `horaEmpezar` | siempre |
| `tarea` | `inicio` de la tarea `i`, para `i ≥ 1` | una por cada tarea a partir de la segunda, con su nombre; la primera la cubre `inicio` y el fin de la última lo cubre `salida` |
| `salida` | `horaSalida` | siempre |
| `recordatorioInicio` | `horaEmpezar + 5 min` | siempre |
| `recordatorioSalida` | `horaSalida + 5 min` | siempre |
| `revision` | `horaPlan + 60 min` | siempre |

- **Pasados.** Se descartan los avisos con `instante <= ahora + MARGEN_FUTURO_MS`: no se programa nada que se dispare al instante. Es una resta de milisegundos, sin segundos redondeados.
- **Orden.** El resultado va ordenado por `instante` ascendente y, a igualdad, en el orden de la tabla.
- **Textos.** `titulo` y `cuerpo` salen de `textos.avisos` (ver «Textos»), con `{min}` = `preavisoMin` en el preaviso y `MINUTOS_RECORDATORIO` en los recordatorios, y `{tarea}` = el nombre de la tarea en `tarea`. Un solo texto por tipo, sin variantes al azar: la función es determinista.
- Sin tareas, no hay avisos `tarea`; el resto sale igual. `datos` lleva el `tipo` y el `planId` (FE-013 usará la `revision` para abrir la revisión desde la notificación).
- No lee el reloj ni muta la entrada. Las validaciones de `calcularHorario` (`RangeError`) se propagan; `preavisoMin` negativo o no entero lanza `RangeError` con el mismo criterio.

### Interfaces y orquestación: `avisosPlan.ts`

```ts
export type EstadoPermisos = { notificaciones: boolean; alarmasExactas: boolean };

export interface GestorPermisos {
  consultar(): Promise<EstadoPermisos>;
  pedir(): Promise<EstadoPermisos>;
}

export interface ProgramadorAvisos {
  programar(aviso: AvisoProgramable): Promise<void>;
  cancelarTodos(): Promise<void>;
}

export type ResultadoAvisos =
  | { estado: 'programados'; cantidad: number; alarmasExactas: boolean }
  | { estado: 'sin-permiso' }
  | { estado: 'error' };

export function permisosCompletos(estado: EstadoPermisos): boolean;

export async function programarAvisosDelPlan(args: {
  plan: Plan;
  repo: Repositorio;
  programador: ProgramadorAvisos;
  permisos: GestorPermisos;
  ahora: number;
}): Promise<ResultadoAvisos>;

export async function cancelarAvisosDelPlan(programador: ProgramadorAvisos): Promise<void>;
```

- `permisosCompletos` es `notificaciones && alarmasExactas`.
- `programarAvisosDelPlan`, en este orden:
  1. `permisos.consultar()`. Si lanza, se trata como `{ notificaciones: false, alarmasExactas: false }`.
  2. Si `notificaciones` es `false`: `programador.cancelarTodos()` (por si había avisos de antes) y devuelve `{ estado: 'sin-permiso' }`.
  3. Lee de la base `repo.ajustes.leer()` (`margenMin`, `preavisoMin`) y `repo.destinos.obtener(plan.destinoId)` (`trayectoMin`, `colchonMin`; `obtener` devuelve también destinos archivados). Si el destino es `null` o algo lanza, devuelve `{ estado: 'error' }` sin tocar lo programado.
  4. `armarAvisos` con `plan.id`, `plan.horaPlan`, las tareas de `plan.tareas` (`nombre`, `duracionMin`) y `ahora`.
  5. `programador.cancelarTodos()` y, en el orden de la lista, `programador.programar(aviso)` por cada uno.
  6. Si cualquiera de los pasos 4 o 5 lanza: se registra con `console.error`, se intenta `cancelarTodos()` otra vez (si también falla, se registra) para no dejar avisos a medias, y devuelve `{ estado: 'error' }`.
  7. Devuelve `{ estado: 'programados', cantidad, alarmasExactas }` con `cantidad` = avisos programados (puede ser 0 si todos quedaron en el pasado) y `alarmasExactas` el valor consultado.
- Programar siempre cancela antes: sirve tanto para el alta como para reprogramar tras editar (FE-011). No cambia el plan ni la base.
- `cancelarAvisosDelPlan` llama a `programador.cancelarTodos()` y deja propagar el error (FE-011 decide qué hacer). Cancelar sin nada programado no es un error.

### Implementación con Expo: `expo.ts`

```ts
export const programadorExpo: ProgramadorAvisos;
export const permisosExpo: GestorPermisos;
```

- `programadorExpo.programar(aviso)`: `await crearCanalAvisos()` y `Notifications.scheduleNotificationAsync({ content: { title: aviso.titulo, body: aviso.cuerpo, sound: true, data: aviso.datos }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(aviso.instante), channelId: CANAL_AVISOS } })`.
- `programadorExpo.cancelarTodos()`: `Notifications.cancelAllScheduledNotificationsAsync()`.
- `permisosExpo.consultar()`: `Notifications.getPermissionsAsync()` para `notificaciones` (`granted`). Para `alarmasExactas`: en Android, `getExactAlarmPermissionsAsync().granted`; fuera de Android, `true` (no aplica). Se comprueba con `Platform.OS`.
- `permisosExpo.pedir()`: `await crearCanalAvisos()` (el diálogo de Android 13+ solo aparece si ya hay un canal; ENT-002), `Notifications.requestPermissionsAsync()` y, solo en Android y solo si las notificaciones se concedieron y las alarmas exactas no, `Notifications.requestExactAlarmPermissionsAsync()` (abre los ajustes del sistema). Devuelve el estado resultante volviendo a consultar.
- Si los tipos instalados de `expo-notifications` no exponen alguna de esas funciones con esos nombres, se para, se anota aquí y se pregunta (ENT-002 ya usa `getExactAlarmPermissionsAsync` y `requestExactAlarmPermissionsAsync`).
- No se pide la exclusión de la optimización de batería ni se abren los ajustes por otra vía.

### Pantalla: `resultado.tsx`

Sustituye `confirmar()` de FE-009 por este flujo, con el guard `ocupado` y sin cambiar la carga ni el contenido de la pantalla. Se añade un estado de fase: `'horario'` (normal), `'explicacion'` y `'final'`.

1. **Antes de crear.** `permisosExpo.consultar()` (si lanza, se toma como sin permisos). Si `permisosCompletos` es `false` y aún no se ha mostrado la explicación en esta pantalla, pasa a la fase `'explicacion'` y no crea nada.
2. **Fase `'explicacion'`.** Reemplaza el horario por un panel con `avisosExplicacionTitulo`, `avisosExplicacion` y dos botones: «Continuar» (`avisosContinuar`) que ejecuta `permisosExpo.pedir()` y sigue en el paso 3, y «Ahora no» (`avisosAhoraNo`, secundario) que sigue en el paso 3 sin pedir nada. Si `pedir()` lanza, se registra y se sigue en el paso 3. Ambos botones se deshabilitan mientras dura (`ocupado`).
3. **Crear.** Igual que FE-009: `repo.planes.crear(datos, Date.now())` con sus mismos errores (`resultadoErrorYaActivo`, `resultadoErrorConfirmar`), sin navegar y conservando el borrador. Si falla, no se programa nada. Tras un fallo y un nuevo toque de «Confirmar» la explicación no se vuelve a mostrar.
4. **Programar.** Con el `Plan` que devuelve `planes.crear`, justo antes de la navegación (el enganche que dejó FE-009): `programarAvisosDelPlan({ plan, repo, programador: programadorExpo, permisos: permisosExpo, ahora: Date.now() })`.
5. **Resultado.**
   - `programados` con `alarmasExactas` verdadero y `cantidad > 0`, o `cantidad` 0: va al inicio (`router.replace('/')`, como en FE-009; FE-025 puede cambiar el destino). Si `cantidad` es 0 no hay nada que decir: el plan ya iba tarde.
   - `programados` con `alarmasExactas` falso y `cantidad > 0`: fase `'final'` con `avisosSinAlarmaExacta`.
   - `sin-permiso`: fase `'final'` con `avisosSinPermiso`.
   - `error`: fase `'final'` con `avisosErrorProgramar`.
6. **Fase `'final'`.** Muestra el texto elegido y un único botón «Seguir» (`avisosSeguir`) que va al inicio (`router.replace('/')`). El plan **ya está guardado y activo**: no hay botón «Confirmar» (un segundo `crear` fallaría por el índice único) ni se deshace el plan por no haber avisos.
7. **No cambia:** el guard `ocupado`, la carga, el contenido del horario ni los textos de FE-009.

### Textos

Claves nuevas (el texto exacto puede afinarse al implementar sin spec; lo que manda es que existan, el tono con humor y los marcadores indicados).

`textos.avisos` (marcadores entre llaves):

| Clave | Texto de partida |
|---|---|
| `preavisoTitulo` / `preavisoCuerpo` | «Ojo, que se acerca» · «En {min} min toca empezar a prepararte. Ve despidiéndote del sofá» |
| `inicioTitulo` / `inicioCuerpo` | «¡A prepararse!» · «Es la hora: empieza ya. Cada minuto cuenta» |
| `tareaTitulo` / `tareaCuerpo` | «Cambio de tarea» · «Ya deberías estar con: {tarea}. ¡Sin escaquearse!» |
| `salidaTitulo` / `salidaCuerpo` | «¡Sal de casa ya!» · «Llaves, móvil y a la calle. El plan no se espera» |
| `recordatorioInicioTitulo` / `recordatorioInicioCuerpo` | «¿Sigues ahí?» · «Hace {min} min que tocaba empezar. Suelta el móvil y arranca» |
| `recordatorioSalidaTitulo` / `recordatorioSalidaCuerpo` | «¡Que sales tarde!» · «Han pasado {min} min de la hora de salir. A la puerta, ya» |
| `revisionTitulo` / `revisionCuerpo` | «¿Qué tal fue?» · «Cuéntame si te equivocaste en algún tiempo y afino tus cálculos» |

`textos.asistente` (prefijo `avisos…`):

| Clave | Texto de partida |
|---|---|
| `avisosExplicacionTitulo` | «Para avisarte a tiempo» |
| `avisosExplicacion` | «Necesito tu permiso para mandarte avisos y, en Android, para que lleguen a su hora exacta. Sin ellos, el plan se guarda pero tendrás que mirar el reloj tú sola.» |
| `avisosContinuar` / `avisosAhoraNo` / `avisosSeguir` | «Continuar» · «Ahora no» · «Seguir» |
| `avisosSinPermiso` | «Tu plan está guardado, pero sin permiso no te avisaré de nada. Puedes darlo en los ajustes del sistema.» |
| `avisosSinAlarmaExacta` | «Tu plan está guardado. Sin el permiso de alarmas exactas, los avisos pueden llegar con retraso.» |
| `avisosErrorProgramar` | «Tu plan está guardado, pero no he podido programar los avisos.» |

Se retiran de `textos.avisos` las claves del botón de prueba. Los tests del catálogo (`__tests__/tema-textos.test.ts`) se actualizan: cada pareja título/cuerpo existe y no está vacía; los marcadores `{min}` y `{tarea}` aparecen donde se indica y no hay otros.

## Criterios

1. **Qué avisos.** `armarAvisos` con plan 20:00, margen 10, trayecto 25, colchón 5, preaviso 10, tareas «Ducha» 30, «Vestirse» 20 y «Bolso» 15 y `ahora` a las 12:00 devuelve, en este orden y con estos instantes: `preaviso` 18:05, `inicio` 18:15, `recordatorioInicio` 18:20, `tarea` «Vestirse» 18:45, `tarea` «Bolso» 19:05, `salida` 19:20, `recordatorioSalida` 19:25, `revision` 21:00. Cada uno con su `titulo`, `cuerpo` y `datos` (`tipo`, `planId`). (Test.)
2. **Preaviso 0.** Con `preavisoMin` 0 no hay `preaviso`; el resto es igual. (Test.)
3. **Una sola tarea y sin tareas.** Con una tarea no hay avisos `tarea`; con la lista vacía tampoco y el resto sale igual. (Test.)
4. **Pasados descartados.** Con el caso del criterio 1 y `ahora` a las 18:40: no están `preaviso`, `inicio` ni `recordatorioInicio`; sí `tarea` «Vestirse». Con `ahora` exactamente 5 s antes de un aviso se descarta; 5 s y 1 ms antes se conserva. Con `ahora` posterior a todos, devuelve lista vacía. (Test.)
5. **Textos.** `{min}` vale `preavisoMin` en el preaviso y 5 en los recordatorios; `{tarea}` el nombre de la tarea; ningún título ni cuerpo conserva llaves sin sustituir. (Test.)
6. **Pura.** `armarAvisos` da lo mismo en llamadas repetidas y no muta la entrada; un margen negativo, una duración no entera o un `preavisoMin` negativo lanzan `RangeError`. (Test.)
7. **Programar.** `programarAvisosDelPlan` con permisos concedidos, un plan activo creado con `crearBaseEnMemoria()` y un `ProgramadorAvisos` simulado: llama a `cancelarTodos` una vez antes del primer `programar`, programa exactamente los avisos de `armarAvisos` con los ajustes y el destino de la base, en orden, y devuelve `programados` con `cantidad` y `alarmasExactas` correctos. (Test.)
8. **Reprogramar.** Llamarla dos veces seguidas (como al editar) cancela antes de cada programación y deja programados solo los avisos de la segunda llamada. (Test.)
9. **Cancelar.** `cancelarAvisosDelPlan` llama una vez a `cancelarTodos`; si el simulado lanza, el error se propaga. (Test.)
10. **Sin permiso.** Con `notificaciones` `false` (o `consultar` lanzando): devuelve `sin-permiso`, llama a `cancelarTodos` y nunca a `programar`. (Test.)
11. **Errores.** Si `programar` lanza a mitad: devuelve `error` y se ha llamado de nuevo a `cancelarTodos`, sin dejar lo anterior. Si el destino no existe: devuelve `error` sin llamar a `programar` ni a `cancelarTodos`. Si `cancelarTodos` también lanza en la limpieza, sigue devolviendo `error`. (Test.)
12. **Sin alarma exacta.** Con `alarmasExactas` `false` y notificaciones concedidas, programa igual y devuelve `alarmasExactas: false`. (Test.)
13. **Implementación con Expo.** Con `jest.mock('expo-notifications')`: `programadorExpo.programar` crea el canal y llama a `scheduleNotificationAsync` con `title`, `body`, `sound: true`, `data`, `trigger.type` `DATE`, `date` igual al instante y `channelId` `'avisos'`; `cancelarTodos` llama a `cancelAllScheduledNotificationsAsync`. `permisosExpo.consultar` en Android combina `getPermissionsAsync` y `getExactAlarmPermissionsAsync`; fuera de Android pone `alarmasExactas` a `true`. `pedir` crea el canal antes de pedir, pide las alarmas exactas solo en Android con notificaciones concedidas y sin ellas, y no las pide si ya están. (Test.)
14. **Retirada.** No quedan `pruebaAviso.ts`, el botón «Probar aviso» ni sus textos; ningún archivo los importa. `canal.ts` y su test siguen. (Test, compilador y `grep`.)
15. **Textos.** Las claves nuevas existen con los marcadores indicados (criterio de «Textos»). (Test.)
16. **Compilador, tests y lint.** `npm run typecheck`, `npm test` y `npm run lint` desde `YaVoy_FRONT` pasan. Los tests de FE-009 siguen en verde. Se arrancan los tipos de rutas si hace falta.
17. **Revisión del diff.** `programacion.ts` y `avisosPlan.ts` no importan `expo-notifications`, `react` ni `react-native`; solo `expo.ts` toca `expo-notifications`; `src/datos/` y `src/calculo/` no cambian.
18. **Recorrido web: explicación y sin permiso** (navegador, `http://127.0.0.1:8081`, una sola pestaña por FE-023). En web las notificaciones no se conceden. Crear un plan hasta `/plan/resultado` y pulsar «Confirmar»: aparece el panel de explicación sin haber creado el plan. «Ahora no» crea el plan, muestra `avisosSinPermiso` y «Seguir», y «Seguir» va a `/`. No hay errores nuevos en consola. En `/` ya no aparece «Probar aviso».
19. **Recorrido web: «Continuar».** Con otro plan (otro origen, `http://127.0.0.2:8081`, por tener base limpia): «Continuar» no rompe la pantalla, pide los permisos (que el navegador puede denegar) y termina en `avisosSinPermiso` y «Seguir», con el plan guardado. (Recorrido web.)
20. **Plan ya activo.** Con un plan activo, «Confirmar» sigue mostrando `resultadoErrorYaActivo`, no navega y no llama a los avisos. (Recorrido web; con la explicación ya vista.)
21. **Limitación.** El navegador no concede permisos de Android ni programa notificaciones de verdad: no demuestra que suenen, que lleguen a su hora (alarmas exactas), que sobrevivan a cerrar la app o al reinicio, ni el comportamiento de los fabricantes con ahorro de batería. La programación se demuestra con los tests y los simulados (criterios 7 a 13). Se anota en «Verificación»; no hay criterios `(dispositivo)`.

## Fuera

- Pantalla del plan activo, cuenta atrás, editar y cancelar el plan (FE-011). Esta spec solo deja `programarAvisosDelPlan` y `cancelarAvisosDelPlan`, que FE-011 llamará al editar (reprogramar) y cancelar; no hay botón de cancelar provisional.
- La revisión al tocar la notificación y su pantalla (FE-013); aquí solo se programa el aviso con su `datos`.
- Sonido propio y canal nuevo (ENT-004). Icono de la notificación.
- Pedir la exclusión de la optimización de batería y abrir los ajustes del sistema para permisos denegados.
- Recordatorios condicionados a que la usuaria no haya reaccionado (necesitan FE-011).
- Guardar identificadores de avisos o ampliar el esquema; avisos para varios planes.
- Un destino tras confirmar distinto de `/` (FE-025 y FE-011).
- Programar avisos al arrancar la app o tras reiniciar el teléfono: `expo-notifications` recupera los programados con `RECEIVE_BOOT_COMPLETED` (ENT-002) y no se reprograman a mano.
- Cambios en el esquema, en `calcularHorario`, en `planes.crear` o en el canal de ENT-002.

## Verificación

Comprobaciones desde `YaVoy_FRONT/` sobre el árbol con el cambio. Recorridos en el navegador integrado con el Metro de 8081, orígenes `http://127.0.0.5:8081` y `http://127.0.0.6:8081` (bases OPFS vacías, una pestaña cada vez). La base se leyó copiando el fichero mayor de `expo-sqlite` de OPFS, quitándole los primeros 4096 bytes y abriéndolo con `node:sqlite`.

1. **Qué avisos.** `__tests__/avisos/programacion.test.ts`, «programa los avisos del plan en orden»: instantes 18:05, 18:15, 18:20, 18:45, 19:05, 19:20, 19:25 y 21:00 en ese orden, con `titulo`, `cuerpo` y `datos`. Pasa.
2. **Preaviso 0.** Test «sin preaviso…»: no hay `preaviso`, quedan 7 avisos. Pasa.
3. **Una tarea y sin tareas.** Test «con una tarea o ninguna…»: sin avisos `tarea` (7 con una tarea, 6 sin tareas). Con la lista vacía `inicio` y `salida` coinciden en el instante y se ordenan según la tabla. Pasa.
4. **Pasados descartados.** Tests «descarta…» y «el margen futuro es de 5 s exactos»: con `ahora` 18:40 no salen preaviso, inicio ni recordatorioInicio y sí `tarea`; con 5 s se descarta y con 5 s y 1 ms se conserva; con `ahora` posterior a todos la lista es vacía. Pasan.
5. **Textos.** Test «sustituye los marcadores»: `{min}` es 10 en el preaviso y 5 en los recordatorios, `{tarea}` el nombre, y ningún texto conserva llaves. Pasa.
6. **Pura.** Test «es pura y valida la entrada»: llamadas repetidas iguales, entrada sin mutar, `RangeError` con margen negativo, duración no entera y `preavisoMin` negativo o no entero. Pasa.
7. **Programar.** `__tests__/avisos/avisosPlan.test.ts` con `crearBaseEnMemoria()`: una sola `cancelarTodos` antes del primer `programar`, los avisos son los de `armarAvisos` con los ajustes y el destino de la base, y devuelve `programados` con `cantidad` y `alarmasExactas`. Pasa.
8. **Reprogramar.** Test «reprogramar…»: dos cancelaciones, cada una antes de su programación, y quedan solo los de la segunda llamada. Pasa.
9. **Cancelar.** Test de `cancelarAvisosDelPlan`: una llamada a `cancelarTodos` y el error se propaga. Pasa.
10. **Sin permiso.** Tests con `notificaciones` falso y con `consultar` lanzando: `sin-permiso`, una `cancelarTodos` y ninguna `programar`. Pasan.
11. **Errores.** Tests: `programar` falla a mitad, se devuelve `error` y se vuelve a cancelar sin dejar lo anterior; destino inexistente, `error` sin ninguna llamada; limpieza que también falla, sigue `error`. Pasan.
12. **Sin alarma exacta.** Test «sin alarma exacta…»: programa igual y devuelve `alarmasExactas: false`. Pasa.
13. **Implementación con Expo.** `__tests__/avisos/expo.test.ts` con `expo-notifications` simulado: `programar` crea el canal antes y llama a `scheduleNotificationAsync` con `title`, `body`, `sound: true`, `data`, `type` `DATE`, `date` y `channelId` `'avisos'`; `cancelarTodos` llama a `cancelAllScheduledNotificationsAsync`; `consultar` combina ambos permisos en Android y pone `alarmasExactas` a `true` fuera de Android; `pedir` crea el canal antes y pide las alarmas exactas solo en Android, con notificaciones concedidas y si faltan. Pasan. Añadido fuera del literal de la spec: en web `cancelarTodos` no llama a la API (lanza `UnavailabilityError`), lo que cubre un test más.
14. **Retirada.** `grep` de `pruebaAviso`, `lanzarAvisoDePrueba` y `Probar aviso` en `src/` y `__tests__/`: sin resultados; `pruebaAviso.ts` eliminado con `git rm`; `canal.ts` y su test siguen y pasan. En el navegador, `/` en `http://127.0.0.5:8081` muestra solo «Crear plan», «Ajustes» y «Mis tiempos». Cumple.
15. **Textos.** `tema-textos.test.ts`, bloque «textos de los avisos del plan»: cada pareja título/cuerpo existe, no está vacía, y `{min}` y `{tarea}` solo aparecen donde se indica; existen las claves `avisos…` de `textos.asistente`. Pasa.
16. **Compilador, tests y lint.** `npm run typecheck`: código 0. `npm test`: 27 suites y 291 tests pasan, incluidos los de FE-009. `npm run lint`: código 0, sin avisos.
17. **Revisión del diff.** `programacion.ts` importa solo `@/calculo/horario` y `@/tema/textos`; `avisosPlan.ts` solo tipos de `@/datos/` y `programacion`; ninguno importa `expo-notifications`, `react` ni `react-native`. Solo `expo.ts` y `canal.ts` (previo) importan `expo-notifications`, y `_layout.tsx` (sin cambios). `git diff` sin cambios en `src/datos/`, `src/calculo/`, `canal.ts` ni `_layout.tsx`. Cumple.
18. **Recorrido web: explicación y sin permiso.** `http://127.0.0.5:8081`: Crear plan, hora inicial, «Sin trayecto», «Vestirse» y «Preparar bolso», «Confirmar». Resultado: apareció el panel «Para avisarte a tiempo» con «Continuar» y «Ahora no», y la tabla `planes` estaba vacía (plan no creado). «Ahora no» mostró «Tu plan está guardado, pero sin permiso no te avisaré de nada…» y «Seguir»; la tabla `planes` tenía un plan `activo`. «Seguir» llevó a `/`. Primera pasada: la consola mostró un `UnavailabilityError` de `cancelAllScheduledNotificationsAsync` en web (la rama sin permiso llama a `cancelarTodos`); se corrigió en `expo.ts` y se repitió esa rama con «Continuar» en el criterio 19, sin errores en consola. La pasada «Ahora no» no se repitió tras la corrección. Cumple con esa salvedad.
19. **Recorrido web: «Continuar».** `http://127.0.0.6:8081`, mismos pasos con «Vestirse». «Continuar» no rompió la pantalla y terminó en `avisosSinPermiso` con «Seguir»; la tabla `planes` tenía un plan `activo`; la consola no registró ningún mensaje de error. No se observó si el navegador mostró un diálogo de permisos. Cumple.
20. **Plan ya activo.** En `http://127.0.0.5:8081` con el plan activo del criterio 18: nuevo recorrido hasta «Confirmar», explicación, «Ahora no». Resultado: la pantalla sigue en `/plan/resultado` con «Ya tienes un plan activo.»; la consola solo añadió el `ErrorDatos: Ya hay un plan activo` que registra `confirmar` (FE-009), sin ningún error de avisos, así que no se llamó a `programarAvisosDelPlan`. Cumple.
21. **Limitación.** El navegador no concede permisos de Android ni programa notificaciones: no se demuestra que suenen, que lleguen a su hora (alarmas exactas), que sobrevivan al cierre de la app o al reinicio, ni el comportamiento con ahorro de batería. La programación se demuestra con los tests y los simulados (criterios 7 a 13). Tampoco se recorrieron en el navegador las ramas `sin alarma exacta` y `error` de la pantalla (en web `alarmasExactas` es `true` y no hay permiso de notificaciones); su lógica está cubierta por los criterios 11 y 12. Tampoco se probó en el navegador la navegación final tras «Seguir» más allá de ir a `/`; la limpieza de la pila (`dismissAll`) es la de FE-025 y no cambió.
