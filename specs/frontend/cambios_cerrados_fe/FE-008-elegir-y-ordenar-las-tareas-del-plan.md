# FE-008 — Elegir y ordenar las tareas del plan en el asistente

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Es el **tercer paso del asistente** (FE-006 hora y nombre → FE-007 destino → FE-008 tareas → FE-009 resultado). La usuaria marca qué tiene que hacer antes de salir, ve lo que dura cada cosa, las ordena y, si falta alguna, crea una propia. El plan resultante es una **secuencia**: todo en orden, sin tareas en paralelo (`plan_v1.md`).
- La duración de cada tarea es su **pesimista** (FE-003): el máximo de sus últimas 5 mediciones o, sin ellas, la estimación inicial. Se calcula con `armarFilasPerfil` (FE-014), que ya llama a `estimarPesimista`. **No se puede cambiar la duración solo para un plan**: para corregir una estimación está el perfil (FE-014). Al pasar al resultado, `duracionMin` de cada tarea del borrador es esa pesimista.
- Disposición en **dos bloques**: arriba las tareas elegidas, en el orden del plan y con flechas subir/bajar; abajo las que quedan por añadir. Se reordena con **flechas** y no arrastrando: funcionan igual en web y en Android, no añaden dependencias y su lógica es pura y se prueba con tests.
- **Nada viene marcado** al abrir el paso y se exige al menos una tarea (`aDatosPlan` ya lo pide). Al marcar una tarea, entra **según el orden por defecto** (`tareas.orden`, FE-001) entre las ya elegidas, sin deshacer lo que la usuaria haya reordenado.
- La **tarea propia** pide nombre y estimación y se guarda **siempre en el perfil** (`tareas.crear`, FE-001): queda para futuros planes y entra elegida en este. No existen tareas «solo para este plan» porque `plan_tareas.tarea_id` apunta a `tareas`.
- El borrador (FE-006) ya tiene `tareas` y la acción `fijarTareas`: **no se añaden acciones ni campos**. FE-007 solo toca `destinoId`; esta spec solo toca `tareas`. El borrador refleja la selección **en cada cambio**, así que volver atrás y avanzar no la pierde.
- No se crean ni modifican tablas, columnas, notificaciones programadas ni claves de ajustes. No hay migración ni dependencias nuevas.

## Comportamiento

### Archivos

| Archivo | Cambio |
|---|---|
| `YaVoy_FRONT/src/calculo/pasoTareas.ts` | Nuevo. Lógica pura de selección y orden. Sin React ni Expo. |
| `YaVoy_FRONT/src/app/plan/tareas.tsx` | Nuevo. Pantalla `/plan/tareas`. |
| `YaVoy_FRONT/src/tema/textos.ts` | Se añaden en `textos.asistente` las claves `tareas…`, sin tocar las de otras specs. |
| `YaVoy_FRONT/src/app/plan/destino.tsx` | Solo si FE-007 ya está implementada: se quita `as never` de `router.push('/plan/tareas' as never)` (y del camino de «Sin trayecto»), porque la ruta ya existe. |
| `YaVoy_FRONT/__tests__/calculo/pasoTareas.test.ts` | Nuevo. Tests. |

`borrador.ts`, `BorradorContexto.tsx` y el repositorio no cambian.

### Lógica pura — `src/calculo/pasoTareas.ts`

```ts
import type { FilaPerfil } from '@/calculo/perfil';
import type { DatosPlan } from '@/datos/tipos';

export type Sentido = 'arriba' | 'abajo';

export function marcarTarea(
  elegidas: readonly number[],
  id: number,
  ordenPorDefecto: readonly number[],
): number[];
export function quitarTarea(elegidas: readonly number[], id: number): number[];
export function moverTarea(elegidas: readonly number[], id: number, sentido: Sentido): number[];
export function restaurarElegidas(
  guardadas: DatosPlan['tareas'],
  ordenPorDefecto: readonly number[],
): number[];
export function sumarMinutos(
  elegidas: readonly number[],
  filas: readonly FilaPerfil[],
): number;
export function aTareasDelBorrador(
  elegidas: readonly number[],
  filas: readonly FilaPerfil[],
): DatosPlan['tareas'];
```

