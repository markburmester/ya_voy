# FE-007 — Elegir o crear el destino en el asistente

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Es el **segundo paso del asistente** (FE-006 hora y nombre → FE-007 destino → FE-008 tareas → FE-009 resultado). La usuaria elige uno de sus destinos frecuentes, crea uno nuevo (nombre, trayecto y colchón de 5 min por defecto) o pulsa «Sin trayecto» si queda en casa. El destino da el trayecto y el colchón de la fórmula `salida = hora del plan − margen − (trayecto + colchón)` (FE-002).
- Decisiones de producto (2026-12-10):
  - **Un destino nuevo se guarda siempre** como destino frecuente (`destinos.crear`): sale en la lista de ajustes y queda elegido. Así el plan siempre apunta a un destino de la base (`planes.destino_id` es obligatorio) y el borrador sigue guardando solo `destinoId`.
  - **No se ajusta el trayecto solo para este plan.** El plan usa el trayecto y el colchón guardados del destino; para cambiarlos se edita el destino en ajustes. Corregir el trayecto después del plan es FE-013.
  - **Sin destinos guardados**, el paso muestra directamente el formulario de alta, con un texto que explica que aún no hay ninguno.
  - **«Sin trayecto»** es un atajo, no un caso nuevo del modelo: elige un destino normal llamado «En casa» con trayecto 0 y colchón 0. Si ya existe uno así (mismo nombre sin distinguir mayúsculas ni espacios, y 0 + 0) se reutiliza; si no, se crea una vez. Es un destino más: se ve y se puede editar o borrar en ajustes.
- La validación del formulario **reutiliza la de FE-015** (`validarDestino`, `RANGOS`, `COLCHON_POR_DEFECTO_MIN`) y los componentes `CampoMinutos` y `textoErrorMinutos`. La única lógica nueva es pura: reconocer el destino «En casa» entre los existentes (`src/calculo/pasoDestino.ts`), con test.
- El formulario va **dentro de la misma pantalla** y no navega a `/ajustes/destino`: así el borrador no se pierde ni hay que volver a esta pantalla. El borrador (FE-006) ya tiene `fijarDestino`; **no se añaden acciones nuevas** y esta tarea solo toca `destinoId`. FE-008 amplía el borrador por su lado (`tareas`), sin solaparse.
- Al terminar este paso se navega a `/plan/tareas`, que crea FE-008. Hasta entonces esa ruta no existe y Expo Router muestra su pantalla de ruta no encontrada: se navega con `as never` (como hacía FE-006 con esta ruta) y FE-008 lo retira.
- Se leen y escriben destinos con el repositorio de FE-001; no hay tablas, columnas, migraciones, notificaciones programadas ni claves de ajustes nuevas. Sin dependencias nuevas.

## Comportamiento

### Archivos

| Archivo | Contenido |
|---|---|
| `src/calculo/pasoDestino.ts` (nuevo) | `DESTINO_EN_CASA` y `buscarDestinoEnCasa`. Puro, sin React ni Expo. |
| `src/app/plan/destino.tsx` (nuevo) | Ruta `/plan/destino`, paso 2. |
| `src/app/plan/hora.tsx` | Se quita el cast: `router.push('/plan/destino')` (era `as never`). Es la tarea **FE-022**, absorbida aquí. |
| `src/tema/textos.ts` | Claves `destino…` en el grupo plano `textos.asistente` (título, pregunta, resumen de minutos de cada destino, texto de «sin destinos», «Sin trayecto», errores de carga y guardado). |
| `__tests__/calculo/pasoDestino.test.ts` (nuevo) | Tests de la función pura. |

### `src/calculo/pasoDestino.ts`

```ts
import type { Destino } from '@/datos/tipos';

export const DESTINO_EN_CASA = { nombre: 'En casa', trayectoMin: 0, colchonMin: 0 } as const;

export function buscarDestinoEnCasa(destinos: Destino[]): Destino | null;
```

- `buscarDestinoEnCasa` devuelve el primer destino de la lista (en su orden) cuyo nombre, recortado y pasado a minúsculas en español (`toLocaleLowerCase('es')`), es igual al de `DESTINO_EN_CASA`, con `trayectoMin === 0` y `colchonMin === 0`; si no hay ninguno, `null`. «En casa» con trayecto o colchón distintos de 0 no cuenta. No toca la base.

### `src/app/plan/destino.tsx` (`/plan/destino`)

Dentro de `Pantalla`, con `Texto` y `Boton` (FE-016), colores con `useTema()` y textos de `textos.asistente`. Lee y escribe el borrador solo con `useBorrador()`. Datos con `crearRepositorio(await abrirBase())`; la pantalla no escribe SQL.

