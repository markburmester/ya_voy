# FE-001 — Crear la persistencia local con expo-sqlite

Modelo: gpt-6.1-sol | claude-sonnet-5.5

## Explicación y base teórica

- Ya Voy guarda todo en el teléfono, en una base SQLite de `expo-sqlite`. Esta tarea crea esa base: el esquema versionado, las migraciones, una semilla con las tareas predefinidas y un **repositorio** tipado. El repositorio es el único sitio que escribe SQL; las pantallas y las funciones de cálculo solo lo llaman.
- Se crean estas tablas (todas nuevas):
  - `tareas`: `id`, `nombre`, `orden` (orden por defecto), `estimacion_min`, `predefinida` (0/1), `archivada` (0/1).
  - `mediciones`: `id`, `tarea_id`, `minutos`, `medida_en`. Cada fila es un tiempo real corregido por la usuaria; FE-003 usará las últimas 5.
  - `destinos`: `id`, `nombre`, `trayecto_min`, `colchon_min` (5 por defecto), `archivado` (0/1).
  - `planes`: `id`, `nombre` (opcional), `hora_plan`, `destino_id`, `estado` (`activo`, `cancelado` o `terminado`), `minutos_tarde` (puntualidad), `creado_en`.
  - `plan_tareas`: `plan_id`, `posicion`, `tarea_id`, `duracion_min`. Son las tareas del plan en su orden, con la duración que se usó al planificar (la estimación pesimista cambia con el tiempo y la revisión necesita mostrar lo que se previó).
  - `ajustes`: una única fila con `margen_min` (10) y `preaviso_min` (10).
- No hay notificaciones programadas ni claves de ajustes fuera de la tabla `ajustes`.
- **Migraciones**: la versión del esquema vive en `PRAGMA user_version`, que SQLite guarda dentro del archivo. Cada migración es una función que lleva la base de la versión `n` a la `n + 1`; al abrir, se aplican las que faltan, todas dentro de una transacción, de modo que un fallo no deja el esquema a medias. Una app ya instalada con la versión 1 recibirá en el futuro la 2 sin perder datos.
- **Archivar en vez de borrar**: borrar una tarea o un destino propios los marca como archivados (`archivada` / `archivado` = 1). Desaparecen de las listas y del asistente, pero el historial de planes y las mediciones siguen apuntando a ellos. Así las claves foráneas nunca quedan rotas.
- **Un plan activo a la vez**: lo impone la propia base con un índice único parcial sobre `planes(estado)` donde `estado = 'activo'`, no solo el código.
- **Fechas**: la hora de un plan y las marcas de tiempo son milisegundos desde 1970 (`number`), sin zona horaria en la base. Los minutos son enteros.
- **Pruebas**: el repositorio depende de la interfaz `BaseDatos`, un subconjunto de `SQLiteDatabase`. En Jest se le pasa una base SQL real **en memoria** con el módulo `node:sqlite` de Node (Node 24 en este equipo, sin dependencias nuevas), tras un adaptador pequeño. Así los tests ejecutan el SQL y las migraciones de verdad, pero no prueban el motor nativo de Android: eso lo cubre el criterio `(dispositivo)`.
- `expo-sqlite` lo instala **ENT-002**. Esta tarea no lo instala; solo lo usa en `abrirBase.ts`.

## Comportamiento

### Requisito previo

ENT-002 cerrada o, al menos, `expo-sqlite` presente en `YaVoy_FRONT/package.json`. Si no lo está, se para y se avisa: no se instala aquí.

### Archivos

Todo en `YaVoy_FRONT/`. Alias `@/` → `src/`.

#### `src/datos/tipos.ts`

