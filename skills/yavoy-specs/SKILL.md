---
name: yavoy-specs
description: "Pregunta qué tareas especificar (fe, ent, spec o IDs concretos) y abre hasta 5 chats limpios con el identificador y nombre de las primeras tareas elegibles para comenzar a especificarlas según la constitución. Use when: se invoca /yavoy-specs o se pide abrir chats limpios en lote para especificar tareas pendientes."
argument-hint: "[fe | ent | spec | IDs de tareas]"
user-invocable: true
disable-model-invocation: true
---

# Especificar tareas de Ya Voy en chats limpios (`/yavoy-specs`)

**Modelo recomendado**:
- **Chat coordinador (`/yavoy-specs`)**: `gpt-6-luna` (OpenAI) | `claude-haiku-5.5` (Claude).
- **Chats de redacción de spec**: `gpt-6.1-sol` (OpenAI) | `claude-sonnet-5.5` (Claude).

Flujo para seleccionar tareas sin spec de `tasks/mark/` y abrir hasta 5 chats limpios, cada uno nombrado con el identificador y título de su tarea e iniciado para redactar su spec conforme a [la constitución](../../specs/constitucion.md).

## Ámbitos y rutas

| Ámbito | Archivo de tareas | Carpeta de specs pendientes | Carpeta de specs cerradas | Prefijo |
|---|---|---|---|---|
| `fe` | `tasks/mark/tareas_fe.md` | `specs/frontend/cambios_pendientes_fe/` | `specs/frontend/cambios_cerrados_fe/` | `FE-` |
| `ent` | `tasks/mark/tareas_ent.md` | `specs/cambios_pendientes_ent/` | `specs/cambios_cerrados_ent/` | `ENT-` |
| `spec` | `tasks/mark/tareas_spec.md` | `specs/cambios_pendientes_spec/` | `specs/cambios_cerrados_spec/` | `SPEC-` |

## Procedimiento

### 1. Preguntar qué tareas especificar

Si el usuario no indicó el ámbito ni los identificadores, pregunta con la herramienta de preguntas de opciones (`vscode_askQuestions` en VS Code, `AskUserQuestion` en Claude Code), ofreciendo `fe`, `ent` y `spec` como opciones y la respuesta libre habilitada para identificadores concretos (por ejemplo `FE-002, FE-003`), y espera.

### 2. Seleccionar hasta las 5 primeras tareas elegibles

1. Ejecuta `git fetch` y `git pull` en silencio si hay remoto; solo si hay conflictos avisa y para.
2. Lee el archivo de tareas del ámbito y lista los archivos de sus carpetas de specs pendientes y cerradas.
3. Recorre las tareas sin marcar (`- [ ] **ID** Título`) en el orden en que aparecen.
4. Descarta las que:
   - Ya tengan spec con su identificador en pendientes o cerradas (si el usuario pidió ese identificador, avisa de que existe e indica la ruta).
   - Declaren `Requiere **XX-NNN**` cuya spec no esté ya cerrada (salvo que el usuario haya pedido ese identificador expresamente).
5. Toma las **primeras 5 tareas elegibles** (o todas si hay menos).

### 3. Abrir los chats limpios

Obtén el enlace del chat coordinador actual (`get_current_session` en VS Code; en Claude Code, el id de la sesión actual) como `<enlace_coordinador>`.

Para cada tarea seleccionada, en orden, abre un chat nuevo (`create_session` en VS Code; `start_session` en Claude Code, con contexto `fresh` y sin worktree nuevo) con:

- Título: `<ID> <Título de la tarea>`.
- Modelo: `gpt-6.1-sol` o `claude-sonnet-5.5` según el proveedor (o el que indique el usuario).
- Encargo:

```markdown
Vamos a especificar la tarea **<ID> — <Título>**.

Descripción en `<ruta de tasks/mark/tareas_ámbito.md>`:
> <Descripción literal de la tarea>

Chat coordinador de este lote: `<enlace_coordinador>`

Sigue estrictamente `specs/constitucion.md` para redactar la spec:
1. Ejecuta `git fetch` y `git pull` en silencio si hay remoto; solo si hay conflictos avisa y para. Comprueba que no exista ya un archivo para `<ID>` en `<carpeta de specs pendientes>` ni en `<carpeta de specs cerradas>`; si existe, avisa al usuario y al coordinador con la ruta y para.
2. Lee `specs/constitucion.md`, `specs/mapa.md`, `specs/modelo.md`, `specs/validacion.md` y `tasks/mark/plan_v1.md`, e inspecciona el código afectado. Si `mapa.md` o `modelo.md` discrepan del código, para y señálalo.
3. Si el código y `plan_v1.md` no cierran alguna decisión de comportamiento, haz las preguntas **una cada vez** con la herramienta de preguntas de opciones, con las alternativas como opciones y respuesta libre habilitada. Antes de esperar la respuesta, avisa al coordinador: «Pregunta pendiente en <ID> <Título>: <la pregunta en una frase>».
4. Con todas las decisiones cerradas, escribe la spec en `<carpeta de specs pendientes>/<ID>-<slug>.md` con:
   - Título `# <ID> — <Título>` y debajo la cabecera `Modelo:` según la constitución.
   - Explicación y base teórica (bullets para un junior).
   - Comportamiento (archivos, firmas exactas, consumidores y lo que no cambia).
   - Criterios comprobables con tests y compilador; los que dependan del Android se marcan `(dispositivo)` con su recorrido corto.
   - Fuera.
   Retira la tarea de `<ruta de tasks/mark/tareas_ámbito.md>`. No implementes. Haz commit (y push si hay remoto) de la spec y del cambio de tareas según la constitución, manteniendo la spec en pendientes. Avisa al coordinador: «Spec completada en <ID> <Título>: `<ruta>`» o, si la publicación quedó bloqueada, dilo.
```

### 4. Resumen y avisos

- Muestra la lista de tareas lanzadas con el enlace de cada chat.
- Si alguna tarea se saltó por tener spec o depender de otra pendiente, indícalo en una línea.
- Cuando un chat avise de una pregunta o de que terminó, díselo al usuario en una línea con el enlace del chat.
