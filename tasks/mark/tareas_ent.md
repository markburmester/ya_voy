# Tareas ENT

Encargos de entorno todavía sin spec. No describen comportamiento ni criterios. Cuando uno esté listo, su spec pasa a `specs/cambios_pendientes_ent/` con su identificador en el nombre (`ENT-XXX-...md`) y sale de esta lista.

El orden de la lista es la prioridad: la primera es lo más urgente. Una tarea nueva se inserta en su sitio.

Cada tarea es una casilla: `- [ ] **ENT-001** Crear…`. Con una `x` dentro, `- [x]`, queda hecha. Al actualizar esta lista se borran las que tengan `[x]`.

El identificador es inmutable. No cambia al reordenar, al reescribir el título ni al cerrar la tarea, y no se reutiliza. Una tarea nueva toma el siguiente libre de su prefijo, y ese número sube aquí: ENT-004.

Para afrontar una tarea manda `specs/constitucion.md`.

- [ ] **ENT-002** Preparar el development build de Android con notificaciones
  Requiere **ENT-001**. Añadir `expo-dev-client`, `expo-notifications` (plugin con el sonido propio y el canal de Android), `expo-sqlite`, permisos `POST_NOTIFICATIONS` y de alarmas exactas, identificador de paquete de la app. Documentar cómo generar e instalar el build (`npx expo run:android` o EAS con autorización).

- [ ] **ENT-003** Quitar dependencias de la plantilla que no se usan
  `YaVoy_FRONT/package.json` conserva de la plantilla `default` paquetes que la app no importa tras el reset (`@expo/ui`, `expo-glass-effect`, `expo-symbols`, `expo-image`, `expo-web-browser`, `expo-device`…). Revisar cuáles sobran sin romper `expo-doctor` ni Expo Router.