```ts
export type EstadoPlan = 'activo' | 'cancelado' | 'terminado';

export type Tarea = {
  id: number;
  nombre: string;
  orden: number;
  estimacionMin: number;
  predefinida: boolean;
};

export type Medicion = { id: number; tareaId: number; minutos: number; medidaEn: number };

export type Destino = { id: number; nombre: string; trayectoMin: number; colchonMin: number };

export type TareaDePlan = { tareaId: number; nombre: string; duracionMin: number };

export type Plan = {
  id: number;
  nombre: string | null;
  horaPlan: number;
  destinoId: number;
  estado: EstadoPlan;
  minutosTarde: number | null;
  creadoEn: number;
  tareas: TareaDePlan[];
};

export type DatosPlan = {
  nombre: string | null;
  horaPlan: number;
  destinoId: number;
  tareas: { tareaId: number; duracionMin: number }[];
};

export type Ajustes = { margenMin: number; preavisoMin: number };

export class ErrorDatos extends Error {}
```

- `minutosTarde`: `null` = sin revisar; `0` = llegó a tiempo; `n > 0` = llegó `n` minutos tarde. Solo un plan `terminado` puede tenerlo distinto de `null`.
- `Plan.tareas` va ordenada por `posicion`; `TareaDePlan.nombre` es el nombre actual de la tarea (se lee con un `JOIN`).

#### `src/datos/baseDatos.ts`

```ts
export type Parametro = string | number | null;

export interface BaseDatos {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: Parametro[]): Promise<{ changes: number; lastInsertRowId: number }>;
  getAllAsync<T>(sql: string, params?: Parametro[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params?: Parametro[]): Promise<T | null>;
  withTransactionAsync(tarea: () => Promise<void>): Promise<void>;
}
```

- Es un subconjunto de `SQLiteDatabase` de `expo-sqlite`: el objeto real debe poder asignarse a `BaseDatos` sin conversiones.
- El repositorio no devuelve valores desde `withTransactionAsync`: los guarda en una variable de fuera.
- `withTransactionAsync` no es exclusiva: no se lanzan operaciones del repositorio en paralelo sobre la misma base.

#### `src/datos/esquema.ts`

```ts
export const VERSION_ESQUEMA: number;
export const MIGRACIONES: ((db: BaseDatos) => Promise<void>)[];
export async function migrar(db: BaseDatos): Promise<void>;
```

- `MIGRACIONES[i]` lleva la base de la versión `i` a la `i + 1`. `VERSION_ESQUEMA` es `MIGRACIONES.length` (1 en esta tarea).
- `migrar`: lee `PRAGMA user_version` con `getFirstAsync<{ user_version: number }>`; si es mayor que `VERSION_ESQUEMA`, lanza `ErrorDatos` (la base viene de una app más nueva); si es igual, no hace nada; si es menor, dentro de `withTransactionAsync` aplica en orden las migraciones que faltan y ejecuta `PRAGMA user_version = <VERSION_ESQUEMA>` al final.
- Es idempotente: llamarla dos veces seguidas no cambia nada la segunda.
- La migración 1 (`MIGRACIONES[0]`) crea las seis tablas con estas restricciones, y lo que no se nombra se deduce de las columnas del apartado anterior:

```sql
CREATE TABLE tareas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  orden INTEGER NOT NULL,
  estimacion_min INTEGER NOT NULL CHECK (estimacion_min > 0),
  predefinida INTEGER NOT NULL CHECK (predefinida IN (0, 1)),
  archivada INTEGER NOT NULL DEFAULT 0 CHECK (archivada IN (0, 1))
);
CREATE TABLE mediciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tarea_id INTEGER NOT NULL REFERENCES tareas(id),
  minutos INTEGER NOT NULL CHECK (minutos > 0),
  medida_en INTEGER NOT NULL
);
CREATE INDEX mediciones_por_tarea ON mediciones (tarea_id, medida_en DESC, id DESC);
CREATE TABLE destinos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  trayecto_min INTEGER NOT NULL CHECK (trayecto_min >= 0),
  colchon_min INTEGER NOT NULL DEFAULT 5 CHECK (colchon_min >= 0),
  archivado INTEGER NOT NULL DEFAULT 0 CHECK (archivado IN (0, 1))
);
CREATE TABLE planes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT,
  hora_plan INTEGER NOT NULL,
  destino_id INTEGER NOT NULL REFERENCES destinos(id),
  estado TEXT NOT NULL CHECK (estado IN ('activo', 'cancelado', 'terminado')),
  minutos_tarde INTEGER CHECK (minutos_tarde >= 0),
  creado_en INTEGER NOT NULL
);
CREATE UNIQUE INDEX un_solo_plan_activo ON planes (estado) WHERE estado = 'activo';
CREATE TABLE plan_tareas (
  plan_id INTEGER NOT NULL REFERENCES planes(id) ON DELETE CASCADE,
  posicion INTEGER NOT NULL,
  tarea_id INTEGER NOT NULL REFERENCES tareas(id),
  duracion_min INTEGER NOT NULL CHECK (duracion_min > 0),
  PRIMARY KEY (plan_id, posicion)
);
CREATE TABLE ajustes (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  margen_min INTEGER NOT NULL CHECK (margen_min >= 0),
  preaviso_min INTEGER NOT NULL CHECK (preaviso_min >= 0)
);
INSERT INTO ajustes (id, margen_min, preaviso_min) VALUES (1, 10, 10);
```