- `elegidas` es la lista de ids de tarea en el orden del plan. `ordenPorDefecto` es la lista de ids de las tareas activas en el orden de `tareas.listar()` (`orden`). Todas las funciones devuelven una lista nueva y no mutan los argumentos.
- `marcarTarea`: si `id` ya está en `elegidas`, o no está en `ordenPorDefecto`, devuelve una copia sin cambios. Si no, lo inserta **justo antes de la primera elegida (en su orden actual) cuya posición en `ordenPorDefecto` sea mayor que la de `id`**; si ninguna lo es, al final. Con `elegidas` vacía, `[id]`.
- `quitarTarea`: quita `id`; si no estaba, copia sin cambios. Conserva el orden de las demás.
- `moverTarea`: intercambia `id` con su vecina en el sentido indicado; en el primero con `'arriba'`, en el último con `'abajo'` o si `id` no está, copia sin cambios (la pantalla deshabilita esos botones).
- `restaurarElegidas`: convierte `borrador.tareas` en ids conservando su orden y **descartando** los que ya no estén en `ordenPorDefecto` (tarea archivada entretanto) y los duplicados.
- `sumarMinutos`: suma `pesimistaMin` de las filas de las elegidas; un id sin fila no suma (no ocurre porque la lista se filtra con las mismas filas).
- `aTareasDelBorrador`: `elegidas.map(id => ({ tareaId: id, duracionMin: pesimistaMin de su fila }))`, en el orden de `elegidas` y omitiendo ids sin fila. Es lo que se despacha con `fijarTareas`.

### Pantalla — `src/app/plan/tareas.tsx`

Ruta `/plan/tareas`, `export default function PasoTareas()`, dentro de `Pantalla` (FE-016) con `Texto`, `Boton` y `useTema()`; sin colores literales ni cadenas sueltas (textos en `textos.asistente`, claves `tareas…`; el texto exacto es libre). Lee y escribe el borrador solo con `useBorrador()`. Datos con `crearRepositorio(await abrirBase())`; la pantalla no escribe SQL.

- **Carga.** Al montar y al terminar un alta: `repo.tareas.listar()` y, para cada tarea, `repo.mediciones.ultimas(tarea.id, NUM_MEDICIONES)` (como `perfil.tsx`, FE-014); con eso, `armarFilasPerfil`. `ordenPorDefecto` es `filas.map(f => f.id)`. Las elegidas iniciales salen de `restaurarElegidas(borrador.tareas, ordenPorDefecto)`; sin borrador previo, vacío (**ninguna marcada**). Si la carga falla, muestra el texto de error y `console.error`; no se puede continuar.
- **Elegidas** («Tu plan»). Una fila por elegida, en orden, con nombre, `{pesimistaMin} min` y, si hay `diferencia`, `textoDiferencia(diferencia)` (FE-003). Cada fila lleva «Subir» y «Bajar» (con `accessibilityLabel` que incluya el nombre de la tarea; «Subir» deshabilitado en la primera y «Bajar» en la última) y «Quitar». Sin elegidas, un texto que invita a marcar alguna.
- **Disponibles** («Añadir»). Las filas que no están elegidas, en el orden por defecto, con nombre y minutos; tocarlas llama `marcarTarea`. Si no queda ninguna, el bloque no se muestra.
- **Total.** Sobre las elegidas, «Total: {n} min» con `sumarMinutos`, visible siempre que haya elegidas, que se actualiza al marcar, quitar, mover (no cambia) o añadir.
- **Alta de tarea propia.** Botón «Crear tarea» que abre el formulario **en la misma pantalla** (sin navegar, para no perder el borrador): nombre (`TextInput`) y minutos (`CampoMinutos`, vacío al empezar para que la usuaria tenga que escribir su estimación), con «Crear y añadir» y «Cancelar».
  - «Crear y añadir» llama `validarEdicion(nombre, minutos)` (FE-014). Con error muestra bajo el campo el mensaje de `textos.asistente` (`tareasErrorNombre` o `tareasErrorMinutos`), sin escribir nada; el error de un campo se borra al editarlo.
  - Con `ok`: `repo.tareas.crear({ nombre, estimacionMin })`, recarga (la nueva sale sin mediciones, con su estimación como pesimista), `marcarTarea` con su `id` (entra al final: su `orden` es el máximo), cierra el formulario y refleja la selección en el borrador. Si `crear` lanza `ErrorDatos`, muestra el error de guardado, deja el formulario abierto y escribe `console.error`.
  - **Dependencia de validación (FE-020).** `validarEdicion` es la única validación de la estimación y el rango de `CampoMinutos` es el mismo que use `perfil.tsx` en ese momento: hoy 1 a `Number.MAX_SAFE_INTEGER`; cuando FE-020 fije el tope (`MINUTOS_MIN` a `MINUTOS_MAX` de `minutosOnboarding.ts`) el alta lo hereda sin cambios en esta pantalla. Esta spec no fija ningún máximo ni lo duplica.
