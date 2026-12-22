# Modelo

Datos e invariantes de Ya Voy tal como están implementados (**FE-001**). Todo vive en una base SQLite local (`yavoy.db`, `expo-sqlite`); nada sale del dispositivo. Las decisiones de producto de la v1 que aún no están implementadas están en [plan_v1.md](../tasks/mark/plan_v1.md).

## Esquema

La versión del esquema vive en `PRAGMA user_version` (hoy **2**). `migrar(db)` (`src/datos/esquema.ts`) aplica en una transacción las migraciones que faltan; si la base trae una versión mayor que la conocida, lanza `ErrorDatos`. Cada cambio del esquema es una migración nueva, nunca una edición de la anterior.

| Tabla | Columnas | Restricciones |
|---|---|---|
| `tareas` | `id`, `nombre`, `orden`, `estimacion_min`, `predefinida`, `archivada` | `estimacion_min > 0`; `predefinida` y `archivada` valen 0 o 1 (`archivada` 0 por defecto) |
| `mediciones` | `id`, `tarea_id`, `minutos`, `medida_en` | `tarea_id` → `tareas`; `minutos > 0`; índice `(tarea_id, medida_en DESC, id DESC)` |
| `destinos` | `id`, `nombre`, `trayecto_min`, `colchon_min`, `archivado` | `trayecto_min >= 0`; `colchon_min >= 0` (5 por defecto); `archivado` 0 o 1 |
| `planes` | `id`, `nombre`, `hora_plan`, `destino_id`, `estado`, `minutos_tarde`, `creado_en` | `nombre` y `minutos_tarde` admiten `NULL`; `destino_id` → `destinos`; `estado` en (`activo`, `cancelado`, `terminado`); `minutos_tarde >= 0`; índice único parcial `un_solo_plan_activo` sobre `planes(estado)` donde `estado = 'activo'` |
| `plan_tareas` | `plan_id`, `posicion`, `tarea_id`, `duracion_min` | clave primaria `(plan_id, posicion)`; `plan_id` → `planes` con `ON DELETE CASCADE`; `tarea_id` → `tareas`; `duracion_min > 0` |
| `ajustes` | `id`, `margen_min`, `preaviso_min`, `onboarding_hecho` | una única fila (`id = 1`); los minutos `>= 0`; `onboarding_hecho` 0 o 1 (0 por defecto, migración 2, FE-005) |

Las claves foráneas se activan con `PRAGMA foreign_keys = ON` al abrir la base (`abrirBase`) y en la base en memoria de los tests.

## Reglas