- Después, la misma migración inserta la semilla (ver `semilla.ts`) con `runAsync` y parámetros.

#### `src/datos/semilla.ts`

```ts
export const TAREAS_PREDEFINIDAS: { nombre: string; estimacionMin: number }[];
```

En este orden (el índice + 1 es su `orden`), todas con `predefinida = 1`:

| Nombre | Estimación inicial (min) |
|---|---|
| Ducha con pelo | 25 |
| Ducha rápida | 10 |
| Vestirse | 10 |
| Maquillarse | 15 |
| Comer algo | 15 |
| Preparar bolso | 5 |

Las estimaciones son valores de partida: FE-005 las sustituye con lo que diga la usuaria en el onboarding (`tareas.fijarEstimacion`).

#### `src/datos/repositorio.ts`

```ts
export type Repositorio = {
  tareas: {
    listar(): Promise<Tarea[]>;
    obtener(id: number): Promise<Tarea | null>;
    crear(datos: { nombre: string; estimacionMin: number }): Promise<Tarea>;
    renombrar(id: number, nombre: string): Promise<void>;
    fijarEstimacion(id: number, estimacionMin: number): Promise<void>;
    archivar(id: number): Promise<void>;
  };
  mediciones: {
    registrar(tareaId: number, minutos: number, medidaEn: number): Promise<Medicion>;
    ultimas(tareaId: number, limite: number): Promise<Medicion[]>;
  };
  destinos: {
    listar(): Promise<Destino[]>;
    obtener(id: number): Promise<Destino | null>;
    crear(datos: { nombre: string; trayectoMin: number; colchonMin?: number }): Promise<Destino>;
    actualizar(
      id: number,
      cambios: { nombre?: string; trayectoMin?: number; colchonMin?: number },
    ): Promise<void>;
    archivar(id: number): Promise<void>;
  };
  planes: {
    crear(datos: DatosPlan, creadoEn: number): Promise<Plan>;
    obtenerActivo(): Promise<Plan | null>;
    reemplazarActivo(id: number, datos: DatosPlan): Promise<Plan>;
    cancelar(id: number): Promise<void>;
    terminar(id: number, minutosTarde: number | null): Promise<void>;
    listarHistorial(): Promise<Plan[]>;
  };
  ajustes: {
    leer(): Promise<Ajustes>;
    guardar(cambios: Partial<Ajustes>): Promise<Ajustes>;
  };
};

export function crearRepositorio(db: BaseDatos): Repositorio;
```

Reglas, comunes a todo el repositorio. Cualquier infracción lanza `ErrorDatos` y no escribe nada:

- Los nombres se recortan (`trim`) antes de guardar y no pueden quedar vacíos.
- Los minutos (`estimacionMin`, `minutos`, `duracionMin`) son enteros mayores que 0; `trayectoMin` y `colchonMin` son enteros mayores o iguales que 0; `minutosTarde` es un entero mayor o igual que 0 o `null`; `margenMin` y `preavisoMin`, enteros mayores o iguales que 0.
- Un `id` que no existe, o ya archivado cuando la operación lo requiere activo, lanza `ErrorDatos`.

`tareas`:

