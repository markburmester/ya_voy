# FE-027 — Evitar la revisión duplicada al abrir la app desde el aviso

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Hallazgo de FE-012. Al abrir la app en frío tocando el aviso de revisión, dos sitios navegan a `/revision` sin coordinarse:
  - `src/app/_layout.tsx`: `seguirRespuestasDeAviso` lee la última respuesta (`fuenteRespuestasExpo.ultima()`) y llama a `router.push('/revision')`.
  - `src/app/index.tsx`: el inicio lee la base y, como el aviso de revisión llega 1 h después de `horaPlan`, `decidirInicio` da `'revision'` y llama a `router.replace('/revision')`.
- Las dos llamadas son asíncronas y no tienen un orden fijo:
  - Si el inicio llega antes, la pila queda `[revisión, revisión]` y «Atrás» vuelve a la misma revisión.
  - Si el layout llega antes, el inicio pierde el foco, `esVigente()` pasa a `false` y no navega. La pila queda `[inicio, revisión]`.
- **Decisión del usuario (2026-12-22):** el aviso navega con `replace` en vez de `push`. `replace` sustituye la pantalla de arriba, así que, llegue quien llegue antes, nunca hay dos revisiones en la pila: sustituir una revisión por otra deja una sola.
- Consecuencia cuando la app ya estaba abierta: el aviso sustituye la pantalla visible (por ejemplo `/plan-activo`) en vez de apilarse encima. Desde la revisión, «Atrás» ya resuelve ese caso: sin pantalla debajo lleva a `/plan-activo` (`volver()` en `revision.tsx`, FE-012). Si la revisión ya estaba abierta, se vuelve a montar y se pierde lo marcado sin guardar; se acepta.
- Solo cambia la navegación al tocar un aviso. **No se crean ni modifican tablas, columnas, claves de ajustes ni notificaciones programadas.**

## Comportamiento

### Archivos

- `YaVoy_FRONT/src/app/_layout.tsx`: en el `useEffect` del layout, el callback de navegación pasa de `push` a `replace`, con un comentario de una línea que explica la restricción.

```tsx
// antes
useEffect(
  () => seguirRespuestasDeAviso(fuenteRespuestasExpo, (ruta) => router.push(ruta as never)),
  [router],
);
// después
useEffect(
  // replace y no push: el inicio también abre /revision al arrancar y no deben apilarse dos.
  () => seguirRespuestasDeAviso(fuenteRespuestasExpo, (ruta) => router.replace(ruta as never)),
  [router],
);
```

- `specs/mapa.md`: en la fila `src/app/`, donde dice «al tocar un aviso, navegación con `seguirRespuestasDeAviso` (FE-013)», añadir que navega con `replace` para no duplicar la revisión que abre el inicio (FE-027).

### Lo que no cambia

- `seguirRespuestasDeAviso`, `rutaDeAviso` y la interfaz `FuenteRespuestas` (`src/avisos/respuestaAviso.ts`), y `fuenteRespuestasExpo` (`src/avisos/expo.ts`).
- El inicio (`src/app/index.tsx`) y `decidirInicio`: siguen abriendo `/revision` con `replace`.
- `src/app/revision.tsx`, incluido `volver()`.

## Criterios

1. **Compilador, tests y lint.** `npm run typecheck`, `npm test` y `npm run lint` desde `YaVoy_FRONT` pasan para el archivo cambiado. (Compilador y tests.)
2. **Navegación del aviso con `replace`.** En `src/app/_layout.tsx`, el callback que recibe `seguirRespuestasDeAviso` llama a `router.replace` y no queda ninguna llamada a `router.push` en ese archivo. (Lectura del código.)
3. **Arranque normal sin cambios en web.** (dispositivo) Con `npx expo start --web` y una sola pestaña del origen (FE-023), con el onboarding hecho y sin plan activo: cargar `/` muestra «¿A qué hora has quedado?» y la consola no tiene errores. (Navegador.)

Limitación conocida: en web no hay avisos que tocar, así que el arranque en frío desde el aviso de revisión y la pila resultante no se pueden recorrer. Por la decisión del 2026-12-09 no se comprueba en el móvil. Se anota como limitación en «Verificación» y no impide cerrar.

## Fuera

- El aviso `POP_TO_TOP` al cancelar el plan activo (FE-028).
- Que «Atrás» desde la revisión, con el inicio debajo, vuelva a redirigir a la revisión: con `replace` el inicio ya no queda debajo al venir del aviso.
- Avisos que lleven a otras rutas: `rutaDeAviso` solo conoce `revision`.