- **Un plan activo a la vez.** Lo impone el índice único parcial de la base y lo comprueba `planes.crear` antes de insertar.
- **Estados del plan.** Nace `activo`. Solo desde `activo` pasa a `cancelado` (`cancelar`, que ya usa la pantalla del plan activo, FE-011) o `terminado` (`terminar`). No hay estado de «revisión pendiente»: es lógica sobre `hora_plan` (`ahora >= hora_plan`, `revisionDisponible`; el inicio la usa con `decidirInicio`, FE-012 y FE-013). La revisión (`planes.cerrarRevision`, FE-013) pasa un plan `activo` a `terminado` en una transacción: guarda una medición por cada tarea cuyos minutos cambió la usuaria (`plan_tareas.duracion_min` no se toca), puede corregir `destinos.trayecto_min` (si el destino está archivado no se escribe) y fija `minutos_tarde` (0 o más, nunca `NULL`).
- **Puntualidad (`minutos_tarde`).** `NULL` = sin revisar; `0` = llegó a tiempo; `n > 0` = llegó `n` minutos tarde. Solo un plan `terminado` lo tiene distinto de `NULL`.
- **Duración previa.** `plan_tareas.duracion_min` guarda la duración usada al planificar; no cambia cuando cambia la estimación de la tarea. El nombre de la tarea se lee con un `JOIN` (el actual).
- **Archivar en vez de borrar.** Borrar una tarea propia o un destino los marca (`archivada` / `archivado` = 1). Desaparecen de `listar` y no se pueden usar en un plan nuevo, pero `obtener`, las mediciones y los planes históricos los siguen viendo. `destinos.actualizar` rechaza un destino archivado sin escribir nada (FE-015). `tareas.renombrar` y `tareas.fijarEstimacion` hacen lo mismo con una tarea archivada (`ErrorDatos`, FE-014). Las tareas predefinidas no se pueden archivar, pero sí renombrar y cambiar su estimación.
- **«En casa».** Es un destino interno: nombre «En casa» sin distinguir mayúsculas ni espacios alrededor, trayecto 0 y colchón 0 (`buscarDestinoEnCasa`, `src/calculo/pasoDestino.ts`). Se crea la primera vez que se elige en el paso de destino, no aparece en las listas de destinos de la interfaz (`quitarDestinoEnCasa`; `destinos.listar` sí lo devuelve) y la revisión no corrige su trayecto (FE-030).
- **Orden.** `tareas.orden` es el orden por defecto; una tarea nueva toma el máximo actual (archivadas incluidas) + 1. El orden de cada plan está en `plan_tareas.posicion`, desde 0. `destinos.listar` ordena por nombre con `localeCompare` en español sin distinguir mayúsculas ni acentos, y a igualdad por `id` (FE-015); `COLLATE NOCASE` no sirve porque solo pliega ASCII.
- **Límites de la interfaz.** Los rangos de minutos de la pantalla de ajustes (margen 0–60, preaviso 0–120, trayecto 0–240, colchón 0–60) están en `RANGOS` (`src/calculo/ajustes.ts`). El repositorio solo exige enteros mayores o iguales que 0, y `ajustes.guardar` y `destinos.crear` no tienen límite superior (FE-015). La estimación de una tarea va de 1 a 180 (`MINUTOS_MIN`, `MINUTOS_MAX` en `src/calculo/minutosOnboarding.ts`) en el onboarding y en el perfil (`validarEdicion`, FE-020); el repositorio (`tareas.crear`, `tareas.fijarEstimacion`) no la limita por arriba.
- **Fechas.** `hora_plan`, `creado_en` y `medida_en` son milisegundos desde 1970 (`number`), sin zona horaria. Los minutos son enteros.
- **Validación.** El repositorio recorta los nombres (no pueden quedar vacíos), exige enteros en los minutos y lanza `ErrorDatos`, sin escribir nada, ante cualquier infracción o id inexistente.
- **Onboarding.** `ajustes.onboarding_hecho` vale 0 hasta que la usuaria completa el onboarding. `onboarding.completar` guarda en una sola transacción la estimación de cada tarea predefinida (sin crear mediciones) y pone la marca a 1; una vez en 1 no se puede volver a llamar, para no pisar estimaciones editadas después. `Ajustes` y `ajustes.guardar` no incluyen la marca.
- **Borrador del asistente.** El plan a medias no se guarda en la base: vive en memoria (`Borrador`, `src/asistente/borrador.ts`) mientras está montado el layout `plan/`, y se pierde al salir o cerrar la app. `aDatosPlan` lo convierte en `DatosPlan` solo si tiene hora, destino y al menos una tarea (FE-006). Las tareas del borrador guardan su `tareaId` en el orden del plan y `duracionMin` igual a la pesimista del momento (FE-008); al volver atrás y avanzar se restauran sin las tareas archivadas entretanto. El paso de la hora (`validarPasoHora`) exige hoy, posterior a ahora, y un nombre de 40 caracteres como máximo tras recortarlo, o `null` si queda vacío.
- **Sin avisos en la base.** Las notificaciones programadas viven en el sistema (`expo-notifications`), no en la base: no se guardan sus identificadores y cancelar es cancelar todas (FE-010). No hay claves de ajustes fuera de `ajustes`.

## Semilla

La migración 1 inserta, con `predefinida = 1` y `orden` 1 a 6 (`src/datos/semilla.ts`):

| Tarea | Estimación inicial (min) |
|---|---|
| Ducha con pelo | 25 |
| Ducha rápida | 10 |
| Vestirse | 10 |
| Maquillarse | 15 |
| Comer algo | 15 |
| Preparar bolso | 5 |

y la fila de `ajustes` con `margen_min = 10` y `preaviso_min = 10`. El onboarding (FE-005) sustituye una sola vez esas estimaciones con las que indique la usuaria.

## Acceso

Solo `src/datos/repositorio.ts` escribe SQL. Las pantallas llaman `crearRepositorio(await abrirBase())` y las funciones de cálculo no tocan la base. Los tipos están en `src/datos/tipos.ts`.
