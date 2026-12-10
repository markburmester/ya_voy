# Tareas FE

Encargos de la app todavía sin spec. No describen comportamiento ni criterios. Cuando uno esté listo, su spec pasa a `specs/frontend/cambios_pendientes_fe/` con su identificador en el nombre (`FE-XXX-...md`) y sale de esta lista.

El orden de la lista es la prioridad: la primera es lo más urgente. Una tarea nueva se inserta en su sitio.

Cada tarea es una casilla: `- [ ] **FE-001** Crear…`. Con una `x` dentro, `- [x]`, queda hecha. Al actualizar esta lista se borran las que tengan `[x]`.

El identificador es inmutable. No cambia al reordenar, al reescribir el título ni al cerrar la tarea, y no se reutiliza. Una tarea nueva toma el siguiente libre de su prefijo, y ese número sube aquí: FE-023.

Las decisiones de producto de la v1 están en `tasks/mark/plan_v1.md`. Para afrontar una tarea manda `specs/constitucion.md`.

- [ ] **FE-007** Elegir o crear el destino en el asistente
  Requiere **FE-006**. Lista de destinos frecuentes con sus minutos; alta de uno nuevo con trayecto y colchón (5 min por defecto).

- [ ] **FE-008** Elegir y ordenar las tareas del plan en el asistente
  Requiere **FE-006**. Selección de tareas con su duración pesimista, reordenación y alta de una tarea propia que pide su estimación.

- [ ] **FE-009** Mostrar el horario del plan
  Requiere **FE-002** y **FE-008**. Pantalla de resultado: hora de empezar destacada, horario por tarea y salida. Confirmar activa el plan. Sin aviso de retraso ni recortes en la v1 (FE-004 eliminada).

- [ ] **FE-010** Programar las notificaciones locales del plan activo
  Requiere **ENT-002** y **FE-009**. Preaviso, inicio, cambio de tarea, salida, recordatorio extra y revisión a +1 h, con el sonido propio. Cancelar y reprogramar al editar o cancelar el plan. Permisos de notificaciones y alarmas exactas con explicación previa.

- [ ] **FE-011** Mostrar el plan activo con cuenta atrás, editar y cancelar
  Requiere **FE-010**. Tarea actual, tiempo para la siguiente y para salir; editar vuelve al asistente con los datos y recalcula; cancelar borra los avisos.

- [ ] **FE-012** Abrir la pantalla de inicio según el estado
  Requiere **FE-005**, **FE-011** y **FE-013**. Onboarding pendiente, revisión pendiente, plan activo o sin plan.

- [ ] **FE-013** Revisar el plan terminado y registrar mediciones
  Requiere **FE-010**. «¿Te has equivocado en algo?»: botón por tarea con su tiempo, editable; solo las cambiadas generan medición. Pregunta si llegó a tiempo y cuánto tarde y permite corregir el trayecto del destino. Cierra el plan en el historial.

- [ ] **FE-019** Conservar lo escrito en ajustes al volver de un destino
  Hallazgo de FE-015: al recuperar el foco, `/ajustes` vuelve a leer margen y preaviso y descarta los valores escritos sin «Guardar». La spec lo pide así; decidir si solo se recargan los destinos o si se avisa antes de perder los cambios.

- [ ] **FE-020** Poner tope a los minutos al editar la estimación de una tarea
  Hallazgo de FE-014: la spec no fija un máximo. `validarEdicion` acepta cualquier entero positivo seguro y `perfil.tsx` usa como rango de `CampoMinutos` de 1 a `Number.MAX_SAFE_INTEGER`. Ajustes y destinos sí tienen tope (`RANGOS`). Decidir si la estimación tiene tope y cuál.

- [ ] **FE-021** Avisar de una hora de plan demasiado cercana
  Hallazgo de FE-006: el asistente solo exige una hora posterior a ahora y, sin FE-004 en la v1, ninguna pantalla avisa de que no da tiempo a hacer las tareas antes de salir. Decidir si FE-009 muestra algún aviso simple cuando el inicio calculado ya ha pasado.

- [ ] **FE-022** Quitar el cast de `/plan/destino` en el paso de la hora
  Hallazgo de FE-006: `src/app/plan/hora.tsx` navega con `router.push('/plan/destino' as never)` porque las rutas tipadas aún no conocen esa ruta. Lo retira FE-007 al crearla.
