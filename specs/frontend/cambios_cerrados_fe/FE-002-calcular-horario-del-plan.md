# FE-002 — Calcular el horario de un plan con una función pura

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Se crea una función pura, `calcularHorario`, que a partir de la hora del plan, el margen, el trayecto, el colchón y las tareas con su duración (ya calculada) devuelve la hora de salir de casa, la hora de empezar a prepararse y la hora de inicio y fin de cada tarea.
- Sirve de base al resto del cálculo: FE-004 (retraso y recortes) y FE-009 (pantalla del horario) la consumen, y FE-010/FE-011 usarán sus horas para programar avisos y la cuenta atrás.
- Las reglas son las de `plan_v1.md`: salida = hora del plan − margen − (trayecto + colchón); inicio = salida − suma de las tareas; todo en secuencia, sin tareas en paralelo.
- Las horas son `Date`. Se calcula sumando o restando milisegundos sobre el instante absoluto, así que restar una hora que cruza medianoche (plan a las 00:20 → empezar a las 23:00 de ayer) no necesita lógica especial. La función no sabe qué es «hoy»; que el plan sea de hoy lo garantiza quien construye la `Date` (FE-006).
- La función no recibe la hora actual ni dice si la hora de empezar ya pasó. Eso lo hace FE-004 comparando `horaEmpezar` con la hora actual que le inyecte su llamador, de modo que `calcularHorario` es determinista solo con sus entradas.
- No hay cambios de tablas, columnas, notificaciones programadas ni claves de ajustes. No añade dependencias: es TypeScript puro, sin React ni Expo (constitución, «Cómo se implementa»).

## Comportamiento

Archivo de salida: `YaVoy_FRONT/src/calculo/horario.ts` (alias `@/calculo/horario`). Tests en `YaVoy_FRONT/__tests__/calculo/horario.test.ts`.

### Tipos y firma

```ts
export type TareaConDuracion = {
  duracionMin: number;
};

export type EntradaHorario<T extends TareaConDuracion = TareaConDuracion> = {
  horaPlan: Date;
  margenMin: number;
  trayectoMin: number;
  colchonMin: number;
  tareas: readonly T[];
};

export type TareaProgramada<T extends TareaConDuracion = TareaConDuracion> = {
  tarea: T;
  inicio: Date;
  fin: Date;
};

export type Horario<T extends TareaConDuracion = TareaConDuracion> = {
  horaSalida: Date;
  horaEmpezar: Date;
  tareas: TareaProgramada<T>[];
};

export function calcularHorario<T extends TareaConDuracion>(
  entrada: EntradaHorario<T>,
): Horario<T>;
```

- `tareas` va en el orden recibido; la función no reordena. Es genérica para devolver cada tarea tal cual la recibió (con su nombre, identificador u otros campos que FE-001/FE-008 definan) sin que este módulo invente campos.
- `duracionMin` es la duración ya calculada (estimación pesimista de FE-003); esta función no la estima ni la redondea.
- `trayectoMin` y `colchonMin` se reciben separados, tal como están en el destino; el tiempo de desplazamiento es su suma.

### Reglas

1. `horaSalida = horaPlan − margenMin − (trayectoMin + colchonMin)`, en minutos.
2. `horaEmpezar = horaSalida − suma(duracionMin de todas las tareas)`.
3. Tarea `i`: `inicio` es `horaEmpezar` para la primera y el `fin` de la anterior para las demás; `fin = inicio + duracionMin`. Por tanto el `fin` de la última tarea es exactamente `horaSalida`.
4. Sin tareas: `tareas` es `[]` y `horaEmpezar` es igual a `horaSalida` (horario válido, sin caso especial).
5. Una tarea con `duracionMin` 0 es válida: `inicio` y `fin` coinciden.
6. Las horas se calculan sobre el instante (milisegundos), no sobre la hora de reloj local. Los segundos y milisegundos de `horaPlan` se conservan en todas las horas devueltas.
7. No muta `entrada` ni su `Date` ni su lista; todas las `Date` devueltas son objetos nuevos.
8. Validación: `margenMin`, `trayectoMin`, `colchonMin` y cada `duracionMin` deben ser enteros finitos ≥ 0 (`Number.isInteger` y `>= 0`). Si no, lanza `RangeError` con un mensaje en español que nombra el campo. `horaPlan` inválida (`isNaN(horaPlan.getTime())`) también lanza `RangeError`. No hay redondeo ni acotación silenciosa.
9. Las horas devueltas pueden caer en el pasado o en el día anterior; la función no lo trata como error ni lo marca.

### Consumidores previstos

- **FE-004** (retraso y recortes): llamará `calcularHorario` con `tareas` completas y con subconjuntos, y comparará `horario.horaEmpezar` con la hora actual que reciba inyectada.
- **FE-009** (pantalla de resultado): `calcularHorario({ horaPlan, margenMin, trayectoMin, colchonMin, tareas })` con `margenMin` de ajustes, `trayectoMin` y `colchonMin` del destino y `tareas` con la duración pesimista de FE-003, y mostrará `horaEmpezar`, `tareas[i].inicio/fin` y `horaSalida`.
- FE-010 y FE-011 reutilizarán esas mismas horas; cada una lo dirá en su spec.

## Criterios

Todos se comprueban con `npm test` y `npm run typecheck` desde `YaVoy_FRONT`; ninguno es `(dispositivo)`. Los tests usan horas fijas (`new Date(2026, 11, 9, 20, 0)`, hora local) y no dependen del reloj real.

