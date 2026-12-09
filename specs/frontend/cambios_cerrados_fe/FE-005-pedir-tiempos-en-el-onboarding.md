# FE-005 — Pedir los tiempos de las tareas predefinidas en el onboarding

Modelo: gpt-6.1-sol | claude-sonnet-5.5

## Explicación y base teórica

- La primera vez que se abre la app, una pantalla pregunta cuánto cree la usuaria que tarda en cada tarea predefinida (las 6 de la semilla) y guarda esas cifras como **estimación inicial** (`tareas.estimacion_min`). Mientras no haya mediciones, FE-003 usa esa estimación para calcular el horario. Después de completarlo, no vuelve a salir.
- Una sola pantalla con las 6 tareas. Cada una lleva un **stepper** (−5, −1, +1, +5) que parte de la estimación guardada, con mínimo 1 y máximo 180 minutos. Sin teclado: no hay vacío, ni decimales, ni texto que validar. El onboarding es obligatorio: no hay botón de saltar; aceptar los valores de partida sin tocarlos también vale.
- **Qué se crea o cambia en datos**:
  - Columna nueva `ajustes.onboarding_hecho` (`INTEGER NOT NULL DEFAULT 0`, solo 0 o 1), mediante la **migración 2** (`VERSION_ESQUEMA` pasa de 1 a 2). Una instalación ya existente con la versión 1 la recibe sin perder datos y verá el onboarding una vez.
  - No se crean tablas, notificaciones programadas ni otras claves de ajustes.
  - El tipo `Ajustes` y `ajustes.guardar` no cambian: la marca se maneja solo con el grupo nuevo `onboarding` del repositorio, para no chocar con FE-015, que edita `margenMin` y `preavisoMin`.
- **Migración**: según FE-001, cada cambio de esquema es una migración nueva, nunca una edición de la anterior. `ALTER TABLE ... ADD COLUMN` es la forma de SQLite de añadir una columna con valor por defecto a la fila existente. Si otra spec de esta tanda (por ejemplo FE-015) también necesita «la siguiente versión del esquema», las migraciones pueden chocar: la que se implemente segunda toma el número siguiente y reajusta `VERSION_ESQUEMA` y su test.
- **Guardado atómico**: las 6 estimaciones y la marca `onboarding_hecho = 1` se escriben en una sola transacción. Si algo falla, no queda un onboarding a medias ni marcado como hecho.
- La lógica de los minutos (límites y saltos del stepper) es una función pura en `src/calculo/`, con tests. La pantalla solo la llama y llama al repositorio.
- Cómo decide la app qué pantalla abrir al arrancar es **FE-012**. Esta tarea solo expone `repo.onboarding.hecho()` para que FE-012 lo consulte, y la ruta `/onboarding`.

## Comportamiento

Todo en `YaVoy_FRONT/`. Alias `@/` → `src/`.

### Migración 2 — `src/datos/esquema.ts`

Se añade una segunda función a `MIGRACIONES` (`MIGRACIONES[1]`, de la versión 1 a la 2); `VERSION_ESQUEMA` pasa a 2. No se toca `MIGRACIONES[0]`.

```sql
ALTER TABLE ajustes ADD COLUMN onboarding_hecho INTEGER NOT NULL DEFAULT 0
  CHECK (onboarding_hecho IN (0, 1));
```

La fila `id = 1` existente queda con `onboarding_hecho = 0`.

### Repositorio — `src/datos/repositorio.ts`

Se añade el grupo `onboarding` al tipo `Repositorio` y a lo que devuelve `crearRepositorio`:

```ts
onboarding: {
  hecho(): Promise<boolean>;
  completar(estimaciones: { tareaId: number; estimacionMin: number }[]): Promise<void>;
};
```

