# FE-026 — Omitir en web la última respuesta de aviso

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Hallazgo de FE-011 y FE-012. Al montar el layout raíz (`src/app/_layout.tsx`), `seguirRespuestasDeAviso` pregunta a `fuenteRespuestasExpo.ultima()` por la última respuesta a un aviso, para abrir la revisión si la app arrancó al tocar un aviso. En web, `Notifications.getLastNotificationResponse` no existe y lanza `UnavailabilityError`. `seguirRespuestasDeAviso` lo captura y lo registra con `console.error`, y en desarrollo eso hace aparecer el aviso rojo de LogBox en cada carga.
- En web no hay avisos que tocar, así que la respuesta correcta es «no hay ninguna»: `ultima()` devuelve `null` sin llamar a la API. Es la misma regla por plataforma que ya aplica `programadorExpo.cancelarTodos` en el mismo archivo.
- **Decisión del usuario (2026-12-22):** se omite en `src/avisos/expo.ts`, el único archivo que usa `expo-notifications`. No se toca `seguirRespuestasDeAviso`, que sigue siendo puro y sigue registrando cualquier otro error. Tampoco se deja de seguir avisos en web: `escuchar` sigue activo, porque en web no lanza.
- **No se crean ni modifican tablas, columnas, claves de ajustes ni notificaciones programadas.**

## Comportamiento

### Archivos

- `YaVoy_FRONT/src/avisos/expo.ts`: en `fuenteRespuestasExpo`, `ultima()` devuelve `null` en web antes de llamar a la API. Lleva un comentario de una línea con la regla por plataforma, como el de `cancelarTodos`.

```ts
async ultima() {
  // En web no hay respuestas a avisos y la API lanza UnavailabilityError.
  if (Platform.OS === 'web') {
    return null;
  }
  const respuesta = await Notifications.getLastNotificationResponse();
  return respuesta ? aRespuesta(respuesta) : null;
},
```

- `YaVoy_FRONT/__tests__/avisos/expo.test.ts`: en `describe('fuenteRespuestasExpo')`, un test nuevo: con `Platform.OS` en `'web'`, `ultima()` resuelve `null` y `getLastNotificationResponse` no se llama.
- `specs/mapa.md`: en la fila `src/avisos/`, donde dice «en web `cancelarTodos` no hace nada porque la API no existe (FE-010)», añadir que en web `ultima` da `null` sin llamar a la API (FE-026).

### Lo que no cambia

- La firma `FuenteRespuestas` (`escuchar(alRecibir): () => void` y `ultima(): Promise<RespuestaAviso | null>`) y el comportamiento de `ultima()` en Android.
- `fuenteRespuestasExpo.escuchar`, `seguirRespuestasDeAviso`, `rutaDeAviso` y `src/app/_layout.tsx`.

## Criterios

1. **Compilador, tests y lint.** `npm run typecheck`, `npm test` y `npm run lint` desde `YaVoy_FRONT` pasan para los archivos cambiados. (Compilador y tests.)
2. **Web da `null` sin llamar a la API.** El test nuevo comprueba que con `Platform.OS = 'web'` `ultima()` resuelve `null` y `getLastNotificationResponse` no se llama. El test existente «ultima traduce la última respuesta o da null» sigue pasando en Android. (Tests.)
3. **Sin aviso rojo en web.** (dispositivo) Con `npx expo start --web`, en una sola pestaña del origen (FE-023): cargar `/` y recargar dos veces. La consola no muestra `UnavailabilityError` ni ningún error de `getLastNotificationResponse`, y no aparece el aviso rojo de LogBox. (Navegador.)

## Fuera

- La revisión duplicada en la pila al abrir la app desde el aviso (FE-027).
- El aviso `POP_TO_TOP` al cancelar el plan activo (FE-028).
- Otras llamadas de `expo-notifications` en web (`programar`, permisos): no se han visto fallar y no se tocan.
