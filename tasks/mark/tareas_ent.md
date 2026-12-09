# Tareas ENT

Encargos de entorno todavía sin spec. No describen comportamiento ni criterios. Cuando uno esté listo, su spec pasa a `specs/cambios_pendientes_ent/` con su identificador en el nombre (`ENT-XXX-...md`) y sale de esta lista.

El orden de la lista es la prioridad: la primera es lo más urgente. Una tarea nueva se inserta en su sitio.

Cada tarea es una casilla: `- [ ] **ENT-001** Crear…`. Con una `x` dentro, `- [x]`, queda hecha. Al actualizar esta lista se borran las que tengan `[x]`.

El identificador es inmutable. No cambia al reordenar, al reescribir el título ni al cerrar la tarea, y no se reutiliza. Una tarea nueva toma el siguiente libre de su prefijo, y ese número sube aquí: ENT-003.

Para afrontar una tarea manda `specs/constitucion.md`.

- [ ] **ENT-001** Crear el proyecto Expo en YaVoy_FRONT
  Proyecto con TypeScript y Expo Router, scripts `typecheck` y `test` (Jest), estructura de carpetas inicial y `comandos.md` en la raíz con los comandos de instalación y arranque. Actualizar `specs/mapa.md` y `specs/validacion.md` con lo real.

- [ ] **ENT-002** Preparar el development build de Android con notificaciones
  Requiere **ENT-001**. Añadir `expo-dev-client`, `expo-notifications` (plugin con el sonido propio y el canal de Android), `expo-sqlite`, permisos `POST_NOTIFICATIONS` y de alarmas exactas, identificador de paquete de la app. Documentar cómo generar e instalar el build (`npx expo run:android` o EAS con autorización).