- **Carga**: al montarse llama `repo.destinos.listar()` (ya excluye archivados y viene ordenado por nombre). Mientras carga no muestra lista ni formulario. Si falla, muestra el mensaje de error de carga (sin lista ni formulario; el botón «Atrás» sigue disponible) y se escribe `console.error`.
- **Estado de la pantalla**: `lista` o `formulario`. Empieza en `lista` si hay al menos un destino y en `formulario` si no hay ninguno. Con la lista vacía el formulario muestra además el texto de «aún no tienes destinos»; en ese caso no hay botón para volver a la lista. Si hay destinos, el formulario tiene un botón «Cancelar» que vuelve a la lista sin guardar.
- **Lista**: un botón por destino con su nombre y su resumen («15 min de trayecto + 5 de colchón»); tocarlo lo marca como elegido (selección única). Si el borrador ya tiene `destinoId` y ese destino sigue en la lista, aparece marcado al entrar (volver desde el paso 3 conserva la elección); si no, no hay ninguno marcado. Debajo, «Añadir destino» (abre el formulario) y «Siguiente».
- **Siguiente** (solo habilitado con un destino marcado): despacha `fijarDestino` con su id y navega con `router.push('/plan/tareas' as never)`. No escribe en la base.
- **Sin trayecto**: botón visible en la lista y en el formulario, con un texto breve («Quedo en casa»). Al pulsarlo: `repo.destinos.listar()` de nuevo (por si cambió), `buscarDestinoEnCasa`; si devuelve un destino, se usa; si no, `repo.destinos.crear(DESTINO_EN_CASA)`. Despacha `fijarDestino` con su id y navega a `/plan/tareas` igual que «Siguiente». Mientras trabaja queda deshabilitado (evita crear dos veces).
- **Formulario de alta**: campos y validación iguales a `ajustes/destino.tsx` (FE-015): nombre (`TextInput`), trayecto (`CampoMinutos`, `RANGOS.trayectoMin`, vacío al empezar) y colchón (`CampoMinutos`, `RANGOS.colchonMin`, `String(COLCHON_POR_DEFECTO_MIN)` al empezar), con los textos de ayuda de FE-015. «Guardar y elegir» llama `validarDestino({ nombre, trayecto, colchon })`; con errores los muestra bajo cada campo (con `textoErrorMinutos`) sin escribir nada; un campo borra su error al editarse. Con `ok`, `repo.destinos.crear(resultado.destino)`, despacha `fijarDestino` con el `id` devuelto y navega a `/plan/tareas`. Si `crear` falla, aviso de error de guardado, no navega y se puede reintentar; se escribe `console.error`.
- **Atrás**: botón «Atrás» (`textos.general.atras`) igual que en `hora.tsx`: `router.back()` si se puede y, si no, `router.replace('/')`. Volver a `/plan/hora` conserva la hora y el nombre (FE-006). El destino elegido se queda en el borrador.
- Si el destino se crea y luego falla la navegación o se vuelve atrás desde el paso 3, el destino ya existe en la lista: no se deshace. Es coherente con «se guarda siempre».

### Lo que no puede cambiar

- `Borrador`, `AccionBorrador` y `reducirBorrador` (FE-006): no se añaden acciones. `fijarDestino` solo toca `destinoId`.
- `validarDestino`, `RANGOS`, `CampoMinutos` y `repo.destinos` (FE-015, FE-001): se usan tal cual.
- `DatosPlan` y el esquema de la base: sin cambios.

### Ajustes a documentos al cerrar

- `specs/mapa.md`: filas de `src/app/plan/`, `src/calculo/` y `src/asistente/` (la ruta `destino.tsx` existe y el cast desaparece).
- `specs/modelo.md`: sin cambios.

## Criterios

Con tests y compilador (desde `YaVoy_FRONT`: `npm test`, `npm run typecheck`, `npm run lint`):

1. `buscarDestinoEnCasa`: lista vacía → `null`; `{ nombre: 'En casa', 0, 0 }` → ese destino; `'  EN CASA '` con 0 + 0 → ese destino; `'En casa'` con trayecto 10 o colchón 5 → `null`; `'Casa'` con 0 + 0 → `null`; dos candidatos válidos → el primero de la lista.
2. `npm run typecheck` sin errores nuevos (sin el cast en `hora.tsx`; si las rutas tipadas aún no conocen `/plan/destino`, arranca `npx expo start --web` una vez para regenerarlas) y `npm run lint` sin avisos nuevos en los archivos del cambio. No quedan `as never` de `/plan/destino`.
3. Ningún cambio en `src/asistente/borrador.ts` ni en los tests del borrador; `npm test` completo en verde.

Recorridos en el navegador (`npx expo start --web`, `http://127.0.0.1:8081`, según [la guía de validación](../../validacion.md); sin móvil). `expo-sqlite` en web usa su implementación wasm: sirve para recorrer el flujo, no como evidencia de la persistencia nativa. Se parte de una base nueva (sin destinos) o se borran los datos del sitio:

