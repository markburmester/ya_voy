# FE-003 — Estimar la duración pesimista de cada tarea

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Se crea una función pura que, dada la estimación inicial de una tarea y sus mediciones, devuelve la duración **pesimista** (la que usará el horario) y, si procede, los datos de la diferencia entre lo que ella dice y lo que suele tardar.
- La pesimista es el máximo de las 5 mediciones más recientes. Con una sola medición alta basta para que el horario sea prudente; al salir de las 5 últimas, deja de contar. Sin mediciones se usa la estimación inicial (la del onboarding o la de la tarea propia).
- Las mediciones llegan como datos planos con su fecha: la función no sabe de SQLite ni de FE-001, así que se prueba sin base de datos y con horas fijas.
- Los textos con humor no viven en `calculo/`: la función devuelve datos (`Diferencia`) y un segundo módulo en `src/tema/` los convierte en frase. Así FE-016 puede centralizar el tono sin tocar la lógica.
- No se crean ni modifican tablas, columnas, notificaciones programadas ni claves de ajustes.

## Comportamiento

### `src/calculo/estimacion.ts`

```ts
export type Medicion = {
  minutos: number; // entero > 0
  medidaEn: string; // fecha y hora ISO 8601
};

export type Diferencia = {
  tipo: 'mayor' | 'menor'; // 'mayor': suele tardar más de lo que dice; 'menor': menos
  estimada: number; // la estimación inicial
  pesimista: number;
};

export type EstimacionPesimista = {
  minutos: number;
  diferencia: Diferencia | null;
};

export const NUM_MEDICIONES = 5;
export const UMBRAL_DIFERENCIA_MINUTOS = 2;
export const UMBRAL_DIFERENCIA_PROPORCION = 0.15;

export function estimarPesimista(
  estimacionInicial: number,
  mediciones: readonly Medicion[],
): EstimacionPesimista;
```

Reglas:

- **Últimas**: se ordenan las mediciones por `medidaEn` descendente (por instante, no por texto) y se toman las `NUM_MEDICIONES` primeras. El orden del array de entrada no importa; si dos mediciones tienen el mismo instante, la que aparece más tarde en el array se considera más reciente. No se modifica el array recibido.
- **Pesimista**: `minutos` es el máximo de `minutos` de esas mediciones. Sin mediciones, `minutos = estimacionInicial` y `diferencia = null`.
- **Unidad y redondeo**: minutos enteros en la entrada y en la salida; no se redondea nada. Como la salida es un máximo de enteros, es entera.
- **Estimación inicial editada**: las mediciones se conservan; la nueva estimación inicial solo cambia el valor de respaldo (sin mediciones) y la comparación de `diferencia`. La función no sabe ni necesita saber que se editó.
- **Diferencia**: con mediciones, sea `d = |pesimista − estimacionInicial|`. Hay diferencia solo si `d >= UMBRAL_DIFERENCIA_MINUTOS` **y** `d / estimacionInicial >= UMBRAL_DIFERENCIA_PROPORCION` (sin redondear). Entonces `tipo` es `'mayor'` si `pesimista > estimacionInicial` y `'menor'` en caso contrario, con `estimada = estimacionInicial`. Si no se cumple cualquiera de las dos condiciones, `diferencia = null`. Ejemplos con estimación 10: pesimista 18 → mayor; 11 → null (d < 2). Con estimación 30: pesimista 33 → null (10 % < 15 %); 35 → mayor; 20 → menor.
- **Entradas inválidas**: `estimacionInicial` o algún `minutos` no entero o ≤ 0, o un `medidaEn` que no se pueda interpretar como fecha, lanzan `RangeError`. Es una invariante del dato que FE-001 debe garantizar; la función no corrige.

### `src/tema/textosDiferencia.ts`

```ts
import type { Diferencia } from '@/calculo/estimacion';

export function textoDiferencia(diferencia: Diferencia): string;
```

Un texto fijo por caso, con las cifras interpoladas (sin variantes ni azar):

- `'mayor'`: «Dices {estimada} min, pero sueles tardar {pesimista}».
- `'menor'`: «Dices {estimada} min, pero sueles tardar solo {pesimista}. ¡Te infravaloras!».

Los textos exactos pueden retocarse sin spec (el tono es de FE-016); el contrato es que exista un texto por caso, que contenga las dos cifras y que sea determinista. Si FE-016 crea un módulo central de textos, `textoDiferencia` se mueve o se reexporta allí en ese cambio, sin alterar su firma.

### Consumidores previstos

- **FE-008** (elegir y ordenar tareas): para cada tarea, `estimarPesimista(tarea.estimacionInicial, medicionesDeLaTarea).minutos` es la duración que se muestra y se pasa al horario (FE-002). Si hay `diferencia`, muestra `textoDiferencia(diferencia)`.
- **FE-014** (perfil): lista cada tarea con su `minutos` y, si hay `diferencia`, `textoDiferencia(diferencia)`.

```ts
const { minutos, diferencia } = estimarPesimista(tarea.estimacionInicial, mediciones);
const humor = diferencia ? textoDiferencia(diferencia) : null;
```

