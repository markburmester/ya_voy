# FE-009 — Mostrar el horario del plan

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Es el cuarto y último paso del asistente: con el borrador ya completo (hora, destino y tareas), muestra el horario entero con la hora de empezar destacada, la hora de cada tarea y la de salir de casa, y deja **confirmar**. Confirmar crea el plan en la base con estado `activo` y sale del asistente.
- Se apoya en `calcularHorario` (FE-002), que ya calcula todas las horas; aquí solo se arma la vista y se formatea. La lógica nueva (formato `HH:mm`, «ya vas tarde», armado de la vista) va en una función pura con la hora actual **inyectada**, con tests (constitución: la lógica de cálculo no depende de React ni del reloj).
- «Ya vas tarde» = la hora de empezar calculada ya pasó. El texto no dice cuántos minutos de retraso hay y no se recorta nada: FE-004 está eliminada de la v1. La usuaria puede confirmar igualmente.
- Las duraciones que se muestran son las del borrador (la estimación pesimista de FE-003 ya aplicada en el paso de tareas, FE-008). Al confirmar se guardan esas mismas en `plan_tareas.duracion_min`: lo que ve es lo que se guarda, y FE-013 las leerá como «tiempo previsto». No se recalculan al confirmar.
- **No se crean ni modifican tablas, columnas, claves de ajustes ni notificaciones programadas.** `planes.crear` (FE-001) ya inserta el plan y sus `plan_tareas` en una transacción y comprueba el índice único `un_solo_plan_activo`.
- **Las notificaciones son de FE-010.** Esta spec solo crea el plan. Hasta que FE-010 se implemente, un plan confirmado queda activo sin avisos programados; es una carencia temporal conocida respecto a la regla de la constitución de mantener coherentes los avisos en toda escritura de un plan. FE-010 añadirá la llamada que programa los avisos en `confirmar()` (ver «Enganche de FE-010»).
- La pantalla de plan activo es FE-011 y el inicio según estado es FE-012. Mientras no existan, confirmar vuelve al inicio actual, que no muestra el plan. Es provisional.

## Comportamiento

### Archivos

- `YaVoy_FRONT/src/calculo/pasoResultado.ts` (nuevo, puro, sin React ni Expo): formato de horas, «ya vas tarde» y armado de la vista.
- `YaVoy_FRONT/src/app/plan/resultado.tsx` (nuevo): ruta `/plan/resultado`, dentro del layout `plan/` y por tanto con acceso al borrador.
- `YaVoy_FRONT/src/tema/textos.ts`: nuevas claves en `textos.asistente`, con prefijo `resultado…` (ver «Textos»).
- `YaVoy_FRONT/src/app/plan/tareas.tsx`: se retira `as never` y el comentario provisional de `siguiente()`; queda `router.push('/plan/resultado')`.
- No cambia `src/datos/` ni `src/calculo/horario.ts`.

### Lógica pura: `pasoResultado.ts`

```ts
import type { Horario } from '@/calculo/horario';

export type TareaDelResultado = { tareaId: number; nombre: string; duracionMin: number };

export type EntradaResultado = {
  horaPlan: number;
  margenMin: number;
  trayectoMin: number;
  colchonMin: number;
  tareas: readonly TareaDelResultado[];
  ahora: number;
};

export type FilaResultado = {
  tareaId: number;
  nombre: string;
  duracionMin: number;
  inicio: string;
  fin: string;
};

export type VistaResultado = {
  horaPlan: string;
  horaEmpezar: string;
  horaSalida: string;
  filas: FilaResultado[];
  yaTarde: boolean;
};

export function formatearHora(instante: number | Date): string;
export function armarResultado(entrada: EntradaResultado): VistaResultado;
```

- `formatearHora` devuelve la hora **local** en 24 h, `HH:mm` con ceros a la izquierda (`07:05`, `18:40`, `00:20`). Se construye a mano con `getHours()` y `getMinutes()`, sin `Intl` ni `toLocaleTimeString`, para que el test no dependa del entorno. Los segundos se ignoran (no se redondea). Lanza `RangeError` si la fecha no es válida.
- `armarResultado` llama a `calcularHorario({ horaPlan: new Date(horaPlan), margenMin, trayectoMin, colchonMin, tareas })` (`tareas` con su `duracionMin`, en el orden recibido) y construye la vista:
  - `horaPlan`, `horaEmpezar` y `horaSalida` formateadas con `formatearHora`.
  - `filas`: una por tarea, en el mismo orden, con `inicio` y `fin` formateados. Conserva `tareaId`, `nombre` y `duracionMin`.
  - `yaTarde = horario.horaEmpezar.getTime() < ahora`. Estrictamente menor: si la hora de empezar es exactamente `ahora`, no va tarde.
