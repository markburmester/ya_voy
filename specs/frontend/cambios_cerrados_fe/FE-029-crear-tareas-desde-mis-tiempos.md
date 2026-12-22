# FE-029 — Crear tareas desde Mis tiempos

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Hoy una tarea nueva solo se crea en el paso de tareas del asistente («+ Crear tarea» en `src/app/plan/tareas.tsx`, función `crearYAnadir`). En Mis tiempos (`src/app/perfil.tsx`, FE-014) solo se pueden editar y borrar las que ya existen, y el texto de lista vacía manda al asistente.
- **Petición de la usuaria (2026-12-22):** en Mis tiempos se debe poder crear una tarea.
- **Decisión de la usuaria (2026-12-22):** el botón «+ Crear tarea» va al final de la lista, como en el paso de tareas del asistente, y el formulario aparece en ese mismo sitio.
- El alta reutiliza lo que ya existe: la validación `validarEdicion` (`src/calculo/perfil.ts`), el repositorio `repo.tareas.crear({ nombre, estimacionMin })` y los componentes `CampoTexto` y `CampoMinutos`. Como en el asistente, se permiten nombres repetidos.
- **No se crean ni modifican tablas, columnas, claves de ajustes ni notificaciones programadas.** La tarea se guarda en la tabla de tareas existente con `repo.tareas.crear`, igual que desde el asistente.

## Comportamiento

### Archivos

- `YaVoy_FRONT/src/app/perfil.tsx`:
  - Debajo de la lista de tareas (y del mensaje de lista vacía, si lo hay), un `Boton` de variante `texto` con «+ Crear tarea» (`textos.asistente.tareasCrear`, igual que en el asistente).
  - Al pulsarlo se cierra la edición abierta, si la hay (`cerrarEdicion`), y en su sitio aparece una `Tarjeta` de tono `marcada` con:
    - el título «Nueva tarea» (`textos.asistente.tareasNuevaTitulo`);
    - `CampoTexto` «Nombre» y `CampoMinutos` «Estimación inicial», con los mismos textos de error que la edición (`textos.perfil.errorNombre` y `textos.perfil.errorMinutos` con `interpolar` de mínimo y máximo);
    - «Cancelar» (`textos.general.cancelar`, variante `contorno`) y «Guardar» (`textos.general.guardar`, primario) lado a lado, como en la edición.
  - Abrir la edición de una tarea (`abrirEdicion`) cierra el formulario de alta: nunca hay dos formularios abiertos.
  - «Guardar» valida con `validarEdicion(nombre, minutos)`. Si falla, marca el campo erróneo y no guarda. Si pasa, llama a `repo.tareas.crear({ nombre, estimacionMin })`, recarga la lista con `recargar()`, cierra el formulario y vacía sus campos. Mientras guarda, «Guardar» queda deshabilitado (`guardando`).
  - Si `crear` falla, se muestra `textos.perfil.errorGuardar` en el `Mensaje` de aviso existente, el formulario sigue abierto con lo escrito y se registra el error con `console.error`.
  - «Cancelar» cierra el formulario, vacía los campos y quita los errores.
- `YaVoy_FRONT/src/tema/textos.ts`: `perfil.vacio` pasa a «Aún no tienes tareas. Crea la primera con «+ Crear tarea».».
- `specs/mapa.md`: en la fila de `src/app/`, en la descripción de Mis tiempos (`perfil.tsx`), añadir que también permite crear tareas con «+ Crear tarea» al final de la lista (FE-029).

### Lo que no cambia

- La edición y el borrado de tareas de FE-014.
- El alta del asistente (`crearYAnadir` en `src/app/plan/tareas.tsx`).
- `validarEdicion`, el repositorio y el esquema.

## Criterios

1. **Compilador, tests y lint.** `npm run typecheck`, `npm test` y `npm run lint` desde `YaVoy_FRONT` pasan. (Compilador y tests.)
2. **Crear una tarea.** (dispositivo) Con `npx expo start --web`, en una sola pestaña de un origen limpio (por ejemplo `http://127.0.0.6:8081`, FE-023), tras el onboarding: en Mis tiempos pulsar «+ Crear tarea», escribir «Planchar» y 12 minutos y pulsar «Guardar». El formulario se cierra y en la lista aparece «Planchar» con «12 min». Al recargar la página sigue ahí, y en el paso de tareas del asistente aparece entre las que se pueden añadir. La consola no registra errores. (Navegador.)
3. **Validación.** (dispositivo) En el mismo origen, «Guardar» con el nombre vacío marca «Escribe un nombre» y no crea nada; con 0 minutos marca el error de minutos y no crea nada. (Navegador.)
4. **Un solo formulario.** (dispositivo) Con el formulario de alta abierto, pulsar «Editar» en una tarea cierra el alta y abre la edición; y al revés. «Cancelar» en el alta lo cierra sin crear nada. (Navegador.)

Limitación conocida: en web `repo.tareas.crear` no falla en condiciones normales, así que el mensaje de error al guardar no se puede provocar. Se anota en «Verificación» y no impide cerrar.

## Fuera

- Reordenar tareas en Mis tiempos.
- Restaurar tareas borradas.

## Verificación

Fecha: 2026-12-22.

1. **Compilador, tests y lint.** Observado: `npm run typecheck` y `npm run lint` terminan sin errores; `npm test` pasa 34 suites y 382 tests.
2. **Crear una tarea.** Observado con `npx expo start --web` en `http://127.0.0.6:8081`, en una sola pestaña, tras completar el onboarding. En Mis tiempos, «+ Crear tarea», «Planchar» y 12 minutos, y «Guardar»: el formulario se cierra y aparece «Planchar» con «12 min» al final de la lista. Tras recargar la página sigue ahí. En `/plan/tareas` aparece el botón «Añadir Planchar». La consola no registra errores.
3. **Validación.** Observado en el mismo origen: «Guardar» con el formulario vacío marca «Escribe un nombre»; con «Planchar» y 0 minutos marca «Escribe minutos enteros, de 1 a 180». En los dos casos la lista sigue con 6 tareas.
4. **Un solo formulario.** Observado: con el alta abierta, «Editar» en «Planchar» cierra el alta («Nueva tarea» desaparece) y abre la edición con «Borrar»; con la edición abierta, «+ Crear tarea» la cierra y abre el alta. «Cancelar» cierra el alta y la lista sigue con 7 tareas.

Limitación: en web `repo.tareas.crear` no falla, así que el mensaje `textos.perfil.errorGuardar` al crear no se ha podido provocar.
