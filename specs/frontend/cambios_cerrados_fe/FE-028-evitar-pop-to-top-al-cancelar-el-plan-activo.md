# FE-028 — Evitar el aviso `POP_TO_TOP` al cancelar el plan activo

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Hallazgo de FE-012. En `src/app/plan-activo.tsx`, `irAlInicio()` llama a `router.dismissAll()` y después a `router.replace('/')`. Se usa al cancelar el plan con éxito y en «Volver al inicio» cuando los avisos no se pudieron quitar.
- `dismissAll()` despacha la acción `POP_TO_TOP`, que saca de la pila todo lo que hay encima de su primera pantalla. Hoy `/plan-activo` siempre se abre con `replace` (desde el inicio, el resultado y la revisión), así que queda sola en la pila. Ningún navegador puede atender la acción y, en desarrollo, React Navigation registra «The action 'POP_TO_TOP' was not handled by any navigator». La navegación funciona, porque `replace('/')` lleva al inicio igualmente.
- `router.canDismiss()` (Expo Router) devuelve `true` solo si la pantalla está en un stack con más de una pantalla en su historial. **Decisión del usuario (2026-12-22):** `dismissAll()` se llama solo cuando `canDismiss()` es `true`. Así, si algún día queda algo debajo de `/plan-activo`, se sigue limpiando la pila antes de ir al inicio.
- Solo cambia la navegación. **No se crean ni modifican tablas, columnas, claves de ajustes ni notificaciones programadas.**

## Comportamiento

### Archivos

- `YaVoy_FRONT/src/app/plan-activo.tsx`: `irAlInicio()` queda así. No lleva comentario, porque el nombre `canDismiss` ya dice la condición.

```tsx
function irAlInicio() {
  if (router.canDismiss()) {
    router.dismissAll();
  }
  router.replace('/');
}
```

- `specs/mapa.md`: en la fila `src/app/`, tras «Cancelar plan» confirma en pantalla y llama a `cancelarPlanActivo`, añadir que luego va al inicio con `replace('/')` y que antes limpia la pila con `dismissAll()` solo si `canDismiss()` (FE-028).

### Lo que no cambia

- Los dos usos de `irAlInicio()` (`cancelarPlan` con resultado `'ok'` y el botón «Volver al inicio» de `avisosNoQuitados`) y `cancelarPlanActivo`.
- `src/app/plan/resultado.tsx`, que también llama a `dismissAll()` (FE-025): ahí siempre hay pasos del asistente debajo.

## Criterios

1. **Compilador, tests y lint.** `npm run typecheck`, `npm test` y `npm run lint` desde `YaVoy_FRONT` pasan para el archivo cambiado. (Compilador y tests.)
2. **Cancelar sin el aviso `POP_TO_TOP`.** (dispositivo) Con `npx expo start --web`, en una sola pestaña de un origen sin plan activo (por ejemplo `http://127.0.0.2:8081`, FE-023): crear un plan con «Crear plan», confirmarlo y, en `/plan-activo`, pulsar «Cancelar plan» y confirmar. Se llega a `/` con «¿A qué hora has quedado?», y la consola no registra «The action 'POP_TO_TOP' was not handled by any navigator» ni otros errores. (Navegador.)

Limitación conocida: en web `cancelarTodos` no hace nada y no puede fallar, así que el botón «Volver al inicio» de `avisosNoQuitados` no se puede alcanzar. Usa la misma `irAlInicio()` que el criterio 2. Se anota en «Verificación» y no impide cerrar.

## Fuera

- `dismissAll()` en `src/app/plan/resultado.tsx` (FE-025).
- El resto de la navegación de `/plan-activo`: «Editar», «Revisar el plan» y «Crear plan» sin plan.

## Verificación

1. **Compilador, tests y lint.** Desde `YaVoy_FRONT`: `npm run typecheck` y `npm run lint` terminan con código 0 y sin salida; `npm test` da 34 suites y 380 tests pasados. Cumple.
2. **Cancelar sin el aviso `POP_TO_TOP`.** Con `npx expo start --web` en el 8081, en el origen `http://127.0.0.2:8081` sin plan activo. Las dos primeras cargas mostraron «No he podido abrir tus datos» con `createSyncAccessHandle` en consola, porque quedaba otra pestaña del origen abierta (FE-023); tras cerrarla y recargar, el inicio cargó bien. El recorrido: «Crear plan», hora 12:35, «Sin trayecto», tarea «Vestirse», «Confirmar», «Ahora no» en el panel de permisos y «Seguir». Se llegó a `/plan-activo` («En casa a las 12:35»). Después, «Cancelar plan» y «Sí, cancelar». Se llegó a `/` con «¿A qué hora has quedado?». En esa carga la consola solo muestra el aviso de React DevTools y los tres `warn` de `expo-notifications` sobre funciones no soportadas en web. No hay «The action 'POP_TO_TOP' was not handled by any navigator» ni ningún otro error. Cumple.

Limitación: en web `cancelarTodos` no puede fallar, así que el botón «Volver al inicio» de `avisosNoQuitados` no se pudo alcanzar. Llama a la misma `irAlInicio()` recorrida en el criterio 2.
