# Tareas ENT

Encargos de entorno todavía sin spec. No describen comportamiento ni criterios. Cuando uno esté listo, su spec pasa a `specs/cambios_pendientes_ent/` con su identificador en el nombre (`ENT-XXX-...md`) y sale de esta lista.

El orden de la lista es la prioridad: la primera es lo más urgente. Una tarea nueva se inserta en su sitio.

Cada tarea es una casilla: `- [ ] **ENT-001** Crear…`. Con una `x` dentro, `- [x]`, queda hecha. Al actualizar esta lista se borran las que tengan `[x]`.

El identificador es inmutable. No cambia al reordenar, al reescribir el título ni al cerrar la tarea, y no se reutiliza. Una tarea nueva toma el siguiente libre de su prefijo, y ese número sube aquí: ENT-005.

Para afrontar una tarea manda `specs/constitucion.md`.

- [ ] **ENT-003** Quitar dependencias de la plantilla que no se usan
  `YaVoy_FRONT/package.json` conserva de la plantilla `default` paquetes que la app no importa tras el reset (`@expo/ui`, `expo-glass-effect`, `expo-symbols`, `expo-image`, `expo-web-browser`, `expo-device`…). Revisar cuáles sobran sin romper `expo-doctor` ni Expo Router.

- [ ] **ENT-004** Añadir el sonido propio de los avisos
  Requiere **ENT-002** y que el usuario aporte un `.wav` corto, libre de derechos o propio. ENT-002 deja el canal `avisos` con el sonido por defecto del sistema. Añadir el archivo en `YaVoy_FRONT/assets/sonidos/` (nombre en minúsculas, dígitos y guiones bajos), la opción `sounds` del plugin de `expo-notifications` y un canal nuevo con otro identificador, porque en Android el sonido de un canal ya creado no se puede cambiar. Decidir qué pasa con el canal `avisos` antiguo (borrarlo con `deleteNotificationChannelAsync` o dejarlo).
