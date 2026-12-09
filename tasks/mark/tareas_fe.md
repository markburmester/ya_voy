# Tareas FE

Encargos de la app todavía sin spec. No describen comportamiento ni criterios. Cuando uno esté listo, su spec pasa a `specs/frontend/cambios_pendientes_fe/` con su identificador en el nombre (`FE-XXX-...md`) y sale de esta lista.

El orden de la lista es la prioridad: la primera es lo más urgente. Una tarea nueva se inserta en su sitio.

Cada tarea es una casilla: `- [ ] **FE-001** Crear…`. Con una `x` dentro, `- [x]`, queda hecha. Al actualizar esta lista se borran las que tengan `[x]`.

El identificador es inmutable. No cambia al reordenar, al reescribir el título ni al cerrar la tarea, y no se reutiliza. Una tarea nueva toma el siguiente libre de su prefijo, y ese número sube aquí: FE-017.

Las decisiones de producto de la v1 están en `tasks/mark/plan_v1.md`. Para afrontar una tarea manda `specs/constitucion.md`.

- [ ] **FE-001** Crear la persistencia local con expo-sqlite
  Requiere **ENT-001**. Esquema versionado con migraciones y repositorio tipado para tareas (nombre, orden por defecto, estimación inicial, predefinida o propia), mediciones por tarea, destinos (minutos y colchón), planes (hora, nombre, destino, tareas en orden, estado, puntualidad) y ajustes (margen, preaviso). Semilla con las tareas predefinidas. Tests del repositorio.

- [ ] **FE-002** Calcular el horario de un plan con una función pura
  Requiere **ENT-001**. Dada la hora del plan, margen, trayecto + colchón y tareas con su duración en orden, devolver hora de salida, hora de empezar y hora de inicio/fin de cada tarea. Hora actual inyectada. Tests con horas fijas, incluido el cruce de medianoche hacia atrás.

- [ ] **FE-003** Estimar la duración pesimista de cada tarea
  Requiere **ENT-001**. Función pura: máximo de las últimas 5 mediciones; sin mediciones, la estimación inicial. Incluir el texto de diferencia con humor cuando lo medido difiere de lo estimado (umbral a decidir en la spec). Tests.

- [ ] **FE-004** Calcular el retraso y proponer recortes cuando ya es tarde
  Requiere **FE-002**. Si la hora de empezar ya pasó, devolver los minutos de retraso y una propuesta de tareas a quitar hasta cuadrar (criterio de elección a decidir en la spec). Tests.

- [ ] **FE-005** Pedir los tiempos de las tareas predefinidas en el onboarding
  Requiere **FE-001**. Primera apertura: pantalla que pregunta cuánto cree que tarda en cada tarea predefinida y lo guarda como estimación inicial; no vuelve a salir.

- [ ] **FE-006** Preguntar la hora y el nombre del plan en el asistente
  Requiere **FE-001**. Primer paso del asistente: hora de hoy (no permite horas pasadas) y nombre opcional.

- [ ] **FE-007** Elegir o crear el destino en el asistente
  Requiere **FE-006**. Lista de destinos frecuentes con sus minutos; alta de uno nuevo con trayecto y colchón (5 min por defecto).

- [ ] **FE-008** Elegir y ordenar las tareas del plan en el asistente
  Requiere **FE-006**. Selección de tareas con su duración pesimista, reordenación y alta de una tarea propia que pide su estimación.

- [ ] **FE-009** Mostrar el horario del plan con aviso de retraso
  Requiere **FE-002**, **FE-004** y **FE-008**. Pantalla de resultado: hora de empezar destacada, horario por tarea y salida; si ya es tarde, retraso y recortes propuestos aplicables con un toque. Confirmar activa el plan.

- [ ] **FE-010** Programar las notificaciones locales del plan activo
  Requiere **ENT-002** y **FE-009**. Preaviso, inicio, cambio de tarea, salida, recordatorio extra y revisión a +1 h, con el sonido propio. Cancelar y reprogramar al editar o cancelar el plan. Permisos de notificaciones y alarmas exactas con explicación previa.

- [ ] **FE-011** Mostrar el plan activo con cuenta atrás, editar y cancelar
  Requiere **FE-010**. Tarea actual, tiempo para la siguiente y para salir; editar vuelve al asistente con los datos y recalcula; cancelar borra los avisos.

- [ ] **FE-012** Abrir la pantalla de inicio según el estado
  Requiere **FE-005**, **FE-011** y **FE-013**. Onboarding pendiente, revisión pendiente, plan activo o sin plan.

- [ ] **FE-013** Revisar el plan terminado y registrar mediciones
  Requiere **FE-010**. «¿Te has equivocado en algo?»: botón por tarea con su tiempo, editable; solo las cambiadas generan medición. Pregunta si llegó a tiempo y cuánto tarde y permite corregir el trayecto del destino. Cierra el plan en el historial.

- [ ] **FE-014** Ver y editar los tiempos en el perfil
  Requiere **FE-003**. Lista de tareas con su estimación pesimista y la diferencia con humor; editar, renombrar y borrar tareas propias.

- [ ] **FE-015** Configurar margen, preaviso y destinos en ajustes
  Requiere **FE-001**. Margen de seguridad (10 min), preaviso (10 min) y gestión de destinos frecuentes.

- [ ] **FE-016** Aplicar el tema colorido y los textos con humor
  Paleta alegre con modo oscuro del sistema y centralizar los textos de la app en un único módulo para mantener el tono.
