# Tareas FE

Encargos de la app todavía sin spec. No describen comportamiento ni criterios. Cuando uno esté listo, su spec pasa a `specs/frontend/cambios_pendientes_fe/` con su identificador en el nombre (`FE-XXX-...md`) y sale de esta lista.

El orden de la lista es la prioridad: la primera es lo más urgente. Una tarea nueva se inserta en su sitio.

Cada tarea es una casilla: `- [ ] **FE-001** Crear…`. Con una `x` dentro, `- [x]`, queda hecha. Al actualizar esta lista se borran las que tengan `[x]`.

El identificador es inmutable. No cambia al reordenar, al reescribir el título ni al cerrar la tarea, y no se reutiliza. Una tarea nueva toma el siguiente libre de su prefijo, y ese número sube aquí: FE-025.

Las decisiones de producto de la v1 están en `tasks/mark/plan_v1.md`. Para afrontar una tarea manda `specs/constitucion.md`.

- [ ] **FE-009** Mostrar el horario del plan
  Requiere **FE-002** y **FE-008**. Pantalla de resultado: hora de empezar destacada, horario por tarea y salida. Confirmar activa el plan. Si la hora de empezar calculada ya ha pasado (se compara con la hora actual inyectada), muestra un texto simple con humor, del tipo «ya vas tarde: deberías haber empezado a las 18:40», y deja confirmar igualmente. Sin minutos de retraso ni recortes en la v1 (FE-004 eliminada).

- [ ] **FE-010** Programar las notificaciones locales del plan activo
  Requiere **ENT-002** y **FE-009**. Preaviso, inicio, cambio de tarea, salida, recordatorio extra y revisión a +1 h, con el sonido propio. Cancelar y reprogramar al editar o cancelar el plan. Permisos de notificaciones y alarmas exactas con explicación previa.

- [ ] **FE-011** Mostrar el plan activo con cuenta atrás, editar y cancelar
  Requiere **FE-010**. Tarea actual, tiempo para la siguiente y para salir; editar vuelve al asistente con los datos y recalcula; cancelar borra los avisos.

- [ ] **FE-012** Abrir la pantalla de inicio según el estado
  Requiere **FE-005**, **FE-011** y **FE-013**. Onboarding pendiente, revisión pendiente, plan activo o sin plan.

- [ ] **FE-013** Revisar el plan terminado y registrar mediciones
  Requiere **FE-010**. «¿Te has equivocado en algo?»: botón por tarea con su tiempo, editable; solo las cambiadas generan medición. Pregunta si llegó a tiempo y cuánto tarde y permite corregir el trayecto del destino. Cierra el plan en el historial.

- [ ] **FE-023** Que la web no abra la base de datos al recargar
  Con `npx expo start --web`, `expo-sqlite` (OPFS) falla al abrir `yavoy.db` con `createSyncAccessHandle` («another open Access Handle»): el handle lo mantiene una carga anterior de la misma página. Se observó al recargar `/ajustes` varias veces seguidas; la pantalla muestra `textos.ajustes.errorCargar` y los campos quedan vacíos. Al cerrar la pestaña del origen y esperar, la carga vuelve a funcionar. Viene de la web de desarrollo, no del cambio de FE-019 (que no toca la base). Por ahora la verificación en web se hace con una sola carga limpia por pestaña. No bloquea ninguna spec del Android.
- [ ] **FE-024** Conservar el borrador del asistente al salir por la ruta no encontrada
  Hallazgo de **FE-007**. Mientras `/plan/tareas` no existe, «Siguiente» en `plan/destino.tsx` abre la pantalla de ruta no encontrada, fuera del layout `plan/`: al volver con el navegador, el layout se remonta, el borrador se vacía y el destino elegido ya no sale marcado. La ruta provisional va con `as never` en `plan/destino.tsx`. **FE-008** crea la ruta y retira el cast; al terminar, comprobar en la web que volver desde `/plan/tareas` conserva el destino y la hora.
