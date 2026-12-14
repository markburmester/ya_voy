# FE-020 — Poner tope a los minutos al editar la estimación de una tarea

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Hoy la estimación de una tarea tiene tope **solo en el onboarding** (stepper de 1 a 180, FE-005). En el perfil (FE-014) se puede guardar cualquier entero positivo seguro: `validarEdicion` no mira el máximo y `perfil.tsx` pasa a `CampoMinutos` el rango `1` a `Number.MAX_SAFE_INTEGER`. Un `999999` o un `0` mal tecleado de más acaba como estimación y descuadra el horario.
- Se fija una sola regla para la estimación: **de 1 a 180 minutos**, la que ya usa el onboarding. Las constantes `MINUTOS_MIN` y `MINUTOS_MAX` de `src/calculo/minutosOnboarding.ts` pasan a ser la fuente única para onboarding, perfil y, más adelante, el alta de tareas propias de FE-008, que las importará en vez de escribir otro 180.
- El tope es **regla de interfaz**, como `RANGOS` en ajustes y destinos (FE-015): el repositorio sigue exigiendo solo enteros mayores que 0. Así no se tocan datos ya guardados ni el modelo.
- Cambia el texto del error de minutos del perfil, que pasa a decir el rango. La lógica de validación sigue siendo una función pura (`validarEdicion`) con tests; la pantalla solo la llama.
- No se crean ni modifican tablas, columnas, notificaciones programadas ni claves de ajustes. No hay migración.

## Comportamiento

### Constantes — `src/calculo/minutosOnboarding.ts`

Sin cambios de código: ya exporta `MINUTOS_MIN = 1` y `MINUTOS_MAX = 180`. Pasan a ser el rango oficial de la **estimación de una tarea**, no solo del stepper. Se mantienen los nombres y el archivo (los importa FE-005 y su test).

### Lógica pura — `src/calculo/perfil.ts`

Firmas sin cambios:

```ts
export function validarEdicion(nombre: string, minutos: string): ResultadoEdicion;
```

- Importa `MINUTOS_MAX` de `@/calculo/minutosOnboarding`.
- `minutosValidos` pasa a ser `Number.isSafeInteger(estimacionMin) && estimacionMin > 0 && estimacionMin <= MINUTOS_MAX`. Con `"180"` vale; con `"181"` y con cualquier número mayor → `minutosInvalidos`. El resto de reglas (solo dígitos, nombre antes que minutos) no cambia.
- Una estimación mayor que el tope sigue siendo un `minutosInvalidos`; no se añade un error nuevo.

### Pantalla — `src/app/perfil.tsx`

- Se elimina `RANGO_MINUTOS = { minimo: 1, maximo: Number.MAX_SAFE_INTEGER }` y se pasa a `CampoMinutos` `rango={{ minimo: MINUTOS_MIN, maximo: MINUTOS_MAX }}` (import de `@/calculo/minutosOnboarding`). Así los botones −/+ se paran en 180.
- Una estimación ya guardada por encima de 180 (solo posible con datos anteriores a este cambio) no se trata aparte: al editar esa tarea, el campo sale relleno con su valor y «Guardar» exige bajarlo a 180 o menos. Es un caso raro y se acepta.

### Textos — `src/tema/textos.ts`

`perfil.errorMinutos` pasa a mencionar el rango con `interpolar`: «Escribe minutos enteros, de {minimo} a {maximo}» (texto libre mientras interpole esos dos valores). La pantalla lo construye con `interpolar(textos.perfil.errorMinutos, { minimo: MINUTOS_MIN, maximo: MINUTOS_MAX })`.

### Para FE-008 (alta de tarea propia)

Cuando FE-008 pida la estimación de una tarea propia, importa `MINUTOS_MIN`/`MINUTOS_MAX` de `@/calculo/minutosOnboarding` y valida con la misma regla (sin copiar el 180). FE-020 no crea el alta ni toca esa spec.

### Qué no puede cambiar

- El repositorio: `tareas.fijarEstimacion` y `tareas.crear` siguen exigiendo solo enteros mayores que 0.
- Las firmas de `ajustarMinutos`, `validarEdicion`, `ResultadoEdicion` y el valor 180 y 1.
- `RANGOS` de `src/calculo/ajustes.ts` (margen, preaviso, trayecto, colchón).
- El comportamiento del onboarding (FE-005) y `plan_tareas.duracion_min`.

### Documentación

Al cerrar: `specs/modelo.md`, regla «Límites de la interfaz»: la estimación de una tarea va de 1 a 180 (`MINUTOS_MIN`, `MINUTOS_MAX`) en onboarding y perfil; el repositorio no la limita por arriba. `specs/mapa.md`: la fila de `src/calculo/` indica que `minutosOnboarding.ts` es el rango de la estimación de tarea (onboarding, perfil) y que `validarEdicion` lo aplica (FE-020).

## Criterios

Tests en `YaVoy_FRONT/__tests__/calculo/perfil.test.ts`.