- No lee el reloj: `ahora` llega como parámetro (milisegundos desde 1970). Las validaciones de `calcularHorario` (`RangeError`) se propagan sin capturar.
- No muta la entrada.

### Pantalla: `resultado.tsx`

Usa `Pantalla`, `Texto`, `Boton` y `useTema()` (FE-016); todos los textos salen de `textos.asistente`. No hay estilos con colores o medidas sueltas.

**Carga.** Al montar:

1. Lee el borrador con `useBorrador()` y lo convierte con `aDatosPlan(borrador)`. Si da `null` (borrador incompleto: por ejemplo, se recargó la página directamente en `/plan/resultado` y el layout arranca con el borrador vacío), hace `router.replace('/plan/hora')` y no muestra nada más.
2. Con `crearRepositorio(await abrirBase())` lee, sin escribir: `ajustes.leer()` (para `margenMin`), `destinos.obtener(datos.destinoId)` y `tareas.obtener(tareaId)` por cada tarea del borrador (para el nombre; `obtener` también devuelve tareas archivadas). Si el destino o alguna tarea es `null`, o algo lanza, muestra `textos.asistente.resultadoErrorCargar` y no hay botón «Confirmar»; «Atrás» sigue disponible.
3. `ahora = Date.now()` se toma **una vez** al montar (`useState(() => Date.now())`) y se pasa a `armarResultado`. No se actualiza mientras la pantalla está abierta: lo que se ve no cambia solo.
4. La frase con humor de «ya vas tarde» se elige una vez con `useState(() => elegirVariante(textos.asistente.resultadoTarde))`, nunca en el cuerpo sin memorizar (FE-016). Si no va tarde, no se elige ni se muestra nada.

**Contenido** (de arriba abajo):

- «Atrás» (`textos.general.atras`): `router.back()` si `router.canGoBack()`, si no `router.replace('/plan/tareas')`. Vuelve a `/plan/tareas` con el borrador intacto. No hay accesos directos a la hora ni al destino: se retrocede paso a paso, como en los otros pasos.
- Título `textos.asistente.resultadoTitulo` y, si el borrador tiene nombre, ese nombre; después el destino (nombre) y la hora del plan.
- **Hora de empezar destacada**: bloque grande (variante `titulo`, con color o superficie distintos al resto) con la etiqueta `resultadoEmpezar` y la hora `HH:mm`.
- Si `yaTarde`: debajo, la frase con humor con `{hora}` = `horaEmpezar` (ver «Textos»), en color de énfasis o de aviso del tema, no de error: no es un fallo.
- **Horario por tarea**: una fila por tarea, en orden, con el nombre, `inicio`–`fin` y `{n} min`.
- **Salir de casa**: fila final con `resultadoSalida` y `horaSalida`.
- «Confirmar» (`Boton` primario, `resultadoConfirmar`): **siempre habilitado** cuando la carga fue bien, vaya o no tarde la usuaria.

**Confirmar.** Con un guard `ocupado` para evitar doble toque (deshabilita el botón mientras dura):

1. `await repo.planes.crear(datos, Date.now())`, con `datos` = `aDatosPlan(borrador)` tal cual (incluye `duracionMin` de cada tarea del borrador, que es lo que se guarda en `plan_tareas.duracion_min`).
2. Si resuelve: `router.replace('/')`. El layout `plan/` se desmonta y el borrador se descarta. Destino **provisional** hasta que FE-011 y FE-012 lo sustituyan por la pantalla del plan activo.
3. Si lanza: se registra con `console.error` y se comprueba `repo.planes.obtenerActivo()`. Si devuelve un plan, muestra `resultadoErrorYaActivo` («Ya tienes un plan activo»); si no, `resultadoErrorConfirmar`. En ambos casos no navega, no cambia el plan existente (no se usa `reemplazarActivo`) y el borrador se conserva. Si la comprobación también falla, muestra `resultadoErrorConfirmar`. Se vuelve a habilitar «Confirmar».
4. No se comprueba en la confirmación si la hora del plan ya pasó: `planes.crear` no lo exige y el plan se crea igualmente (decisión de producto: dejar confirmar).