4. **Sin destinos.** `/` → «Crear plan» → elegir hora → «Siguiente»: se abre `/plan/destino` con el formulario de alta abierto, el texto de que aún no hay destinos y sin botón «Cancelar». El colchón aparece en 5 y el trayecto vacío.
5. **Alta válida.** Escribir «Gimnasio», trayecto 15, colchón 5 y pulsar «Guardar y elegir»: la URL pasa a `/plan/tareas` (ruta no encontrada, esperado hasta FE-008) y, en `/ajustes`, «Gimnasio» sale en la lista de destinos con 15 y 5. Consola sin errores nuevos.
6. **Validación.** Con el nombre vacío, el trayecto vacío o fuera de rango (241), o el colchón 61, «Guardar y elegir» muestra los errores de FE-015 bajo cada campo y no crea nada (la lista de `/ajustes` no cambia). Los botones −/+ respetan los rangos.
7. **Lista y elegir.** Con al menos un destino guardado (crear uno desde `/ajustes`), el flujo abre la lista con su nombre y minutos, ordenados por nombre, sin ninguno marcado y con «Siguiente» deshabilitado. Tocar un destino lo marca y habilita «Siguiente»; «Siguiente» lleva a `/plan/tareas`. No se crea ningún destino nuevo en la base.
8. **Volver y conservar.** Desde la ruta del paso 3, volver a `/plan/destino` (botón del navegador): el destino elegido sigue marcado. «Atrás» de nuevo lleva a `/plan/hora` con la hora y el nombre conservados. *Nota:* mientras `/plan/tareas` no exista, el layout `plan/` puede desmontarse y perder el borrador (como en FE-006); si pasa, este recorrido se hace con una ruta temporal `plan/tareas.tsx` que se borra después, y se anota en «Verificación».
9. **Añadir desde la lista.** Con destinos, «Añadir destino» abre el formulario con «Cancelar»; «Cancelar» vuelve a la lista sin cambios; crear uno nuevo lo elige y avanza.
10. **Sin trayecto.** Pulsar «Sin trayecto» con la base sin «En casa»: se crea «En casa» con 0 y 0 (visible en `/ajustes`) y se avanza a `/plan/tareas`. Repetir el flujo y pulsarlo otra vez: no se crea un segundo «En casa» (en `/ajustes` sigue habiendo uno). Con un «En casa» de 10 min de trayecto, «Sin trayecto» crea otro con 0 y 0.
11. **Error de guardado.** Simulado en la página (por ejemplo, haciendo fallar `destinos.crear` con una sustitución temporal): aparece el aviso de error, no se navega y se puede reintentar. Si no se puede simular en el navegador, se anota como limitación.
12. **Tema.** En modo claro y oscuro (`resize_window` con `colorScheme`) la lista, el estado marcado, el formulario y los errores se leen bien.

Limitación esperada: la persistencia real en Android (`expo-sqlite` nativo) no se comprueba aquí (decisión del 2026-12-09); no hay criterios `(dispositivo)`.

## Fuera

- Ajustar el trayecto o el colchón solo para un plan, o un destino de un solo uso que no se guarde.
- Editar o borrar destinos desde el asistente (se hace en `/ajustes`, FE-015); reordenar o buscar en la lista.
- Un plan sin destino (`destino_id` nulo): «Sin trayecto» es un destino normal «En casa» con 0 + 0.
- Corregir el trayecto tras el plan (FE-013), elegir tareas (FE-008) y mostrar el horario (FE-009).
- Pedir una hora de salida o avisar de que no da tiempo (FE-021).
- Persistir el borrador entre cierres de la app.

## Verificación

Hecha el 2026-12-14. Compilador, tests y lint desde `YaVoy_FRONT` (`npm run typecheck`, `npm test`, `npm run lint`). Recorridos en la web con `npx expo start --web --port 8081` y `http://127.0.0.1:8081`; sin móvil.