Quien llama obtiene `tarea.estimacionInicial` y las mediciones de la tarea del repositorio de FE-001 y las pasa ya como `Medicion[]`; el adaptador a `{ minutos, medidaEn }` es cosa del consumidor si el esquema usa otros nombres.

## Criterios

1. `npm run typecheck`, `npm test` y `npm run lint` pasan sin errores nuevos.
2. Sin mediciones, `estimarPesimista(10, [])` devuelve `{ minutos: 10, diferencia: null }`.
3. Con 1 a 5 mediciones, `minutos` es el máximo de todas.
4. Con más de 5 mediciones, solo cuentan las 5 más recientes por `medidaEn`: una medición antigua más alta que las demás queda fuera (por ejemplo, 6 mediciones con la más antigua de 60 y el resto ≤ 20 → `minutos ≤ 20`).
5. El resultado no depende del orden del array de entrada (mismo resultado con el array barajado) y el array recibido no se modifica.
6. Con instantes iguales, gana como más reciente la que aparece más tarde en el array (test con 6 mediciones del mismo instante).
7. Fechas con distinto formato pero comparables como instantes (por ejemplo, con desfase horario distinto) se ordenan por instante, no por texto.
8. Umbral de diferencia, con tests en los límites: estimación 10 y pesimista 18 → `mayor`; 10 y 11 → `null` (d < 2); 30 y 33 → `null` (10 % < 15 %); 30 y 35 → `mayor`; 20 y 12 → `menor`; 20 y 18 → `null`; 10 y 12 → `mayor` (d = 2 y 20 %); 20 y 17 → `menor` (d = 3 y exactamente 15 %).
9. Pesimista igual a la estimación → `diferencia = null`.
10. Entradas inválidas (0, negativos, decimales, `medidaEn` ilegible) lanzan `RangeError`.
11. Cambiar la estimación inicial con las mismas mediciones cambia solo `diferencia` (y `minutos` solo cuando no hay mediciones).
12. `textoDiferencia` devuelve, para cada tipo, un texto que contiene `estimada` y `pesimista`, distinto entre `mayor` y `menor`, y `textoDiferencia({ tipo: 'mayor', estimada: 10, pesimista: 18 })` contiene «10» y «18».
13. `src/calculo/estimacion.ts` no importa React ni Expo.

## Fuera

- Guardar mediciones o leerlas de la base de datos (FE-001) y crear una medición al corregir en la revisión (FE-013).
- Sumar las duraciones al horario (FE-002), el retraso y los recortes (FE-004).
- Las pantallas que muestran la duración o el humor (FE-008, FE-014).
- Variantes aleatorias de los textos, el módulo central de textos y el tono global (FE-016).
- Descartar o recalcular mediciones al editar la estimación inicial; redondeo a múltiplos de 5; umbrales configurables en ajustes.

## Verificación

Comprobaciones ejecutadas desde `YaVoy_FRONT`: `npm run typecheck` (`tsc --noEmit`, código de salida 0), `npm test` (Jest, 4 suites y 49 tests pasan; 29 de ellos son nuevos, en `__tests__/calculo/estimacion.test.ts` y `__tests__/tema/textosDiferencia.test.ts`) y `npm run lint` (`expo lint`, código de salida 0).

1. Typecheck, tests y lint: pasan sin errores. Resultado observado: 0, 49/49 tests y 0.
2. Sin mediciones: test «sin mediciones devuelve la estimación inicial sin diferencia» (`{ minutos: 10, diferencia: null }`). Pasa.
3. Entre 1 y 5 mediciones, máximo de todas: tests «con 1 a 5 mediciones devuelve el máximo de todas». Pasan.
4. Más de 5 mediciones: tests «solo cuentan las 5 más recientes» y «una medición antigua más alta…» (la de 60 queda fuera; resultado 20). Pasan.
5. Independencia del orden y sin mutación: test «el resultado no depende del orden del array y no lo modifica» (permutación y comparación con copia). Pasa.
6. Instantes iguales: test «con instantes iguales gana la medición que aparece más tarde». Pasa.
7. Formatos distintos por instante: test «ordena por instante y no por texto» (`+02:00` frente a `Z`). Pasa.
8. Umbral: 8 casos parametrizados con los límites de la spec. Pasan.
9. Pesimista igual a la estimación: test «pesimista igual a la estimación no tiene diferencia». Pasa.
10. Entradas inválidas: tests de estimación 0, −3, 2.5, NaN; minutos 0, −1, 1.5; `medidaEn` ilegible; todos lanzan `RangeError`. Pasan.
11. Cambiar la estimación con las mismas mediciones: test «cambiar la estimación inicial…». Pasa.
12. `textoDiferencia`: tests de contenido («10» y «18»), distinción mayor/menor y determinismo. Pasan.
13. `src/calculo/estimacion.ts` sin imports de React ni Expo: revisado con lectura del archivo (no tiene ningún `import`). Verificado.

Pendientes: ninguno. Sin criterios `(dispositivo)`.
