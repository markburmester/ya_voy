# Futuras funcionalidades

Ideas aún sin priorizar ni asignar a `tasks/`. Cada entrada: `- [ ] <Título>` y, debajo y sangrada con dos espacios, el contexto (archivos afectados, qué falta, dependencias). Para convertir una idea en tarea, usa `/yavoy-tarea`.

- [ ] Exportar e importar el perfil como copia de seguridad
  Un JSON con tareas, mediciones, destinos y ajustes, para no perder el perfil al cambiar de móvil. Sigue siendo local: el archivo lo guarda o comparte el usuario.

- [ ] Guardar rutinas de tareas por tipo de plan
  «Salir a cenar», «Ir a trabajar», «Gimnasio» con sus tareas ya marcadas y ordenadas, para no elegirlas cada vez.

- [ ] Permitir planes de otros días y varios planes a la vez
  La v1 solo admite un plan activo para hoy. Requiere gestionar avisos de varios planes sin solaparse.

- [ ] Admitir tareas en paralelo
  Por ejemplo, que se seque el pelo mientras desayuna. Cambia el cálculo del horario (hoy todo es secuencial).

- [ ] Mostrar el historial de planes y la puntualidad
  Los planes ya se guardan en la v1; falta una pantalla con si llegó a tiempo y cuánto tarde.

- [ ] Avisar del retraso y proponer quitar tareas cuando ya es tarde
  Si la hora de empezar ya pasó, mostrar cuántos minutos se llegará tarde y proponer tareas a quitar hasta cuadrar. Pendiente decidir el criterio de elección (mínimo de tareas, las más largas, las últimas, o tareas prescindibles, que exigiría un campo nuevo). Antes era FE-004. Se apoya en `calcularHorario` (FE-002) y en el horario de FE-009.

- [ ] Calcular el trayecto con mapas
  Rompe el principio de «todo en local»: necesitaría red y un servicio externo. Decidir antes si compensa.
