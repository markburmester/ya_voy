# Tareas FE

Encargos de la app todavía sin spec. No describen comportamiento ni criterios. Cuando uno esté listo, su spec pasa a `specs/frontend/cambios_pendientes_fe/` con su identificador en el nombre (`FE-XXX-...md`) y sale de esta lista.

El orden de la lista es la prioridad: la primera es lo más urgente. Una tarea nueva se inserta en su sitio.

Cada tarea es una casilla: `- [ ] **FE-001** Crear…`. Con una `x` dentro, `- [x]`, queda hecha. Al actualizar esta lista se borran las que tengan `[x]`.

El identificador es inmutable. No cambia al reordenar, al reescribir el título ni al cerrar la tarea, y no se reutiliza. Una tarea nueva toma el siguiente libre de su prefijo, y ese número sube aquí: FE-029.

Las decisiones de producto de la v1 están en `tasks/mark/plan_v1.md`. Para afrontar una tarea manda `specs/constitucion.md`.

- [ ] **FE-026** Evitar el error de desarrollo en web al seguir respuestas de avisos
  `src/avisos/expo.ts` (`fuenteRespuestasExpo.ultima`) lanza `UnavailabilityError` en web y `seguirRespuestasDeAviso` lo registra con `console.error`: cada carga muestra el aviso rojo de LogBox. Decidir si se omite en web.
- [ ] **FE-027** Evitar la revisión duplicada al abrir la app desde el aviso
  `src/app/_layout.tsx` (`seguirRespuestasDeAviso` con la última respuesta) hace `push('/revision')` al arrancar en frío y el inicio de FE-012 hace `replace('/revision')`: la revisión puede quedar dos veces en la pila. Requiere **FE-012**. Comprobar si ocurre y decidir quién navega.
- [ ] **FE-028** Evitar el aviso `POP_TO_TOP` al cancelar el plan activo
  `src/app/plan-activo.tsx` (`irAlInicio`) llama a `router.dismissAll()` antes de `replace('/')`. Desde FE-012 el inicio abre `/plan-activo` con `replace` y la pantalla queda sola en la pila: en web, al cancelar, el desarrollo registra «The action 'POP_TO_TOP' was not handled by any navigator». Navega bien; decidir si se llama solo con `router.canDismiss()`.