**Enganche de FE-010.** En `confirmar()`, justo después de que `planes.crear` devuelva el `Plan` creado y antes de `router.replace('/')`, FE-010 añadirá la llamada que programa los avisos con ese `Plan` y sus horas. Esta spec deja ese punto sin llamada y no crea ningún módulo de avisos; el comentario en el código solo cabe si nombra esa condición de retirada.

### Textos

Nuevas claves en `textos.asistente` (el texto exacto puede afinarse al implementar sin spec, como el resto de textos; lo que manda es que existan, que las variantes no lleven minutos de retraso y que cada variante lleve el marcador `{hora}`):

| Clave | Texto de partida |
|---|---|
| `resultadoTitulo` | «Tu plan» |
| `resultadoEmpezar` | «Empieza a prepararte a las» |
| `resultadoSalida` | «Sal de casa a las» |
| `resultadoMinutos` | «{n} min» |
| `resultadoConfirmar` | «Confirmar» |
| `resultadoErrorCargar` | «No he podido preparar tu horario. Vuelve a intentarlo.» |
| `resultadoErrorConfirmar` | «No he podido guardar el plan. Inténtalo otra vez.» |
| `resultadoErrorYaActivo` | «Ya tienes un plan activo.» |
| `resultadoTarde` (lista de 3 variantes, con `{hora}`) | «Ya vas tarde: deberías haber empezado a las {hora}» · «Tendrías que haber empezado a las {hora}. El reloj no se ha enterado de que no llegas» · «Empezar a las {hora} era el plan. Ahora toca ir a toda máquina» |

`resultadoTarde` es una tupla no vacía (`as const`) para `elegirVariante`. El grupo `humor.llegasTarde` de FE-016 lleva `{minutos}`, no se usa aquí y no se toca.

## Criterios

