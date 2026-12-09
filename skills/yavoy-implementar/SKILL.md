---
name: yavoy-implementar
description: "Implementa una spec pendiente o todas las specs pendientes de un ámbito (fe, ent, spec) siguiendo la constitución: ejecuta secuencialmente con subagentes limpios, verifica criterios con typecheck y tests, pide al usuario los recorridos (dispositivo), cierra en cambios_cerrados/ y hace commit (y push si hay remoto). Use when: se invoca /yavoy-implementar o se pide ejecutar specs pendientes de un ámbito."
argument-hint: "[fe | ent | spec | ruta o ID de spec]"
user-invocable: true
disable-model-invocation: true
---

# Implementar specs pendientes de Ya Voy (`/yavoy-implementar`)

**Modelo recomendado**:
- **Chat coordinador**: `gpt-6-luna` (OpenAI) | `claude-haiku-5.5` (Claude).
- **Subagente ejecutor de cada spec**: el declarado en la cabecera `Modelo:` de la propia spec.

Flujo para ejecutar una spec pendiente concreta o recorrer secuencialmente todas las de un directorio con subagentes de contexto limpio conforme a [la constitución](../../specs/constitucion.md) y [la guía de validación](../../specs/validacion.md).

## Ámbitos y rutas

| Ámbito | Carpeta de specs pendientes | Carpeta de specs cerradas | Archivo de tareas del ámbito |
|---|---|---|---|
| `fe` | `specs/frontend/cambios_pendientes_fe/` | `specs/frontend/cambios_cerrados_fe/` | `tasks/mark/tareas_fe.md` |
| `ent` | `specs/cambios_pendientes_ent/` | `specs/cambios_cerrados_ent/` | `tasks/mark/tareas_ent.md` |
| `spec` | `specs/cambios_pendientes_spec/` | `specs/cambios_cerrados_spec/` | `tasks/mark/tareas_spec.md` |

## Procedimiento

### 1. Identificar el directorio y las specs pendientes

1. Si el usuario no indicó ámbito ni spec, pregunta con la herramienta de preguntas de opciones (`vscode_askQuestions` en VS Code, `AskUserQuestion` en Claude Code), ofreciendo `fe`, `ent` y `spec` y la respuesta libre habilitada, y espera.
2. Inspecciona **únicamente** la carpeta de pendientes de ese ámbito.
3. Si no hay ninguna spec, infórmalo y termina.
4. Si se indicó una spec concreta y hay más pendientes en el mismo directorio, pregunta si quiere **solo la indicada** o **todas de manera secuencial** limpiando historial entre una y otra. Si se invocó el ámbito completo, inicia el recorrido por la primera (o la que indique el usuario).

### 2. Comprobar sincronización y entorno

1. Si hay remoto, ejecuta `git fetch` y `git pull` en silencio; solo si hay conflictos avisa y para.
2. Comprueba que existe `YaVoy_FRONT/node_modules`; si no, ejecuta `npm install` en `YaVoy_FRONT/` (salvo que la spec sea precisamente la que crea el proyecto).
3. No hace falta levantar Metro para los criterios de tests y compilador. Si alguna spec tiene criterios `(dispositivo)`, al llegar a ellos sigue [la skill de levantar](../yavoy-levantar/SKILL.md) para que el usuario pueda hacer el recorrido.

### 3. Una spec o cadena secuencial

- **Modelo por spec**: lee la cabecera `Modelo:` y pasa al subagente la opción del proveedor activo (por defecto la ligera si la spec no la tiene y toca 1–2 archivos).
- **Una sola spec**: impleméntala en el chat actual o en un subagente `general-purpose` con el modelo de la spec, siguiendo el apartado 4.
- **Varias specs**: el chat principal es **solo coordinador** y delega cada spec en un subagente nuevo con contexto limpio:
  1. Lanza un subagente para la primera spec.
  2. Cuando la cierre y haga commit, termina.
  3. Verifica que la spec se movió a cerradas y que el árbol quedó limpio; entonces lanza otro para la siguiente.
  4. Si una spec queda bloqueada, con decisiones abiertas o con criterios `(dispositivo)` sin confirmar, **detén la cadena** e informa del estado exacto.

### 4. Instrucciones para cada spec

```markdown
Implementa y cierra la spec `<ruta_de_la_spec>` siguiendo estrictamente `specs/constitucion.md`:

1. Si hay remoto, `git fetch` y `git pull` en silencio; si hay conflictos avisa y para.
2. Lee la spec y la sección aplicable de `specs/validacion.md`. Lee `specs/mapa.md` y `specs/modelo.md` solo si la spec dice que los modifica o necesitas contrastar una discrepancia.
3. Contrasta la spec con el código. Si `mapa.md` o `modelo.md` discrepan, o falta definir un comportamiento, para y señálalo sin inventar tablas, campos ni estados.
4. Implementa solo lo que pide la spec (código y tests), con todas las ediciones antes de lanzar compilador o tests. Los hallazgos fuera de alcance se anotan en la lista de tareas del ámbito con el siguiente identificador libre.
5. Si la spec cambia el esquema de `expo-sqlite`, incluye la migración versionada y su test en el mismo cambio.
6. Si el cambio modifica el modelo o el mapa, actualiza `specs/modelo.md` o `specs/mapa.md`. Elimina documentos auxiliares temporales.
7. Desde `YaVoy_FRONT`, ejecuta `npm run typecheck; npm test` en una sola tanda.
8. Si quedan criterios `(dispositivo)`, pide al usuario el recorrido exacto de la spec (con Metro levantado según `skills/yavoy-levantar/SKILL.md`) y espera su resultado. No los des por verificados sin él.
9. Si algún criterio falla o queda bloqueado, deja la spec en pendientes, documenta el estado observado y detente.
10. Con todos los criterios verificados:
    - Añade `## Verificación` con la comprobación y el resultado observado de cada criterio.
    - Mueve la spec a su carpeta de cerradas.
    - Haz commit solo de los archivos del cambio con mensaje de una línea, en español, imperativo, sin punto final, ≤ 72 caracteres. Si hay remoto, `git pull --rebase` y `git push`.
```
