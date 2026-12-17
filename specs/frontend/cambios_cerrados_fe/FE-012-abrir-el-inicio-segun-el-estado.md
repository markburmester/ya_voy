# FE-012 — Abrir la pantalla de inicio según el estado

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Hoy el inicio (`/`) es una pantalla de botones provisionales («Crear plan», «Ajustes», «Mis tiempos», «Ver plan activo») que dejaron FE-006, FE-011, FE-014 y FE-015. Esta spec la convierte en el **punto de decisión** de la app: al llegar a `/` mira el estado y lleva a la pantalla que toca, como pide `tasks/mark/plan_v1.md` («Al abrir: según estado»).
- Hay cuatro estados, por orden de prioridad:
  1. **Onboarding pendiente** (`repo.onboarding.hecho()` es `false`) → `/onboarding`.
  2. **Revisión pendiente**: hay un plan `activo` y `revisionDisponible(horaPlan, ahora)` (FE-013, `ahora >= horaPlan`) → `/revision`. **Decisión del usuario:** cuenta desde la hora del plan, no desde el aviso de revisión (que llega 1 h después). Es la misma frontera que la fase `pasado` de FE-011.
  3. **Plan activo** antes de su hora → `/plan-activo`.
  4. **Sin plan** → el propio inicio muestra «¿A qué hora has quedado?», el botón principal «Crear plan» y los secundarios «Mis tiempos» y «Ajustes».
- La decisión es una **función pura** (`decidirInicio`) con `ahora` inyectado, para probarla con Jest sin React ni Expo. La pantalla solo lee los datos, llama a la función y redirige con `router.replace` (no `push`), para que `/` no quede debajo en la pila y «Atrás» no vuelva a un inicio que redirige otra vez.
- Se decide **cada vez que `/` gana el foco**, no solo al arrancar: otras pantallas ya vuelven a `/` al terminar (onboarding «Listo», cancelar el plan, terminar la revisión) y así cada una cae en el estado correcto sin saber cuál es.
- **Salir de la revisión sin terminarla** (decisión del usuario): si no hay pantalla debajo, «Atrás» de `/revision` lleva a `/plan-activo` (fase `pasado`, con «Revisar el plan» y «Cancelar plan») en vez de a `/`, que la volvería a abrir. La revisión no bloquea la app; se vuelve a ofrecer la próxima vez que se pase por `/`.
- **«Mis tiempos» y «Ajustes» solo existen en el inicio sin plan** (decisión del usuario). La pantalla del plan activo lee margen y trayecto en vivo, pero los avisos ya programados no se recalculan; no ofrecerlos mientras hay plan evita ese desajuste.
- Cambios de datos: **no hay tablas, columnas, claves de ajustes ni notificaciones nuevas**, y no se escribe nada en la base. Solo se leen `onboarding.hecho()` y `planes.obtenerActivo()`.

## Comportamiento

### Archivos

- `YaVoy_FRONT/src/calculo/inicio.ts` (nuevo, puro): `decidirInicio` y el tipo `DestinoInicio`.
- `YaVoy_FRONT/__tests__/calculo/inicio.test.ts` (nuevo).
- `YaVoy_FRONT/src/app/index.tsx`: se reescribe (ver «Pantalla de inicio»).
- `YaVoy_FRONT/src/app/revision.tsx`: solo cambia `volver()` (ver «Salir de la revisión»).
- `YaVoy_FRONT/src/tema/textos.ts`: grupo nuevo `textos.inicio`; se elimina `textos.planActivo.abrir`.
- No cambian `onboarding.tsx`, `plan-activo.tsx`, `_layout.tsx`, el asistente `plan/`, `src/datos/`, `src/avisos/` ni `revisionDisponible`.

### Lógica pura: `inicio.ts`

```ts
import { revisionDisponible } from '@/calculo/revision';

export type DestinoInicio = 'onboarding' | 'revision' | 'planActivo' | 'sinPlan';

export function decidirInicio(entrada: {
  onboardingHecho: boolean;
  planActivo: { horaPlan: number } | null;
  ahora: number;
}): DestinoInicio;
```

- `onboardingHecho === false` → `'onboarding'`, haya o no plan activo.
- Si no, `planActivo === null` → `'sinPlan'`.
- Si no, `revisionDisponible(planActivo.horaPlan, ahora)` → `'revision'` (incluido `ahora === horaPlan`).
- Si no → `'planActivo'`.
- Sin dependencias de React ni de Expo. Reutiliza `revisionDisponible`; no copia la comparación.

### Pantalla de inicio: `index.tsx`