- **Borrador.** Cada cambio de la selección (marcar, quitar, mover, alta) despacha `fijarTareas` con `aTareasDelBorrador(nuevasElegidas, filas)`. Así el borrador siempre refleja la pantalla.
- **Siguiente.** Habilitado solo con al menos una elegida. Despacha `fijarTareas` con el estado actual y navega con `router.push('/plan/resultado' as never)`: la ruta la crea FE-009 y hasta entonces Expo Router mostrará su pantalla de ruta no encontrada (esperado, no se crea una provisional; FE-009 retira el `as never`). No escribe en la base.
- **Atrás.** `router.back()` (o `router.replace('/')` si no se puede volver), como `hora.tsx`; la selección ya está en el borrador. Al salir del grupo `plan/` el borrador se descarta (FE-006).
- **Estado sin tareas activas.** Sin tareas en el perfil, solo se muestra el texto de «no hay tareas» y «Crear tarea».

### Qué no puede cambiar

- `Borrador`, `AccionBorrador` y `reducirBorrador` (FE-006): sin acciones nuevas. `fijarTareas` solo toca `tareas`.
- Las firmas de `estimarPesimista`, `armarFilasPerfil`, `validarEdicion` y `textoDiferencia`, `NUM_MEDICIONES = 5` y las del repositorio (`tareas.listar`, `tareas.crear`, `mediciones.ultimas`).
- `DatosPlan` y `planes.crear` (FE-001). `duracionMin` es siempre la pesimista; ninguna escritura en `planes` en este paso, que solo escribe en `tareas` en el alta.
- `Pantalla`, `Texto`, `Boton`, `CampoMinutos` (FE-016, FE-015). El alias `@/`, `app.json` y `package.json`.

### Documentación

Al cerrar: `specs/mapa.md`, fila `src/app/plan/` (añadir `tareas.tsx`, `/plan/tareas`, y que despacha `fijarTareas` y va a `/plan/resultado`) y fila `src/calculo/` (añadir `pasoTareas.ts` con sus funciones, FE-008). `specs/modelo.md`, regla «Borrador del asistente»: el borrador conserva las tareas elegidas y su orden, con `duracion_min` igual a la pesimista del momento. `tasks/mark/plan_v1.md` no cambia: lo implementado concreta lo que ya dice.

## Criterios

Con tests y compilador (desde `YaVoy_FRONT`: `npm test`, `npm run typecheck`, `npm run lint`):