1. `npm run typecheck`, `npm test` y `npm run lint` pasan sin errores nuevos.
2. **Regresión del valor sin tope:** `validarEdicion('Ducha', '181')`, `'999'` y `String(Number.MAX_SAFE_INTEGER)` → `{ ok: false, error: 'minutosInvalidos' }` (antes de FE-020 eran `ok`). Este test falla con el código actual.
3. `validarEdicion('Ducha', '180')` → `ok` con `estimacionMin: 180`, y `'1'` → `ok` con `estimacionMin: 1`. `'0'`, `''`, `'-3'`, `'2.5'`, `'1e2'`, `'abc'` siguen siendo `minutosInvalidos`; con nombre y minutos inválidos sigue saliendo `nombreVacio`.
4. El rango que usa `validarEdicion` es `MINUTOS_MAX` de `minutosOnboarding.ts`: un test importa la constante y comprueba `validarEdicion('Ducha', String(MINUTOS_MAX))` ok y `String(MINUTOS_MAX + 1)` inválido, para que cambiar la constante mueva ambos.
5. `src/app/perfil.tsx` ya no contiene `MAX_SAFE_INTEGER` ni `RANGO_MINUTOS` (`Grep`) y `src/calculo/perfil.ts` sigue sin importar React ni Expo.
6. `(dispositivo)` Recorrido web, con `npx expo start --web` y el navegador integrado en `http://127.0.0.1:8081`: en `/perfil`, editar una tarea y teclear `181` → «Guardar» muestra el error con el rango «de 1 a 180» y no guarda; con `180` guarda. Con el campo en 180, el botón «+» queda deshabilitado. Sin errores de consola.
7. Limitación declarada: el comportamiento de `expo-sqlite` en Android real no se comprueba; este cambio no toca la base.

## Fuera

- Poner tope en el repositorio (`tareas.crear`, `tareas.fijarEstimacion`) o migrar estimaciones ya guardadas por encima de 180 (ni permitir renombrarlas sin bajarlas).
- El alta de tareas propias con su estimación (FE-008): solo reutilizará las constantes.
- Cambiar el rango de ajustes y destinos (`RANGOS`, FE-015) o los saltos del stepper del onboarding.
- Renombrar `minutosOnboarding.ts` o mover las constantes a otro archivo.
- Subir o bajar el 180.

## Verificación

Fecha de la comprobación: 2026-12-14. Plataforma: web (`npx expo start --web --port 8081`, navegador integrado en `http://127.0.0.1:8081`). Sin móvil, por la decisión vigente del usuario.

1. **Typecheck, tests y lint.** `npm run typecheck` (`tsc --noEmit`): sin errores, código de salida 0. `npm test`: 20 suites y 221 tests, todos en verde. `npm run lint`: sin avisos ni errores, código de salida 0.
2. **Regresión del valor sin tope.** Test `una estimación por encima del tope («%s») da minutosInvalidos` con `181`, `999` y `Number.MAX_SAFE_INTEGER`: pasa con el código nuevo. No se ejecutó contra el código anterior; el código de `HEAD` no tenía comprobación del máximo (`Number.isSafeInteger(estimacionMin) && estimacionMin > 0`), así que devolvía `ok` para esos valores.
3. **Valores válidos e inválidos.** Tests `acepta el tope de 180 y el mínimo de 1` (180 → 180, 1 → 1) y los casos previos `0`, `-3`, `2.5`, `1e2`, `abc`, vacío (`minutosInvalidos`) y nombre vacío (`nombreVacio`), todos en verde.
4. **Constante única.** Test `el tope lo fija MINUTOS_MAX de minutosOnboarding`: `String(MINUTOS_MAX)` → ok y `String(MINUTOS_MAX + 1)` → `minutosInvalidos`, pasa.
5. **Pantalla y pureza.** `Grep` de `MAX_SAFE_INTEGER` y `RANGO_MINUTOS` en `src/app/perfil.tsx`: sin coincidencias. `src/calculo/perfil.ts` no importa React ni Expo (solo `@/calculo/estimacion`, `@/calculo/minutosOnboarding` y tipos de `@/datos/tipos`).
6. **(dispositivo) Recorrido web en `/perfil`.**
   - Editar «Ducha con pelo» (25 min) y teclear `181` → «Guardar»: aparece «Escribe minutos enteros, de 1 a 180», no guarda (la tarjeta sigue en edición con 25 min guardado).
   - Teclear `180`: el botón «Sumar un minuto» (+) queda con `aria-disabled="true"`; «Guardar» guarda y la tarjeta muestra «180 min».
   - Consola del navegador: sin errores (`read_console_messages`, solo errores: «No console logs»).
7. **Limitación declarada.** El comportamiento de `expo-sqlite` en Android real no se comprueba; este cambio no toca la base. En web la persistencia es la del navegador, no la del dispositivo. El registro de la tarea de prueba quedó en 180 min en la base web del navegador; no se restauró.