- Estado local: `{ estado: 'cargando' } | { estado: 'error' } | { estado: 'sinPlan' }`. Empieza en `'cargando'`.
- Con `useFocusEffect` (patrón de `plan-activo.tsx`, con bandera `vigente` para descartar una carga que termina tras perder el foco): pone `'cargando'`, abre `crearRepositorio(await abrirBase())`, lee `repo.onboarding.hecho()` y `repo.planes.obtenerActivo()` y llama a `decidirInicio({ onboardingHecho, planActivo, ahora: Date.now() })`.
  - `'onboarding'` → `router.replace('/onboarding')`.
  - `'revision'` → `router.replace('/revision')`.
  - `'planActivo'` → `router.replace('/plan-activo')`.
  - `'sinPlan'` → estado `'sinPlan'`.
  - Si algo lanza: `console.error` y estado `'error'`.
- Mientras `'cargando'` (incluido el instante antes de redirigir) no se muestra ningún botón: solo `Pantalla` con el texto suave `…`, como `plan-activo.tsx`.
- `'error'`: `textos.inicio.errorCargar` y un botón «Reintentar» (`textos.inicio.reintentar`) que repite la carga.
- `'sinPlan'`: dentro de `Pantalla`, el nombre de la app (`textos.app.nombre`), el título `textos.inicio.titulo` («¿A qué hora has quedado?»), el botón principal `textos.inicio.crearPlan` → `router.push('/plan/hora')`, y los secundarios `textos.perfil.abrir` → `router.push('/perfil')` y `textos.ajustes.abrir` → `router.push('/ajustes')`, en ese orden.
- Desaparece el botón «Ver plan activo». Ya no hay botones provisionales.
- Al volver con «Atrás» desde `/perfil`, `/ajustes` o el asistente, `/` gana el foco y vuelve a decidir: si mientras tanto se creó un plan (no ocurre hoy, porque el asistente acaba en `/plan-activo`), el inicio redirige.

### Salir de la revisión: `revision.tsx`

```ts
function volver() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/plan-activo');
  }
}
```

- Solo cambia la rama sin pila (antes `router.replace('/')`). Se usa en los mismos dos botones «Atrás» que hoy.
- No cambian las otras dos salidas a `/`: la redirección cuando no hay plan activo o aún no es la hora, y la de después de «Terminar». En ambos casos el inicio ya no lleva a `/revision`, así que no hay bucle.

### Textos

Grupo nuevo en `textos.ts` (tono cercano, puede ajustarse sin spec):

```ts
inicio: {
  titulo: "¿A qué hora has quedado?",
  crearPlan: "Crear plan",
  errorCargar: "No he podido abrir tus datos.",
  reintentar: "Reintentar",
},
```

Se elimina `textos.planActivo.abrir`, que solo usaba el botón retirado. `textos.ajustes.abrir` y `textos.perfil.abrir` se mantienen (los usa el inicio). Si el test del catálogo (`__tests__/tema-textos.test.ts`) enumera claves, se actualiza.

## Criterios

1. **Onboarding primero.** Test de `decidirInicio`: con `onboardingHecho: false` da `'onboarding'` tanto sin plan como con un plan antes de su hora y con uno ya pasado.
2. **Sin plan.** Test: `onboardingHecho: true`, `planActivo: null` → `'sinPlan'`.
3. **Plan activo.** Test: `horaPlan = ahora + 1` → `'planActivo'`.
4. **Revisión pendiente desde la hora.** Test: `horaPlan = ahora` → `'revision'`; `horaPlan = ahora - 1` → `'revision'`; `horaPlan = ahora - 2 h` → `'revision'`.
5. **Compila y pasa.** `npx tsc --noEmit` sin errores en los archivos del cambio, `npx jest` en verde y `npx expo lint` sin errores nuevos.
6. **Primera vez (dispositivo).** En web con la base vacía (datos del sitio borrados en el navegador), abrir `/` lleva a `/onboarding`. Tras «Listo», el inicio muestra «¿A qué hora has quedado?», «Crear plan», «Mis tiempos» y «Ajustes», y no «Ver plan activo».
7. **Accesos sin plan (dispositivo).** Desde el inicio sin plan, «Mis tiempos» abre `/perfil` y «Ajustes» abre `/ajustes`; «Atrás» en cada una vuelve al inicio sin plan.
8. **Plan activo al abrir (dispositivo).** Crear un plan con hora futura; tras confirmar se ve `/plan-activo`. Recargar la página en `/` lleva a `/plan-activo` sin mostrar los botones del inicio. «Cancelar plan» → el inicio sin plan.
9. **Revisión al abrir (dispositivo).** Con un plan cuya hora ya pasó (crear uno con la hora más cercana posible y esperar a que pase), recargar en `/` lleva a `/revision`. «Atrás» lleva a `/plan-activo` en fase `pasado`, no otra vez a la revisión. «Revisar el plan» → «Terminar» → el inicio sin plan.
10. **Sin botones provisionales.** `src/app/index.tsx` no contiene `textos.planActivo.abrir` y `textos.ts` ya no tiene esa clave (lectura del diff).