1. **Formato de hora.** `formatearHora` con `new Date(2026, 11, 9, 7, 5)` devuelve `07:05`; con 18:40, `18:40`; con 00:20, `00:20`; con 23:59:59, `23:59`. Acepta `number` y `Date` con el mismo resultado. Fecha inválida lanza `RangeError`. (Test.)
2. **Vista base.** Con plan 20:00, margen 10, trayecto 25, colchón 5 y tareas de 30, 20 y 15 min («Ducha», «Vestirse», «Bolso»): `horaSalida` `19:20`, `horaEmpezar` `18:15`, `horaPlan` `20:00` y filas `18:15–18:45`, `18:45–19:05`, `19:05–19:20`, en ese orden, con `tareaId`, `nombre` y `duracionMin` intactos. (Test.)
3. **Orden.** Con las mismas tareas en otro orden cambian las filas y no `horaEmpezar` ni `horaSalida`. (Test.)
4. **Ya vas tarde.** Con el caso del criterio 2: `ahora` a las 18:40 → `yaTarde` `true`; a las 18:15:00.000 exactos → `false`; a las 18:14 → `false`; a las 18:15:00.001 → `true`. (Test.)
5. **Sin reloj.** `armarResultado` da el mismo resultado con el mismo `ahora` en llamadas repetidas y no muta la entrada. (Test.)
6. **Entradas inválidas.** Un `margenMin` negativo o una `duracionMin` no entera lanza `RangeError` (la de `calcularHorario`). (Test.)
7. **Textos.** Cada variante de `textos.asistente.resultadoTarde` contiene `{hora}`, ninguna contiene `{minutos}` ni `{n}`, y `interpolar(variante, { hora: '18:40' })` contiene `18:40`. Las claves nuevas existen. Se actualiza el test del catálogo si lista las claves de `asistente`. (Test, en `__tests__/tema-textos.test.ts`.)
8. **Compilador, tests y lint.** `npm run typecheck`, `npm test` y `npm run lint` desde `YaVoy_FRONT` pasan para los archivos del cambio y sus consumidores. Ya no queda `as never` ni el comentario provisional en `plan/tareas.tsx`. Si el proyecto usa rutas tipadas y los tipos de rutas se generan al arrancar Expo, se arrancan antes de comprobar.
9. **Recorrido web, caso normal** (navegador, `http://127.0.0.1:8081`, una sola carga limpia por pestaña por FE-023). Con la hora del plan a +2 h, un destino con trayecto y 2 o 3 tareas, llegar a `/plan/resultado` desde el paso de tareas: se ve la hora de empezar destacada, una fila por tarea en el orden elegido con sus minutos, la hora de salida y «Confirmar»; ninguna frase de «ya vas tarde». Las horas coinciden con las calculadas a mano con el margen de ajustes. «Atrás» vuelve a `/plan/tareas` con las tareas y su orden intactos.
10. **Recorrido web, ya vas tarde.** Con la hora del plan cercana (por ejemplo +15 min) y tareas cuya suma supere el margen disponible: se ve el horario, la frase con humor con la hora de empezar (sin minutos de retraso) y «Confirmar» sigue habilitado.
11. **Recorrido web, confirmar.** «Confirmar» navega al inicio (`/`) y el botón atrás del navegador no vuelve al resultado. Se comprueba el plan guardado leyendo la base desde la propia app o la consola de la página: un plan `activo` con el nombre, la hora, el destino y las tareas en orden con las mismas `duracion_min` que se mostraron. Si la base web no es utilizable por FE-023, se anota como limitación y se cubre el criterio 12.
12. **Plan ya activo.** Con un plan activo ya creado, volver a confirmar otro desde el asistente muestra `resultadoErrorYaActivo`, no navega, no crea un segundo plan ni toca el activo y «Confirmar» vuelve a estar habilitado. (Recorrido web; el rechazo de `planes.crear` con un activo ya está cubierto por los tests de FE-001.)
13. **Borrador vacío.** Abrir `/plan/resultado` directamente (carga limpia, sin pasar por el asistente) redirige a `/plan/hora` sin error.
14. **Sin avisos.** Confirmar no programa ninguna notificación ni importa `expo-notifications`; el enganche de FE-010 queda descrito arriba y sin código. (Revisión del diff.)
15. **Limitación.** El navegador no demuestra la persistencia en el SQLite nativo de Android ni el comportamiento de `expo-sqlite` fuera de web; se anota en «Verificación».

## Fuera

- Programar, cancelar o reprogramar notificaciones y pedir permisos (FE-010).
- Pantalla del plan activo, cuenta atrás, editar y cancelar el plan (FE-011) y el inicio según estado (FE-012). El destino tras confirmar es provisional.
- Minutos de retraso, quitar o recortar tareas para llegar a tiempo (FE-004, eliminada de la v1).
- Reemplazar un plan activo desde el asistente (`reemplazarActivo` queda para la edición de FE-011).
- Editar hora, destino o tareas desde el resultado más allá de «Atrás».
- Refrescar el horario o el aviso de «ya vas tarde» con el paso del tiempo mientras la pantalla está abierta.
- Impedir confirmar un plan cuya hora ya pasó.
- Cambios en el esquema, en `planes.crear`, en `calcularHorario` o en `humor.llegasTarde`.
- Errores de la web al recargar la base (FE-023).

## Verificación

Entorno: Metro en `http://127.0.0.1:8081`, una sola pestaña, base web con datos previos. Hora del navegador: 14:31 a 14:40 del 14/12/2026. El plan de prueba se creó con la propia app; la base web no tiene forma de cancelarlo desde la app hasta FE-011.

Desviación: la tabla de textos añade `resultadoPlan` («{destino} a las {hora}») para mostrar destino y hora del plan. Es una clave nueva no listada en la spec.