- `hecho()`: lee `ajustes.onboarding_hecho` de la fila `id = 1` y devuelve `true` si vale 1. Si falta la fila, lanza `ErrorDatos('Faltan los ajustes')`, como `ajustes.leer`.
- `completar(estimaciones)`, todo dentro de `withTransactionAsync` y sin escribir nada si algo falla:
  1. Si `hecho()` ya es `true`, lanza `ErrorDatos`: no se vuelve a pasar por el onboarding ni se pisan estimaciones editadas después en el perfil.
  2. Cada `tareaId` debe existir, ser `predefinida` y no estar repetido; `estimacionMin` es un entero ≥ 1 (el tope de 180 es del stepper, no de la base). Si no, lanza `ErrorDatos`.
  3. Actualiza `tareas.estimacion_min` de cada una (no crea mediciones: la estimación inicial no es una medición).
  4. Pone `ajustes.onboarding_hecho = 1`.
- No se añaden dependencias entre este grupo y `ajustes.leer`/`guardar`; `Ajustes` no incluye la marca.

### Lógica pura — `src/calculo/minutosOnboarding.ts`

Sin React ni Expo.

```ts
export const MINUTOS_MIN = 1;
export const MINUTOS_MAX = 180;
export const SALTOS = [-5, -1, 1, 5] as const;

export function ajustarMinutos(actual: number, salto: number): number;
```

- Devuelve `actual + salto` limitado al intervalo `[MINUTOS_MIN, MINUTOS_MAX]`. No lanza: pulsar +5 en 178 da 180 y −5 en 3 da 1. Los argumentos son enteros; con un `actual` fuera de rango, el resultado se limita igualmente.

### Pantalla — `src/app/onboarding.tsx`

Ruta `/onboarding`. Usa `Pantalla`, `Texto` y `Boton` (FE-016) y los colores solo con `useTema()`; los textos nuevos van en `src/tema/textos.ts`, bajo `textos.onboarding`, con el tono con humor de la v1. Contenido dentro de un `ScrollView` por si las 6 filas no caben.

1. Al montar: `repo = crearRepositorio(await abrirBase())`.
   - Si `repo.onboarding.hecho()` es `true`, hace `router.replace('/')` sin mostrar nada (así `/onboarding` no se puede reabrir a mano una vez hecho).
   - Si no, lee `repo.tareas.listar()`, se queda con las `predefinida` (ya vienen por `orden`) y guarda sus minutos en el estado, partiendo de `estimacionMin`.
2. Título y una frase de introducción («¿Cuánto crees que tardas en cada cosa?»). Después, una fila por tarea con el nombre, los minutos en el centro («{n} min») y cuatro botones `Boton` secundarios con títulos `−5`, `−1`, `+1` y `+5`. Cada botón llama `ajustarMinutos(minutos, salto)` y queda `deshabilitado` cuando el resultado es igual al valor actual (en el mínimo o en el máximo).
3. Un único botón primario «Listo» al final. Al pulsarlo: `repo.onboarding.completar(...)` con el `tareaId` y los minutos de cada fila y, si va bien, `router.replace('/')`. Mientras guarda está `deshabilitado` para evitar doble pulsación.
4. Si `completar` falla, se queda en la pantalla con los valores tecleados y muestra un texto de error (`textos.onboarding.error`); no navega.
5. No hay botón de saltar ni de volver. El botón atrás de Android no debe dejar al usuario en una pantalla sin salida: al estar `/onboarding` como única pantalla abierta, sale de la app, como cualquier pantalla raíz.

### Inicio provisional — `src/app/index.tsx`

El inicio muestra hoy el contador «Tareas guardadas: N» y el botón «Añadir tarea de prueba» (FE-001), marcados provisionales hasta esta tarea. Esta tarea los retira junto con `textos.datos` y la función `contarTareas`. El botón «Probar aviso» se queda (lo retira FE-010).

### Actualizar la documentación y los tests existentes

