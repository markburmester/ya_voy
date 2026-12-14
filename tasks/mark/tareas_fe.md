# Tareas FE

Encargos de la app todavía sin spec. No describen comportamiento ni criterios. Cuando uno esté listo, su spec pasa a `specs/frontend/cambios_pendientes_fe/` con su identificador en el nombre (`FE-XXX-...md`) y sale de esta lista.

El orden de la lista es la prioridad: la primera es lo más urgente. Una tarea nueva se inserta en su sitio.

Cada tarea es una casilla: `- [ ] **FE-001** Crear…`. Con una `x` dentro, `- [x]`, queda hecha. Al actualizar esta lista se borran las que tengan `[x]`.

El identificador es inmutable. No cambia al reordenar, al reescribir el título ni al cerrar la tarea, y no se reutiliza. Una tarea nueva toma el siguiente libre de su prefijo, y ese número sube aquí: FE-027.

Las decisiones de producto de la v1 están en `tasks/mark/plan_v1.md`. Para afrontar una tarea manda `specs/constitucion.md`.

- [ ] **FE-012** Abrir la pantalla de inicio según el estado
  Requiere **FE-005**, **FE-011** y **FE-013**. Onboarding pendiente, revisión pendiente, plan activo o sin plan.
- [ ] **FE-026** Evitar el error de desarrollo en web al seguir respuestas de avisos
  `src/avisos/expo.ts` (`fuenteRespuestasExpo.ultima`) lanza `UnavailabilityError` en web y `seguirRespuestasDeAviso` lo registra con `console.error`: cada carga muestra el aviso rojo de LogBox. Decidir si se omite en web.