- `listar()`: tareas con `archivada = 0`, por `orden` ascendente.
- `obtener(id)`: incluye archivadas (el historial puede necesitarlas). `null` si no existe.
- `crear`: la inserta con `predefinida = false` y `orden` = máximo `orden` actual (archivadas incluidas) + 1.
- `archivar`: solo tareas propias. Archivar una predefinida lanza `ErrorDatos`. Archivar una ya archivada no hace nada. No toca mediciones ni planes.
- `renombrar` y `fijarEstimacion` sirven para predefinidas y propias. No tocan `orden` ni los planes ya creados.

`mediciones`:

- `registrar`: inserta la medición y la devuelve. La tarea debe existir; puede estar archivada.
- `ultimas(tareaId, limite)`: hasta `limite` mediciones de esa tarea, de la más reciente a la más antigua (`medida_en` descendente, `id` descendente como desempate). `limite` es un entero mayor que 0.

`destinos`:

- `listar()`: con `archivado = 0`, por `nombre` sin distinguir mayúsculas.
- `crear`: `colchonMin` vale 5 si no se indica.
- `actualizar`: cambia solo los campos presentes; un `cambios` vacío no hace nada.
- `archivar`: igual que en tareas (idempotente, no toca los planes).

`planes`:

- `crear(datos, creadoEn)`: dentro de una transacción inserta el plan con `estado = 'activo'` y sus `plan_tareas`, con `posicion` empezando en 0 en el orden recibido. Reglas: ya existe un plan activo → `ErrorDatos`; el destino debe existir y no estar archivado; `tareas` no puede estar vacía y cada `tareaId` debe existir, no estar archivada y no repetirse. `horaPlan` es solo un número: la validación de «no hoy ni pasada» es del asistente (FE-006).
- `obtenerActivo()`: el plan en estado `activo` o `null`.
- `reemplazarActivo(id, datos)`: para editar. En una transacción actualiza `nombre`, `hora_plan` y `destino_id`, borra las `plan_tareas` del plan y las inserta de nuevo con las mismas reglas que `crear`. No toca `estado`, `minutos_tarde` ni `creado_en`. Si el plan no está activo, lanza `ErrorDatos`. Si falla cualquier validación, no cambia nada.
- `cancelar(id)`: solo desde `activo`; pasa a `cancelado`. Desde otro estado lanza `ErrorDatos`.
- `terminar(id, minutosTarde)`: solo desde `activo`; pasa a `terminado` y guarda `minutos_tarde` (`null` si la usuaria no respondió).
- `listarHistorial()`: los planes `cancelado` y `terminado`, del más reciente al más antiguo por `hora_plan`, con `tareas` cargadas.
- Nada de esto programa ni cancela notificaciones: los flujos que escriben planes (FE-010, FE-011, FE-013) cancelan y reprograman los avisos en el mismo flujo, como pide la constitución.

`ajustes`:

- `leer()`: la fila única, `{ margenMin, preavisoMin }`.
- `guardar(cambios)`: actualiza solo las claves presentes y devuelve el resultado.

#### `src/datos/abrirBase.ts`

```ts
export const NOMBRE_BASE = 'yavoy.db';
export function abrirBase(): Promise<BaseDatos>;
```

- Abre `NOMBRE_BASE` con `openDatabaseAsync` de `expo-sqlite`, ejecuta `PRAGMA journal_mode = WAL` y `PRAGMA foreign_keys = ON` (fuera de cualquier transacción: dentro no tienen efecto) y llama a `migrar(db)`.
- Devuelve siempre la misma promesa mientras la app esté viva (un solo abrir y migrar por proceso).
- Si falla, la promesa rechazada no se queda cacheada: la siguiente llamada reintenta.
- Consumidores futuros: `const repo = crearRepositorio(await abrirBase());` (FE-005, FE-006 a FE-015).

#### `pruebas/baseEnMemoria.ts`

```ts
export function crearBaseEnMemoria(): BaseDatos;
```

- Ayuda de tests, fuera de `src/` y de `__tests__/` (Jest ejecutaría como test cualquier archivo de `__tests__/`). Importa `DatabaseSync` de `node:sqlite`, abre `':memory:'`, activa `PRAGMA foreign_keys = ON` y adapta los cinco métodos de `BaseDatos`. `withTransactionAsync` hace `BEGIN`, ejecuta la tarea y hace `COMMIT`, o `ROLLBACK` y relanza si la tarea falla.
- No se importa desde `src/`: no entra en la app.