- `specs/mapa.md`: añadir `onboarding.tsx` en `src/app/`, `minutosOnboarding.ts` en `src/calculo/`, el grupo `onboarding` del repositorio y quitar del inicio el contador y el botón provisionales.
- `specs/modelo.md`: versión del esquema **2**; columna `ajustes.onboarding_hecho` en la tabla de `ajustes`; regla «Onboarding»; y sustituir en «Semilla» la frase «FE-005 sustituye las estimaciones…» por lo implementado.
- `__tests__/datos/esquema.test.ts` asume `VERSION_ESQUEMA` igual a 1: se actualiza a 2.

### Tests

- `__tests__/calculo/minutosOnboarding.test.ts`.
- `__tests__/datos/repositorioOnboarding.test.ts`, con `crearBaseEnMemoria()`.
- `__tests__/datos/esquema.test.ts`: caso de migración de 1 a 2 (ver criterios).

## Criterios

1. `npm run typecheck`, `npm run lint` y `npm test` terminan sin errores nuevos.
2. `ajustarMinutos`: `ajustarMinutos(10, 5)` es 15, `ajustarMinutos(10, -1)` es 9, `ajustarMinutos(178, 5)` es 180, `ajustarMinutos(3, -5)` es 1, `ajustarMinutos(1, -1)` es 1 y `ajustarMinutos(180, 1)` es 180. Con `actual` fuera de rango (por ejemplo 500 o 0) devuelve un valor dentro de `[1, 180]`.
3. Migración 2: `VERSION_ESQUEMA` es 2. Una base creada solo con la migración 1 (con las estimaciones de la semilla) pasa a la 2 con `migrar` conservando las 6 tareas y la fila de `ajustes` y con `onboarding_hecho = 0`; `migrar` es idempotente. La base nueva termina con `user_version = 2`.
4. Repositorio, en una base recién migrada: `onboarding.hecho()` es `false`.
5. `onboarding.completar` con las 6 predefinidas y minutos nuevos: `tareas.listar()` devuelve esas estimaciones, `hecho()` es `true` y `mediciones` sigue vacía.
6. `onboarding.completar` lanza `ErrorDatos` y no escribe nada (estimaciones iguales y `hecho()` en `false`) si: la lista incluye un `tareaId` inexistente; incluye una tarea no predefinida; repite un `tareaId`; algún `estimacionMin` es 0, negativo o no entero. Con un fallo en el último elemento, las estimaciones de los anteriores tampoco cambian.
7. Llamar `completar` una segunda vez lanza `ErrorDatos` y deja intactas las estimaciones, incluidas las cambiadas con `tareas.fijarEstimacion` después del primer `completar`.
8. `ajustes.leer()` y `ajustes.guardar(...)` se comportan como antes: devuelven solo `margenMin` y `preavisoMin`, y guardar no altera `onboarding_hecho`.
9. (dispositivo) Recorrido en el navegador (`npx expo start --web`), abriendo `/onboarding` con una base nueva: se ven título, introducción, las 6 tareas en el orden de la semilla con 25, 10, 10, 15, 15 y 5 min y un botón «Listo»; no hay botón de saltar. Pulsar `+5` en «Preparar bolso» muestra 10 min; pulsar `−5` repetidas veces se detiene en 1 con `−5` y `−1` deshabilitados; pulsar `+5` repetidas veces se detiene en 180 con `+5` y `+1` deshabilitados. Con valores cambiados, «Listo» navega al inicio. Sin errores en la consola.
10. (dispositivo) Tras completar el recorrido anterior y recargar la página, abrir `/onboarding` redirige al inicio sin mostrar la pantalla. Limitación: en la web `expo-sqlite` puede no conservar los datos como en Android (ver [la guía de validación](../../validacion.md)); si al recargar no persiste, se anota en «Verificación» y la persistencia queda cubierta por los criterios 4 a 7.
11. (dispositivo) En el navegador, el inicio ya no muestra «Tareas guardadas» ni «Añadir tarea de prueba» y conserva «Probar aviso».

## Fuera