## Fuera

- La lógica de la revisión, sus textos y `revisionDisponible` (FE-013); la pantalla del plan activo y sus fases (FE-011): no se tocan salvo `volver()` de `revision.tsx`.
- Accesos a «Mis tiempos» y «Ajustes» con un plan activo: no se ofrecen (decisión del usuario).
- Recalcular los avisos si cambian margen, preaviso o trayecto con un plan activo.
- El error de desarrollo en web al seguir las respuestas de avisos (FE-026).
- Al arrancar en frío tocando el aviso `revision`, `_layout.tsx` hace `push('/revision')` mientras el inicio hace `replace('/revision')`: puede quedar la revisión dos veces en la pila. No se toca `_layout.tsx` aquí; queda como **FE-027**.
- Pantalla de historial, varios planes o planes de otros días (fuera de la v1).
- Actualizar `specs/mapa.md` (al cerrar la spec, no al escribirla).

## Verificación

Comprobaciones ejecutadas el 2026-12-17. `npm run typecheck`, `npm test` y `npm run lint` desde `YaVoy_FRONT`. Recorridos en web: `npx expo start --web` (configuración `yavoy-web`, servida en `http://localhost:8082` porque el 8081 estaba ocupado) con el navegador integrado. Al ser un origen nuevo, la base OPFS empezó vacía.

1. **Onboarding primero.** `__tests__/calculo/inicio.test.ts`, «lleva al onboarding si no está hecho, haya o no plan»: pasa. Cumple.
2. **Sin plan.** Mismo archivo, «se queda en el inicio sin plan activo»: pasa. Cumple.
3. **Plan activo.** «abre el plan activo antes de su hora» (`horaPlan = ahora + 1`): pasa. Cumple.
4. **Revisión pendiente desde la hora.** «abre la revisión desde la hora del plan» (`horaPlan` igual a `ahora`, `ahora - 1` y `ahora - 2 h`): pasa. Cumple.
5. **Compila y pasa.** `tsc --noEmit` sin salida de errores; Jest: 34 suites y 379 tests en verde; `expo lint` sin errores ni avisos. Cumple.
6. **Primera vez (web).** Con la base vacía, abrir `/` acabó en `/onboarding` («Antes de empezar» con las seis tareas). «Listo» → `/` con «Ya Voy», «¿A qué hora has quedado?», «Crear plan», «Mis tiempos» y «Ajustes». No aparece «Ver plan activo». Cumple.
7. **Accesos sin plan (web).** «Mis tiempos» → `/perfil`; su botón «Volver» → `/` con el inicio sin plan. «Ajustes» → `/ajustes`; «Atrás» → `/` con el inicio sin plan. Cumple.
8. **Plan activo al abrir (web).** Plan a las 15:35 (sin trayecto, «Preparar bolso»), confirmado a las 15:30 con «Ahora no» y «Seguir» → `/plan-activo`. Al navegar a `/` (carga completa) a las 15:30:51 se mostró `/plan-activo` («Tu plan / En casa a las 15:35»). La primera lectura llegó con la redirección ya hecha: no se vieron los botones del inicio, aunque el sondeo no puede descartar un instante intermedio. Por código, solo el estado `sinPlan` los pinta. Con un segundo plan a las 15:40, «Cancelar plan» → «Sí, cancelar» → `/` con el inicio sin plan. Cumple.
9. **Revisión al abrir (web).** A las 15:35:15, con el plan de las 15:35 aún activo, cargar `/` llevó a `/revision` («¿Te has equivocado en algo?»). «Atrás» → `/plan-activo` en fase `pasado` («Tu plan ya pasó…», con «Revisar el plan» y «Cancelar plan»), no de vuelta a la revisión. «Revisar el plan» → «Sí, a tiempo» → «Terminar» → `/` con el inicio sin plan. Cumple.
10. **Sin botones provisionales.** En el diff, `src/app/index.tsx` no usa `textos.planActivo.abrir` y `textos.ts` ya no tiene esa clave. `tema-textos.test.ts` («se retiró el botón provisional») comprueba `not.toHaveProperty("abrir")` y pasa. Cumple.

Limitaciones y hallazgos:

- En la consola web aparece en cada carga el `UnavailabilityError` de `getLastNotificationResponse`, ya registrado como FE-026 y ajeno a este cambio.
- Al cancelar el plan, el modo desarrollo registra «The action 'POP_TO_TOP' was not handled by any navigator». `/plan-activo` queda ahora sola en la pila y `irAlInicio` llama a `dismissAll()`. La navegación funciona; se registra como **FE-028**.
- En web no se puede comprobar la apertura en frío desde un aviso (FE-027).