#### Pantalla provisional en `src/app/index.tsx` (la retira FE-005)

Para comprobar `expo-sqlite` en el móvil, bajo el texto «Ya Voy» (y sobre el botón «Probar aviso» si ENT-002 ya lo dejó):

- Un texto «Tareas guardadas: N» con el número de tareas de `repo.tareas.listar()`, cargado al abrir con `abrirBase()`.
- Un botón «Añadir tarea de prueba» que llama a `repo.tareas.crear({ nombre: 'Prueba', estimacionMin: 5 })` y actualiza el texto.
- Provisional, con estilo mínimo y sin ninguna lógica más. FE-005 lo retira cuando la pantalla de inicio tenga contenido real.

### Tests

Todos usan `crearBaseEnMemoria()` y una base nueva por test.

- `__tests__/datos/esquema.test.ts`:
  - base nueva: tras `migrar`, `PRAGMA user_version` vale `VERSION_ESQUEMA`, existen las seis tablas y `ajustes` tiene `{ 10, 10 }`;
  - la semilla deja las seis tareas predefinidas de `TAREAS_PREDEFINIDAS`, con `orden` 1 a 6 y `predefinida` verdadero;
  - `migrar` dos veces seguidas no duplica tareas ni cambia la versión;
  - una base con `user_version` mayor que `VERSION_ESQUEMA` hace que `migrar` lance `ErrorDatos`;
  - una migración que falla a mitad (se sustituye `MIGRACIONES` por una que ejecuta un SQL válido y luego otro inválido) no deja tablas ni sube `user_version`;
  - migración incremental: se prepara una base en la versión 1 con datos y se aplica una migración 2 de prueba (por ejemplo `ALTER TABLE destinos ADD COLUMN nota TEXT`); los datos de la versión 1 siguen y `user_version` es 2.
- `__tests__/datos/repositorioTareas.test.ts`: crear (orden, `predefinida` falso), listar sin archivadas, archivar propia, archivar predefinida lanza, archivar conserva mediciones y planes, renombrar y fijar estimación con valores válidos e inválidos (vacío, 0, 2.5), `obtener` de una archivada.
- `__tests__/datos/repositorioMediciones.test.ts`: `ultimas` con 7 mediciones y límite 5 devuelve las 5 más recientes en orden descendente; desempate por `id` con la misma `medida_en`; tarea inexistente y minutos inválidos lanzan.
- `__tests__/datos/repositorioDestinos.test.ts`: colchón por defecto 5, `actualizar` parcial, `actualizar` vacío, archivar, listar ordenado sin distinguir mayúsculas, valores negativos lanzan.
- `__tests__/datos/repositorioPlanes.test.ts`: crear con tareas en orden y leerlas en ese orden; segundo `crear` con uno activo lanza; destino archivado, tarea archivada, tarea repetida y lista vacía lanzan sin dejar filas (en `planes` ni en `plan_tareas`); `reemplazarActivo` cambia datos y orden de tareas y conserva `estado` y `creado_en`; `reemplazarActivo` fallido (tarea inexistente) deja el plan intacto; `cancelar` y `terminar` solo desde `activo`; tras `cancelar` se puede crear otro plan; `terminar(id, 0)`, `terminar(id, 12)` y `terminar(id, null)`; `listarHistorial` ordenado y sin el activo; el plan histórico sigue mostrando una tarea archivada después.
- `__tests__/datos/repositorioAjustes.test.ts`: `leer` devuelve los valores por defecto; `guardar` parcial cambia una clave y conserva la otra; valores negativos o no enteros lanzan.

## Criterios

