# Tareas ENT

Encargos de entorno todavía sin spec. No describen comportamiento ni criterios. Cuando uno esté listo, su spec pasa a `specs/cambios_pendientes_ent/` con su identificador en el nombre (`ENT-XXX-...md`) y sale de esta lista.

El orden de la lista es la prioridad: la primera es lo más urgente. Una tarea nueva se inserta en su sitio.

Cada tarea es una casilla: `- [ ] **ENT-001** Crear…`. Con una `x` dentro, `- [x]`, queda hecha. Al actualizar esta lista se borran las que tengan `[x]`.

El identificador es inmutable. No cambia al reordenar, al reescribir el título ni al cerrar la tarea, y no se reutiliza. Una tarea nueva toma el siguiente libre de su prefijo, y ese número sube aquí: ENT-007.

Para afrontar una tarea manda `specs/constitucion.md`.

- [ ] **ENT-004** Añadir el sonido propio de los avisos
  Requiere **ENT-002** y que el usuario aporte un `.wav` corto, libre de derechos o propio. ENT-002 deja el canal `avisos` con el sonido por defecto del sistema. Añadir el archivo en `YaVoy_FRONT/assets/sonidos/` (nombre en minúsculas, dígitos y guiones bajos), la opción `sounds` del plugin de `expo-notifications` y un canal nuevo con otro identificador, porque en Android el sonido de un canal ya creado no se puede cambiar. Decidir qué pasa con el canal `avisos` antiguo (borrarlo con `deleteNotificationChannelAsync` o dejarlo).

- [ ] **ENT-006** Alinear las dependencias con los parches de SDK 58
  Hallado en ENT-005: `npx expo-doctor` falla el check de versiones. `YaVoy_FRONT/package.json` tiene `expo-router` 58.0.35 (espera ~58.1.1) y parches atrasados de `expo`, `expo-dev-client`, `expo-notifications`, `expo-sqlite`, `react-native` (0.88.1 → 0.88.2), `react-native-worklets` y `jest-expo`. Actualizar con `npx expo install --check` cambia el fingerprint: después hace falta un build nuevo de EAS para que las OTA lleguen.
