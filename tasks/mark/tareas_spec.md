# Tareas SPEC

Encargos de documentación (`specs/`, `skills/`, reglas de trabajo) todavía sin spec. No describen comportamiento ni criterios. Cuando uno esté listo, su spec pasa a `specs/cambios_pendientes_spec/` con su identificador en el nombre (`SPEC-XXX-...md`) y sale de esta lista.

El orden de la lista es la prioridad: la primera es lo más urgente. Una tarea nueva se inserta en su sitio.

Cada tarea es una casilla: `- [ ] **SPEC-001** …`. Con una `x` dentro, `- [x]`, queda hecha. Al actualizar esta lista se borran las que tengan `[x]`.

El identificador es inmutable. No cambia al reordenar, al reescribir el título ni al cerrar la tarea, y no se reutiliza. Una tarea nueva toma el siguiente libre de su prefijo, y ese número sube aquí: SPEC-002.

Para afrontar una tarea manda `specs/constitucion.md`.

- [ ] **SPEC-001** Corregir la skill `yavoy-levantar`
  `skills/yavoy-levantar/SKILL.md` dice que `comandos.md` existirá «cuando exista (lo crea **ENT-001**)». El archivo ya existe desde ENT-001 y ENT-002 añade su sección de development build. Quitar la condición y dejar la referencia directa.