1. `npm run typecheck`, `npm test` y `npm run lint` terminan con código 0 desde `YaVoy_FRONT/`, con los tests nuevos en verde.
2. Los tests del esquema demuestran: versión final, seis tablas, ajustes por defecto, semilla de seis tareas, idempotencia, rechazo de una base más nueva, transacción atómica de migraciones y migración incremental con datos conservados.
3. Los tests del repositorio demuestran las reglas de `tareas`, `mediciones`, `destinos`, `planes` y `ajustes` descritas arriba, incluidos el índice de un solo plan activo, el archivado sin romper el historial y la atomicidad de `planes.crear` y `planes.reemplazarActivo`.
4. `abrirBase()` compila devolviendo la base real de `expo-sqlite` como `BaseDatos` sin conversiones (`as`) y `src/` no importa `node:sqlite` ni `pruebas/`. Lo comprueba el compilador y una búsqueda en el código.
5. `src/datos/` no contiene llamadas de red ni dependencias nuevas en `package.json` respecto a las de ENT-002.
6. `specs/modelo.md`, `specs/mapa.md` y `specs/validacion.md` quedan actualizados como se describe en «Documentación».
7. (dispositivo) Con el development build y `npx expo start --dev-client`:
   1. Abrir Ya Voy: se ve «Tareas guardadas: 6».
   2. Pulsar «Añadir tarea de prueba»: pasa a «Tareas guardadas: 7».
   3. Cerrar la app del todo (quitarla de recientes) y volver a abrirla: sigue en 7, sin volver a 6.

## Documentación

- `specs/modelo.md`: se sustituye por el modelo implementado: las seis tablas con sus columnas y restricciones, los estados del plan, la puntualidad (`minutos_tarde`), el archivado de tareas y destinos, la regla de un solo plan activo, las fechas en milisegundos y la semilla.
- `specs/mapa.md`: `src/datos/` deja de estar «vacía; FE-001» y pasa a describir `tipos.ts`, `baseDatos.ts`, `esquema.ts`, `semilla.ts`, `repositorio.ts` y `abrirBase.ts`; se añade `pruebas/baseEnMemoria.ts`, y se marca la pantalla provisional de `index.tsx` hasta FE-005.
- `specs/validacion.md`: en el párrafo de persistencia, se añade que los tests de repositorio usan `crearBaseEnMemoria()` (`node:sqlite`, Node 22.5 o superior) y que prueban el SQL y las migraciones, no el motor de Android.
- `specs/constitucion.md` y `tasks/mark/plan_v1.md` no cambian.

## Fuera

- La **marca de onboarding hecho** (para que no vuelva a salir) es de **FE-005**: si hace falta una columna o una clave, la añade con la migración 2.
- El cálculo del horario (FE-002), la estimación pesimista a partir de `ultimas` (FE-003) y los recortes (FE-004).
- Las pantallas del onboarding, el asistente, el plan activo, la revisión, el perfil y los ajustes (FE-005 a FE-015). Aquí solo está el repositorio y la pantalla provisional.
- Programar o cancelar notificaciones, aunque un plan cambie de estado (FE-010, FE-011, FE-013).
- Decidir cuándo un plan `activo` pasa a «revisión pendiente» (1 h después de su hora): es lógica de FE-012 y FE-013 sobre `hora_plan`; no hay un estado propio.
- Reordenar las tareas por defecto (`orden`): el orden de cada plan se guarda en `plan_tareas.posicion`.
- Una pantalla de historial, exportar o importar el perfil, varios planes activos, planes de otros días.
- Instalar `expo-sqlite` o el development build (ENT-002).
- Borrar definitivamente tareas o destinos archivados, y vaciar la base.

## Ajuste al implementar