1. **`buscarDestinoEnCasa`.** `__tests__/calculo/pasoDestino.test.ts`, 7 pruebas: lista vacía → `null`; «En casa» con 0 y 0 → ese destino; «  EN CASA » con 0 y 0 → ese destino; «En casa» con trayecto 10 o colchón 5 → `null`; «Casa» con 0 y 0 → `null`; dos candidatos válidos → el primero de la lista. Todas pasan. Cumple.
2. **Compilador y lint.** La primera ejecución de `npm run typecheck` falló con TS2345 en `hora.tsx` porque `/plan/destino` aún no estaba en los tipos de rutas. Tras levantar Metro, que regenera `.expo/types/router.d.ts`, sale con código 0. `npm run lint` sale con código 0. No quedan `as never` hacia `/plan/destino`. Quedan dos `as never` hacia `/plan/tareas` en `destino.tsx`, provisionales hasta FE-008. Cumple.
3. **Borrador sin cambios.** `git diff` vacío en `src/asistente/` y `__tests__/asistente/`. `npm test`: 21 suites y 228 pruebas en verde (221 antes de este cambio más las 7 nuevas). Cumple.
4. **Sin destinos (web).** Con la base sin destinos activos, `/` → «Crear plan» → elegir hora → «Siguiente» abre `/plan/destino` con el formulario de alta, el texto «Aún no tienes destinos…», sin «Cancelar», colchón en 5 y trayecto vacío. Cumple.
5. **Alta válida (web).** «Gimnasio», trayecto 15, colchón 5 → «Guardar y elegir»: la URL pasa a `/plan/tareas` (ruta no encontrada, esperado). En `/ajustes`, «Gimnasio» sale con «15 min de trayecto + 5 de colchón». Sin errores en consola. Cumple.
6. **Validación (web).** Con nombre y trayecto vacíos: «Escribe un nombre» y «Falta este dato». Con trayecto 241 y colchón 61: «Debe estar entre 0 y 240» y «Debe estar entre 0 y 60». Ningún intento creó destino: al siguiente paso la lista solo tenía «Gimnasio». Con trayecto 240, «Sumar» del trayecto queda deshabilitado y el colchón sigue sumando. Cumple.
7. **Lista y elegir (web).** Con un destino: la lista muestra nombre y minutos, sin marcar, con «Siguiente» deshabilitado. Tocar «Gimnasio» lo marca y habilita «Siguiente», que lleva a `/plan/tareas`. Elegir no creó destinos. Con tres destinos la lista sale ordenada por nombre («En casa» 10 + 5, «En casa» 0 + 0, «Gimnasio»). Cumple.
8. **Volver y conservar (web).** Sin ruta `plan/tareas`, no se cumple: al volver desde la ruta no encontrada, el layout `plan/` se remonta y «Gimnasio» ya no sale marcado (hallazgo FE-024). Con una ruta temporal `plan/tareas.tsx`, creada solo para esta comprobación y borrada después: volver con el navegador a `/plan/destino` mantiene «Gimnasio» marcado y «Siguiente» habilitado; «Atrás» lleva a `/plan/hora` con 13:20 y el nombre «Prueba» conservados. Cumple con ruta temporal.
9. **Añadir desde la lista (web).** «Añadir destino» abre el formulario con «Cancelar»; «Cancelar» vuelve a la lista con «Gimnasio» todavía marcado. Dar de alta «En casa» con trayecto 10 (colchón 5) lo deja elegido y avanza a `/plan/tareas` (con la ruta temporal). Cumple.
10. **Sin trayecto (web).** Con «Gimnasio» y «En casa» 10 + 5 (sin «En casa» 0 + 0), «Sin trayecto» crea «En casa» 0 + 0, lo deja marcado y avanza; pulsarlo otra vez no crea otro (siguen tres destinos). Con la base sin ningún «En casa» (se archivaron los de prueba), «Sin trayecto» crea «En casa» 0 + 0 y avanza; en `/ajustes` aparecen «En casa» (0 min de trayecto + 0 de colchón) y «Gimnasio». Cumple.
11. **Error de guardado.** No comprobado: desde el navegador no hay forma de forzar un fallo de `destinos.crear` sin modificar código, y no se modificó. Limitación anotada abajo.
12. **Tema (web).** En oscuro, el formulario, el destino marcado y la lista se leen bien. En claro (`resize_window` con `colorScheme` light), el formulario con el error «Escribe un nombre» y la lista con «En casa» marcado se leen bien. Cumple.

**Ajuste no descrito en la spec.** Si «Sin trayecto» falla al buscar o crear el destino, la pantalla muestra `textos.asistente.destinoErrorGuardar`. La spec no fija el texto de ese fallo; se reutiliza el de guardado porque el atajo es una escritura.

**Limitaciones (no bloquean el cierre).**
- Criterio 11 sin comprobar en el navegador (ver punto 11).
- Hasta FE-008, el criterio 8 solo se cumple con la ruta temporal. Sin ella, volver desde `/plan/tareas` pierde el destino marcado (FE-024).
- Para archivar los destinos de prueba con «Borrar» de `/ajustes` se forzó `window.confirm` a aceptar en la pestaña de prueba, porque el navegador integrado responde «Cancelar» a los diálogos. Solo afecta a la base de la web de desarrollo.
- La web usa `expo-sqlite` sobre OPFS, no el motor nativo de Android: la persistencia no se demuestra aquí.
- La web no ha vuelto a fallar con `createSyncAccessHandle` durante esta verificación; no se recargó la página mientras se probaba.