- Decidir qué pantalla se abre al arrancar y redirigir a `/onboarding` si `onboarding.hecho()` es `false`: **FE-012**.
- Editar después las estimaciones, renombrar o borrar tareas, o ver la diferencia con lo medido: **FE-014** (perfil).
- Pedir la estimación de una tarea propia nueva: **FE-008**.
- Permisos de notificaciones y de alarmas exactas, y su explicación previa: **FE-010**.
- Ajustes de margen y preaviso: **FE-015**.
- Botón de saltar el onboarding, un paso por tarea y entrada por teclado numérico (descartados en esta spec).

## Verificación

Desde `YaVoy_FRONT`, tras la implementación. Regla vigente: nada se comprueba en el móvil; los criterios `(dispositivo)` se recorrieron en el navegador integrado con `npx expo start --web --port 8081`.

1. `npm run typecheck`, `npm run lint` y `npm test`: sin errores. Jest: 16 suites y 143 tests pasados.
2. `__tests__/calculo/minutosOnboarding.test.ts`: 10→+5 = 15, 10→−1 = 9, 178→+5 = 180, 3→−5 = 1, 1→−1 = 1, 180→+1 = 180; 500 y 0 devuelven valores dentro de [1, 180]. Pasa.
3. `__tests__/datos/esquema.test.ts`: `VERSION_ESQUEMA` es 2; una base solo con la migración 1 pasa a la 2 conservando las 6 tareas (incluida una estimación editada) y la fila de `ajustes`, con `onboarding_hecho = 0`; `migrar` dos veces no cambia nada; la base nueva termina con `user_version = 2`. Pasa.
4. `repositorioOnboarding.test.ts`: `hecho()` es `false` en una base recién migrada. Pasa.
5. Mismo archivo: `completar` con las 6 predefinidas deja `tareas.listar()` con las nuevas estimaciones, `hecho()` en `true` y `mediciones` con 0 filas. Pasa.
6. Mismo archivo: `tareaId` inexistente, tarea no predefinida, `tareaId` repetido y `estimacionMin` 0, −3, 2.5 y NaN (siempre en el último elemento) lanzan `ErrorDatos`; las estimaciones quedan iguales (25, 10, 10, 15, 15, 5) y `hecho()` en `false`. Pasa.
7. Mismo archivo: segunda llamada a `completar` lanza `ErrorDatos` y deja las estimaciones, incluida la cambiada con `fijarEstimacion`. Pasa.
8. Mismo archivo: `ajustes.leer()` devuelve solo `margenMin` y `preavisoMin`; `ajustes.guardar` no altera `onboarding_hecho`. Pasa.
9. Navegador, `/onboarding` con base nueva: se ven título «Antes de empezar», introducción, las 6 tareas en orden con 25, 10, 10, 15, 15 y 5 min y «Listo»; no hay texto de saltar. `+5` en «Preparar bolso» muestra 10 min; tres `−5` lo dejan en 1 con `−5` y `−1` deshabilitados; `+5` repetido en «Ducha con pelo» se detiene en 180 con `+1` y `+5` deshabilitados. «Listo» navega a `/` (texto «Ya Voy», «Probar aviso»). Consola sin errores (solo avisos de `expo-notifications` en web). Los clics se hicieron con JavaScript sobre los elementos `role=button`, no con ratón.
10. Navegador: tras completar, recargar y abrir `/onboarding` redirige a `/` sin mostrar la pantalla; la base de la web conservó el dato. Limitación: es el almacenamiento de `expo-sqlite` en web, no el de Android.
11. Navegador: el inicio muestra solo «Ya Voy» y «Probar aviso»; ya no aparecen «Tareas guardadas» ni «Añadir tarea de prueba».

Limitaciones: no se probó el botón atrás de Android (punto 5 de la pantalla) ni el almacenamiento nativo; el caso de error de `completar` en la pantalla no se recorrió (la lógica está cubierta por los tests del criterio 6).