1. Formato de hora: test `formatearHora` de `__tests__/calculo/pasoResultado.test.ts` (4 tests) pasa.
2. Vista base: test «vista base» pasa (`19:20`, `18:15`, `20:00`; filas `18:15–18:45`, `18:45–19:05`, `19:05–19:20`). En web, el caso de 15:25 y 15:55 se ve igual (criterio 9).
3. Orden: test «otro orden» pasa; filas invertidas y mismas horas de empezar y salir.
4. Ya vas tarde: test pasa (18:40 → true; 18:15:00.000 → false; 18:14 → false; 18:15:00.001 → true).
5. Sin reloj: test «mismo ahora» pasa, sin mutar la entrada.
6. Entradas inválidas: test pasa (margen −1 y duración 2.5 lanzan `RangeError`).
7. Textos: 3 tests nuevos en `__tests__/tema-textos.test.ts` («textos del resultado del plan») pasan.
8. `npm run typecheck`: sin errores (código 0). `npm test`: 24 suites y 259 tests en verde (antes 247, +12 nuevos). `npm run lint`: código 0. Ya no hay `as never` en `plan/tareas.tsx`; `router.push('/plan/resultado')` compila sin cast con las rutas tipadas.
9. Web, caso normal: plan 16:30, destino Gimnasio (15 de trayecto y 5 de colchón), margen de ajustes 15 (leído en `/ajustes`), tareas Vestirse 10, Maquillarse 15 y Preparar bolso 5 min. La pantalla muestra empezar 15:25, tramos 15:25–15:35, 15:35–15:50 y 15:50–15:55, salida 15:55 y «Confirmar». Sin frase de «ya vas tarde». A mano: 16:30 − (15+15+5) = 15:55 y 15:55 − 30 = 15:25; coincide. «Atrás» vuelve a `/plan/tareas` con Vestirse, Maquillarse y Preparar bolso en ese orden y «Total: 30 min».
10. Web, ya vas tarde: plan 14:40 con Gimnasio y Vestirse (10 min). Muestra empezar 13:55 y salida 14:05 (a mano: 14:40 − 35 = 14:05 y 14:05 − 10 = 13:55). Aparece «Empezar a las 13:55 era el plan. Ahora toca ir a toda máquina» (variante elegida al azar), sin minutos de retraso. «Confirmar» habilitado.
11. Web, confirmar: cumple. Primera pasada (127.0.0.1, plan de 16:30): «Confirmar» navega a `/` sin errores en consola. Leí la base copiando el fichero OPFS `expo-sqlite/b8okw0ilqqv` desde la consola de la página y consultándolo con `node:sqlite`: `planes` tiene `id 1`, «Cena de prueba», `hora_plan` 16:30 del 14/12/2026, `destino_id 2` (Gimnasio), `estado 'activo'`; `plan_tareas` tiene Vestirse 10, Maquillarse 15 y Preparar bolso 5 en las posiciones 0, 1 y 2, las mismas duraciones que mostró el resultado. Segunda pasada, para el botón atrás sin tocar los datos previos, en `http://127.0.0.2:8081` (otro origen, base vacía): plan «Prueba atrás» a las 17:40, «Sin trayecto», Vestirse y Maquillarse. El resultado mostró empezar 17:05 y salida 17:30; «Confirmar» llevó a `/` y el botón atrás del navegador llevó a `/plan/tareas` (con el borrador vacío), no a `/plan/resultado`. En la base: «Prueba atrás», 17:40, `destino_id 1` («En casa», 0 + 0), `activo`, Vestirse 10 y Maquillarse 15 en las posiciones 0 y 1. Hallazgo anotado como FE-025.
12. Web, plan ya activo: con el plan de 14:40 creado en el criterio 10, «Confirmar» muestra «Ya tienes un plan activo.», la ruta sigue en `/plan/resultado`, no navega, la frase y «Confirmar» siguen habilitados. El rechazo viene de `planes.crear` (`ErrorDatos`, que la consola registra). La base no guarda el segundo plan: el 14:40 no aparece en el fichero (el de 16:30 sí). Nota: la web muestra el texto del error como aviso flotante de desarrollo.
13. Web, borrador vacío: abrir `/plan/resultado` en una carga limpia redirige a `/plan/hora` sin errores.
14. Revisión del diff: `src/app/plan/resultado.tsx` y `src/calculo/pasoResultado.ts` no importan `expo-notifications` ni `src/avisos/`. El enganche de FE-010 es un comentario en `confirmar()`, sin código.
15. Limitación: el navegador no demuestra la persistencia en el SQLite nativo de Android ni el comportamiento de `expo-sqlite` fuera de web. No aplica `prebuild` ni el móvil (no hay criterios `(dispositivo)`).