1. `marcarTarea` con `ordenPorDefecto = [1,2,3,4]`: en `[]` marcar 3 → `[3]`; en `[3]` marcar 1 → `[1,3]`; en `[1,3]` marcar 2 → `[1,2,3]`; en `[1,3]` marcar 4 → `[1,3,4]`. Con el orden reordenado `[3,1]`: marcar 2 → `[3,2,1]` (justo antes de la primera cuyo orden por defecto es mayor, el 3); marcar 4 → `[3,1,4]`.
2. `marcarTarea` de un id ya elegido o ausente de `ordenPorDefecto` devuelve la misma lista (copia); no muta el argumento.
3. `quitarTarea`: quita y conserva el orden (`[1,2,3]` quitar 2 → `[1,3]`); quitar uno que no está devuelve copia igual.
4. `moverTarea`: `[1,2,3]` mover 2 `'arriba'` → `[2,1,3]`; mover 2 `'abajo'` → `[1,3,2]`; mover 1 `'arriba'` y 3 `'abajo'` → sin cambios; un id ausente → sin cambios; no muta el argumento.
5. `restaurarElegidas`: con `ordenPorDefecto = [1,2,3]` y `guardadas` de ids `[3,1]` → `[3,1]`; con un id `9` ausente (archivada) → se descarta; con un id repetido → una sola vez; con `[]` → `[]`.
6. `sumarMinutos` suma los `pesimistaMin` de solo las elegidas (filas no elegidas no suman) y da `0` con `[]`; `aTareasDelBorrador` devuelve `{ tareaId, duracionMin }` en el orden de las elegidas con `duracionMin = pesimistaMin` (no la estimación inicial cuando difiere) y omite ids sin fila. Un test arma las filas con `armarFilasPerfil` y mediciones reales para comprobar que usa la pesimista (p. ej. estimación 10 y mediciones 8 y 18 → 18).
7. `aDatosPlan` (FE-006) con el resultado de `aTareasDelBorrador` y hora y destino fijados devuelve el `DatosPlan` exacto; sin elegidas devuelve `null`.
8. `npm run typecheck` sin errores nuevos y `npm run lint` sin avisos nuevos en los archivos del cambio.

Recorridos en el navegador (`npx expo start --web`, `http://127.0.0.1:8081`, según [la guía de validación](../../validacion.md); sin móvil). Requieren la base de la web con las 6 tareas de serie y `expo-sqlite` funcionando en web; si la persistencia en web falla, se anota como limitación en «Verificación». Hasta que exista `/plan/destino` y `/plan/resultado`, el recorrido entra directamente en `/plan/tareas`; sin el layout montado desde el asistente el borrador no se conserva al recargar, y lo que dependa de ello se anota:

9. **Estado inicial.** Abrir `/plan/tareas` por el flujo (o directo): ninguna tarea elegida, las 6 de serie en «Añadir» en su orden por defecto con sus minutos (los de la estimación o la pesimista si hay mediciones), sin «Total» y «Siguiente» deshabilitado.
10. **Marcar y total.** Marcar «Vestirse» (10) y «Ducha con pelo» (25): «Ducha con pelo» queda **antes** de «Vestirse» (orden por defecto), «Total: 35 min», y desaparecen de «Añadir». «Siguiente» se habilita.
11. **Reordenar.** «Bajar» en «Ducha con pelo»: queda después de «Vestirse»; «Subir» deshabilitado en la primera y «Bajar» en la última. El total no cambia. Marcar ahora «Ducha rápida» (orden por defecto 2): la primera elegida con orden mayor es «Vestirse» (3), así que queda **antes** de ella: «Ducha rápida», «Vestirse», «Ducha con pelo».
12. **Quitar.** «Quitar» devuelve la tarea a «Añadir» en su sitio por defecto y baja el total; quitar la última elegida deja «Siguiente» deshabilitado.
13. **Alta de tarea propia.** «Crear tarea» abre el formulario con minutos vacíos. Con nombre vacío o minutos vacíos / `0` / `2.5`, aparece el error y no se crea nada (comprobar en `/perfil` que no hay tarea nueva). Con «Lectura» y 20, «Crear y añadir»: sale en «Tu plan» al final con 20 min, el total sube 20 y, en `/perfil`, «Lectura» aparece como tarea propia con 20. Si FE-020 ya está cerrada, un valor por encima de su tope se rechaza con el mismo criterio que el perfil.
14. **Pesimista.** Con una tarea con mediciones mayores que su estimación (se registran por el repositorio desde una ruta temporal o consola, anotado en «Verificación»), el paso muestra su pesimista y la frase de humor, y el total la usa.
15. **Siguiente.** Con 2 o más elegidas, «Siguiente» lleva a `/plan/resultado` (ruta no encontrada, esperado hasta FE-009), sin errores nuevos en consola ni en Metro y sin escribir ningún plan (`/perfil` y la base no cambian salvo la tarea del criterio 13).
16. **Volver y conservar.** Con elegidas y reordenadas, ir atrás (botón del navegador o «Atrás») y volver a `/plan/tareas` dentro del mismo asistente: se conservan las elegidas y su orden. Si se sale a `/` y se entra otra vez a «Crear plan», el borrador está vacío y no hay ninguna marcada. Una tarea de serie no se puede archivar, así que el descarte de archivadas (`restaurarElegidas`) se demuestra solo con el criterio 5.

