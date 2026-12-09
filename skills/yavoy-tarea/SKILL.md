---
name: yavoy-tarea
description: "Toma una tarea o encargo por parámetro, la analiza frente al mapa, el modelo y el plan de la v1, la divide en tareas atómicas de app (FE), entorno (ENT) o documentación (SPEC) y las guarda con identificador y prioridad en tasks/mark/tareas_<ámbito>.md. Use when: se invoca /yavoy-tarea o se pide desglosar una tarea en subtareas y guardarlas en las listas."
argument-hint: "<descripción de la tarea>"
user-invocable: true
disable-model-invocation: true
---

# Desglosar una tarea en subtareas (`/yavoy-tarea`)

**Modelo recomendado**: `gpt-6.1-sol` (OpenAI) | `claude-sonnet-5.5` (Claude).

Flujo para tomar un encargo, analizar su alcance en `YaVoy_FRONT/` conforme a [la constitución](../../specs/constitucion.md), [el mapa](../../specs/mapa.md), [el modelo](../../specs/modelo.md) y [el plan de la v1](../../tasks/mark/plan_v1.md), dividirlo en subtareas atómicas y guardarlas en la lista de su ámbito.

## Archivos de destino

| Ámbito | Lista de tareas (con ID y prioridad) | Prefijo de ID |
|---|---|---|
| App (`fe`) | `tasks/mark/tareas_fe.md` | `FE-XXX` |
| Entorno (`ent`) | `tasks/mark/tareas_ent.md` | `ENT-XXX` |
| Documentación (`spec`) | `tasks/mark/tareas_spec.md` | `SPEC-XXX` |

## Procedimiento

### 1. Obtener la tarea de entrada

Si el usuario invocó `/yavoy-tarea` sin descripción, pregunta con la herramienta de preguntas de opciones (`vscode_askQuestions` en VS Code, `AskUserQuestion` en Claude Code, con respuesta libre habilitada) cuál es la tarea y espera.

### 2. Analizar el alcance y dividir

1. Consulta `specs/mapa.md`, `specs/modelo.md`, `tasks/mark/plan_v1.md` y los archivos relevantes de `YaVoy_FRONT/` para identificar pantallas, módulos de lógica, tablas locales o notificaciones implicados, y revisa las tres listas de `tasks/mark/` para no duplicar tareas.
2. Divide la tarea en subtareas concretas y **atómicas**:
   - **Regla de atomicidad obligatoria**: cada subtarea debe poder especificarse e implementarse con un modelo ligero (`gpt-6-luna` | `claude-haiku-5.5`). Si un bloque toca más de 2–3 archivos de producción o mezcla lógica (cálculo, persistencia, notificaciones) con la creación o integración de pantallas nuevas, **es obligatorio subdividirlo** en subtareas encadenadas (por ejemplo, una primera para la función pura o el repositorio + tests y una segunda `Requiere **FE-XXX**` para la pantalla).
   - **Título breve e imperativo** en la primera línea.
   - **Contexto conciso debajo** (1–3 frases) que nombre los archivos, pantallas o funciones afectados y qué falta hoy (sin redactar todavía una spec).
   - Si una subtarea depende de otra, indícalo (`Requiere **FE-XXX**` / `Requiere **ENT-XXX**`).
3. Si la tarea propone algo que no sea local (red, cuentas, servicios externos), señálalo al presentar el desglose: la constitución exige decidirlo en una spec.

### 3. Presentar la propuesta

Muestra en el chat las subtareas agrupadas por ámbito. Si el ámbito de alguna no es evidente, pregúntalo con la herramienta de preguntas de opciones antes de escribir.

### 4. Guardar las subtareas

1. Lee la cabecera del archivo de destino para ver el contador (`Una tarea nueva toma el siguiente libre de su prefijo, y ese número sube aquí: FE-XXX`).
2. Asigna a cada subtarea el identificador correlativo e **incrementa el contador de la cabecera** hasta dejar indicado el siguiente número libre.
3. **No las pegues al principio ni al final sin evaluar el orden**: lee la lista de arriba abajo (la primera es la más urgente) e inserta cada tarea (`- [ ] **ID** <Título>` + descripción sangrada con dos espacios) en su sitio:
   - Errores funcionales y lo que bloquea el uso diario de la app van arriba.
   - Funcionalidades de la v1 siguen el orden de dependencias de `plan_v1.md`.
   - Limpiezas, refactors y *nice to have* van más abajo.
   - Una tarea con `Requiere **XX-NNN**` nunca va antes que su prerrequisito.
4. Enlaza las dependencias con los identificadores definitivos.

### 5. Confirmar el resultado

Responde de forma concisa indicando qué entradas se han añadido, en qué archivos, qué identificadores se asignaron y cuál quedó como siguiente número libre en cada cabecera.