- `YaVoy_FRONT/metro.config.js` (nuevo): añade `wasm` a `resolver.assetExts`. Sin él, Metro no resuelve `expo-sqlite/web/wa-sqlite/wa-sqlite.wasm` y la web falla al empaquetar («Unable to resolve ./wa-sqlite/wa-sqlite.wasm»). Es la configuración mínima de la documentación de SDK 58; las cabeceras COOP/COEP no han hecho falta para que la base abra, migre y persista en web.
- `src/datos/baseDatos.ts`: los métodos con `params?` se declaran como dos sobrecargas (`runAsync(sql)` y `runAsync(sql, params)`, igual para `getAllAsync` y `getFirstAsync`). Con `params?: Parametro[]` en una sola firma, el compilador rechaza asignar `SQLiteDatabase` a `BaseDatos` (sus sobrecargas exigen `params` o lo reciben variádico). El comportamiento es el de la spec.
- `src/datos/esquema.ts`: `migrar` compara con `MIGRACIONES.length` en el momento de la llamada, no con la constante `VERSION_ESQUEMA`, para que los tests de migración atómica e incremental puedan sustituir o ampliar `MIGRACIONES`. `VERSION_ESQUEMA` vale `MIGRACIONES.length` al cargar el módulo (1).
- `tsconfig.json`: `"types"` pasa a `["jest", "node"]` para que `pruebas/baseEnMemoria.ts` vea `node:sqlite`. `@types/node` ya está en `node_modules` (transitivo); `package.json` no cambia.
- Textos de la pantalla provisional en `src/tema/textos.ts` (`textos.datos`), como pide FE-016.
- Decisiones donde la spec no distingue: `tareas.renombrar`, `tareas.fijarEstimacion` y `destinos.actualizar` aceptan ids archivados (solo rechazan los inexistentes) y un nombre de plan que queda vacío tras `trim` lanza `ErrorDatos` (un plan sin nombre se guarda con `null`). Registradas como FE-017 y FE-018 las dudas que dejan abiertas.

## Verificación

Fecha: 2026-12-09. Comprobaciones desde `YaVoy_FRONT`; las de navegador con `npx expo start --web --port 8081` y el navegador integrado. Node v24.18.0.

1. Cumplido. `npm run typecheck` termina con código 0, `npm run lint` con código 0 y `npm test` con código 0: 14 suites y 125 tests en verde, 48 de ellos nuevos (`__tests__/datos/`). `npx expo-doctor`: 20/20 comprobaciones sin problemas.
2. Cumplido. `__tests__/datos/esquema.test.ts` (6 tests): versión final igual a `VERSION_ESQUEMA`, las seis tablas, ajustes `{10, 10}`, semilla de seis tareas con `orden` 1 a 6 y `predefinida` verdadero, `migrar` dos veces sin duplicar, `ErrorDatos` ante `user_version` mayor, migración que falla a mitad sin tablas y con `user_version` 0, y migración 2 de prueba con los datos de la versión 1 conservados y `user_version` 2.
3. Cumplido. `repositorioTareas` (11), `repositorioMediciones` (5), `repositorioDestinos` (8), `repositorioPlanes` (14) y `repositorioAjustes` (4) cubren las reglas descritas, incluidos: el índice único de plan activo (un `INSERT` directo de un segundo `activo` es rechazado por la base), el archivado sin romper el historial (el plan histórico sigue mostrando la tarea archivada con la duración prevista) y la atomicidad de `planes.crear` y `planes.reemplazarActivo` (tras cada fallo, `planes` y `plan_tareas` conservan sus filas).
4. Cumplido. El compilador acepta `return db` de `openDatabaseAsync` como `BaseDatos` en `abrirBase.ts` sin `as`. `grep -rnE "node:sqlite|pruebas/" src` no devuelve coincidencias.
5. Cumplido. `grep` de `fetch(`, `XMLHttpRequest`, `axios`, `WebSocket` y `http(s)://` en `src/datos/` no devuelve coincidencias; `package.json` no se ha modificado.
6. Cumplido. `specs/modelo.md`, `specs/mapa.md` y `specs/validacion.md` actualizados como describe «Documentación»; `constitucion.md` y `plan_v1.md` no se han tocado.
7. Cumplido en web, con limitación. Según la regla vigente de la constitución, recorrido en `http://localhost:8081` con el navegador integrado: (1) al abrir se ve «Tareas guardadas: 6»; (2) tras pulsar «Añadir tarea de prueba» pasa a «Tareas guardadas: 7»; (3) tras recargar la página por completo sigue en 7, sin consola de errores. Antes de añadir `metro.config.js` la web no empaquetaba (ver «Ajuste al implementar»). **Limitación:** en web `expo-sqlite` usa wa-sqlite sobre el almacenamiento del navegador, no el SQLite nativo de Android; recargar la página no equivale a quitar la app de recientes. Queda sin demostrar la persistencia del motor nativo en el Android del usuario.