1. Caso base: plan 20:00, margen 10, trayecto 25, colchón 5 y tareas de 30, 20 y 15 min → `horaSalida` 19:20, `horaEmpezar` 18:15; tareas 18:15–18:45, 18:45–19:05 y 19:05–19:20.
2. El `fin` de la última tarea es igual a `horaSalida` y el `inicio` de cada tarea igual al `fin` de la anterior.
3. Se respeta el orden recibido: con las mismas tareas en otro orden cambian los intervalos por tarea y no `horaEmpezar` ni `horaSalida`.
4. Sin tareas: `tareas` es `[]` y `horaEmpezar` es igual a `horaSalida`.
5. Tarea de 0 min: `inicio` y `fin` iguales.
6. Margen, trayecto y colchón a 0: `horaSalida` es igual a `horaPlan`.
7. Cruce de medianoche hacia atrás: plan 00:20 del día 9, margen 10, trayecto 20, colchón 5 y una tarea de 25 → `horaSalida` 23:45 del día 8 y `horaEmpezar` 23:20 del día 8 (fecha incluida en la comprobación).
8. Cruce de medianoche con tareas repartidas a ambos lados: alguna tarea tiene `inicio` el día anterior y `fin` el día del plan, con las fechas comprobadas.
9. Los segundos y milisegundos de `horaPlan` se conservan en las horas devueltas.
10. La entrada no se muta (`horaPlan` conserva su valor y la lista de tareas su contenido) y ninguna `Date` devuelta es el mismo objeto que `horaPlan`.
11. Cada `tarea` devuelta es la misma referencia que la recibida, con sus campos extra intactos, y el tipo `Horario<T>` conserva `T` (comprobado con una tarea con campos adicionales en el test, sin errores de tipo).
12. Lanza `RangeError` con: un margen, trayecto, colchón o duración negativos, no enteros (`1.5`) o no finitos (`NaN`, `Infinity`), y una `horaPlan` inválida (`new Date(NaN)`).
13. `calcularHorario` no importa `react`, `react-native` ni ningún paquete `expo*` y no lee el reloj (`Date.now()` ni `new Date()` sin argumentos): comprobado leyendo el archivo.
14. `npm run typecheck`, `npm test` y `npm run lint` pasan sin errores en los archivos del cambio.

## Fuera

- La estimación pesimista de la duración de cada tarea (FE-003): aquí solo se reciben duraciones.
- Comparar con la hora actual, calcular minutos de retraso y proponer recortes (FE-004).
- Obtener margen, trayecto, colchón y tareas de la base de datos o de los ajustes (FE-001, FE-007, FE-008, FE-015) y construir la `Date` del plan (FE-006).
- Dar formato a las horas para mostrarlas («18:15») y cualquier texto con humor (FE-009, FE-016).
- Notificaciones y cuenta atrás (FE-010, FE-011).
- Tareas en paralelo, planes de otros días y ajustes por horario de verano: el cálculo es sobre instantes absolutos y, si un cambio de hora cae entre la preparación y el plan, la hora de reloj mostrada puede diferir de la resta ingenua; está fuera de la v1.
- Actualizar `specs/mapa.md` y `specs/modelo.md`: se hará al cerrar la spec.

## Verificación

Comandos ejecutados desde `YaVoy_FRONT`: `npm run typecheck` (salida 0), `npm test` (2 suites, 20 tests, todos pasan; 19 de ellos en `__tests__/calculo/horario.test.ts`) y `npm run lint` (salida 0).

1. Caso base (20:00, margen 10, trayecto 25, colchón 5, tareas 30/20/15): `npm test`, test «calcula salida, inicio y tramos del caso base». Observado: salida 19:20, empezar 18:15, tramos 18:15–18:45, 18:45–19:05, 19:05–19:20. Cumple.
2. Fin de la última = salida; inicio = fin anterior: `npm test`, test «el fin de la última tarea es la salida…». Cumple.
3. Orden recibido: `npm test`, test «respeta el orden recibido…» (mismo `horaEmpezar` y `horaSalida` con otro orden). Cumple.
4. Sin tareas: `npm test`, test «sin tareas devuelve lista vacía…». Cumple.
5. Tarea de 0 min: `npm test`, test «una tarea de 0 minutos…». Cumple.
6. Margen, trayecto y colchón a 0: `npm test`, test «con margen, trayecto y colchón a 0…». Cumple.
7. Cruce de medianoche hacia atrás (00:20 día 9 → salida 23:45 día 8, empezar 23:20 día 8): `npm test`, test «cruza medianoche hacia atrás…», comprueba fechas. Cumple.
8. Tareas a ambos lados de la medianoche: `npm test`, test «reparte tareas a ambos lados…», comprueba `getDate()` de inicio y fin. Cumple.
9. Segundos y milisegundos conservados: `npm test`, test «conserva los segundos y milisegundos…». Cumple.
10. Sin mutar la entrada y `Date` nuevas: `npm test`, test «no muta la entrada…». Cumple.
11. Referencia de tarea y campos extra, tipo `T` conservado: `npm test`, test «devuelve la misma referencia…», y `npm run typecheck` (el acceso a `.tarea.nombre` tipado como `string` compila). Cumple.
12. `RangeError` en márgenes, trayecto, colchón y duraciones negativos, no enteros, `NaN`, `Infinity`, y `horaPlan` inválida: `npm test`, tests `it.each` (6 casos) y «lanza RangeError con una duración inválida…» y «…si horaPlan no es válida». Cumple.
13. Sin React, Expo ni lectura del reloj: lectura de `YaVoy_FRONT/src/calculo/horario.ts`. No contiene ninguna sentencia `import`; no contiene `Date.now` ni `new Date()` sin argumentos. Cumple.
14. Typecheck, tests y lint sin errores: `npm run typecheck` (0), `npm test` (0, 20 tests), `npm run lint` (0). Cumple.

Pendiente: ninguno. Criterios `(dispositivo)`: no aplica.