## Fuera

- Cambiar la duración de una tarea solo para un plan, y editar o renombrar tareas desde el asistente (está el perfil, FE-014).
- Arrastrar para reordenar, rutinas o plantillas, tareas en paralelo y tareas «solo para este plan».
- Borrar tareas propias desde el asistente (FE-014).
- Fijar el tope de la estimación (FE-020): aquí solo se hereda.
- El horario, el resultado y confirmar el plan (FE-009), el destino (FE-007) y avisar de una hora demasiado cercana (FE-021).
- Preseleccionar las tareas del último plan o guardar el borrador fuera de memoria.

## Verificación

Comprobaciones con tests y compilador (desde `YaVoy_FRONT`): `npm run typecheck` sin errores (código 0), `npm test` con 243 tests en 22 suites, de ellos 15 en `__tests__/calculo/pasoTareas.test.ts`, y `npm run lint` sin avisos (código 0; `expo lint` no imprime nada).

Recorridos en web (`npx expo start --web --port 8081`, `http://127.0.0.1:8081`), con una sola pestaña del origen. La base web tenía las 6 tareas de serie, «Ducha con pelo» a 180 min (dato ya guardado en esa base, no se ha tocado) y los destinos «En casa» y «Gimnasio».

1. **Marcar con orden por defecto (test).** `marcarTarea` cumple los cuatro casos con `[1,2,3,4]`. Con el orden reordenado, el caso literal `[3,1]` no basta: `2` y `4` no están en esa lista y la regla devuelve copia sin cambios. Ajuste de la prueba: `ordenPorDefecto = [3,2,1,4]` con elegidas `[3,1]`, que da `[3,2,1]` y `[3,1,4]`. El comportamiento no cambia.
2. **Id ya elegido o ausente (test).** Devuelve copia igual y no muta el argumento.
3. **Quitar (test).** `[1,2,3]` quitar 2 → `[1,3]`; quitar uno ausente → copia igual.
4. **Mover (test).** `[1,2,3]`: mover 2 arriba → `[2,1,3]`, abajo → `[1,3,2]`; extremos e id ausente sin cambios; sin mutación.
5. **Restaurar (test).** Orden conservado, id archivado (9) descartado, duplicado una sola vez, `[]` → `[]`. Este es el único punto donde se comprueba el descarte de archivadas, porque una tarea de serie no se puede archivar.
6. **Suma y borrador con la pesimista (test).** `armarFilasPerfil` con estimación 10 y mediciones 8 y 18 da pesimista 18; `sumarMinutos` suma solo las elegidas; `aTareasDelBorrador` sigue el orden de las elegidas y omite ids sin fila.
7. **`aDatosPlan` (test).** Con hora, destino y tareas devuelve el `DatosPlan` exacto; sin elegidas, `null`.
8. **Compilador y lint.** Ver la primera línea de esta sección. En el primer `typecheck` fallaban solo las rutas tipadas de `/plan/tareas` en `destino.tsx`; tras levantar Metro una vez, las rutas se regeneraron y el compilador pasó.
9. **Estado inicial (web).** Al abrir `/plan/tareas` desde `/plan/hora` → `/plan/destino` → «Siguiente»: ninguna elegida, las 6 de serie en «Añadir» en orden por defecto, sin «Total». Ajuste: «Ducha con pelo» aparece a 180 min (estimación guardada en la base web), no a 25. «Siguiente» deshabilitado en este estado no se comprobó por separado; sí tras quitar la última elegida (criterio 12).
10. **Marcar y total (web).** Marcar «Vestirse» (10) y luego «Ducha con pelo»: queda antes de «Vestirse» y el total es 190 (10 + 180). El valor esperado de 35 no aplica por el dato de 180 min. El orden y la desaparición de «Añadir» se cumplen.
11. **Reordenar (web).** «Bajar» en «Ducha con pelo» → «Vestirse», «Ducha con pelo»; total 190 sin cambio; `Subir` de la primera y `Bajar` de la última deshabilitados (comprobado en el DOM). Marcar «Ducha rápida» → «Ducha rápida», «Vestirse», «Ducha con pelo», total 200.
12. **Quitar (web).** «Quitar Ducha rápida» la devuelve a «Añadir» en su sitio por defecto y el total baja a 190. Quitar la última deja «Aún no has elegido ninguna» y «Siguiente» con `aria-disabled=true`.
13. **Alta de tarea propia (web).** «Crear tarea» abre el formulario con minutos vacíos. Nombre vacío → «Escribe un nombre» (muestra un error a la vez, como `perfil.tsx`). Nombre «Lectura» sin minutos, `0` y `2.5` → «Escribe minutos enteros, de 1 a 180» (el rango viene de `MINUTOS_MIN`/`MINUTOS_MAX`, FE-020). «Lectura» con 20 → «Lectura 20 min» al final de «Tu plan», total 210, formulario cerrado. En `/perfil`, «Lectura» aparece con 20 min. El rechazo de un valor por encima de 180 lo cubre `validarEdicion` (tests de `perfil`), no se probó en web.
14. **Pesimista (web).** Se registraron dos mediciones de «Ducha rápida» (8 y 18 min) con una ruta temporal (`src/app/tmp-medicion.tsx`, que escribe con el repositorio y se borró después; respuesta `ok`). Al abrir el paso: «Ducha rápida» muestra 18 min y «Dices 10 min, pero sueles tardar 18». Marcada, el total es 18 min. Las mediciones quedan en la base web de desarrollo.
15. **Siguiente (web).** Con dos elegidas, «Siguiente» lleva a `/plan/resultado`, que muestra la pantalla de ruta no encontrada (esperado hasta FE-009). En la consola no aparecen errores nuevos; los `createSyncAccessHandle` son de cargas anteriores (FE-023). No se escribe ningún plan.
16. **Volver y conservar (web; FE-024 incluido).** Con «Maquillarse» y «Vestirse» (en ese orden), «Atrás» vuelve a `/plan/destino` con «Gimnasio» aún marcado (borde de selección) y «Siguiente» devuelve a `/plan/tareas` con las dos y su orden. La hora se cambió a 13:35 y, tras ir a destino, tareas y volver dos veces, sigue en 13:35. Salir a `/` (carga completa) y entrar en «Crear plan» deja el borrador vacío y sin ninguna marcada. Que una tarea archivada se descarte se demuestra solo con el criterio 5 (test).

Hallazgos y limitaciones:
- Eliminado el cast `as never` de las rutas a `/plan/tareas` en `destino.tsx` (FE-024 retirado de `tasks/mark/tareas_fe.md`). Permanece el de `/plan/resultado` en `tareas.tsx`, previsto por la spec hasta que FE-009 cree la ruta.
- La base web de desarrollo volvió a fallar con `createSyncAccessHandle` (FE-023) al cargar la página con otra pestaña del mismo origen abierta. Se resolvió cerrando esa pestaña y esperando. Es la misma limitación ya registrada.
- Sin criterios `(dispositivo)` en esta spec: no se ha comprobado nada en el móvil, según la decisión vigente.
- Lo que no se valida: el alta con el teclado numérico real y la validación de tope por encima de 180 en web.
