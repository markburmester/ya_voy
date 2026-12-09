---
name: yavoy-reordenar-tareas
description: "Reordena las listas de tareas (tasks/mark/tareas_fe.md, tareas_ent.md y tareas_spec.md), resuelve dependencias contra specs cerradas y casillas [x], y opcionalmente (solo con el parámetro completadas) revisa en el código si hay tareas sin spec que ya estén implementadas para quitarlas; commit al final (y push si hay remoto). Use when: se invoca /yavoy-reordenar-tareas o se pide limpiar tareas hechas, resolver dependencias o reordenar las listas."
argument-hint: "[fe | ent | spec | all] [completadas]"
user-invocable: true
disable-model-invocation: true
---

# Reordenar tareas por prioridad y dependencias (`/yavoy-reordenar-tareas`)

**Modelo recomendado**: `gpt-6.1-sol` (OpenAI) | `claude-sonnet-5.5` (Claude) *(o `gpt-6-luna` | `claude-haiku-5.5` sin el parámetro `completadas`)*.

Revisa las listas de `tasks/mark/`, quita lo hecho, resuelve las dependencias (`Requiere **XX-NNN**`) y deja cada lista ordenada por su prioridad real conforme a [la constitución](../../specs/constitucion.md).

## Parámetros

| Parámetro | Valores | Por defecto | Efecto |
|---|---|---|---|
| `ambito` | `fe`, `ent`, `spec`, `all` | `all` | Qué listas se procesan. |
| `revisar_completadas` | `completadas` | **Desactivado** | Si se activa, comprueba además en `YaVoy_FRONT/` qué tareas `- [ ]` sin spec ya están implementadas para quitarlas. |

## Ámbitos y rutas

| Ámbito | Archivo de tareas | Specs pendientes | Specs cerradas |
|---|---|---|---|
| `fe` | `tasks/mark/tareas_fe.md` | `specs/frontend/cambios_pendientes_fe/` | `specs/frontend/cambios_cerrados_fe/` |
| `ent` | `tasks/mark/tareas_ent.md` | `specs/cambios_pendientes_ent/` | `specs/cambios_cerrados_ent/` |
| `spec` | `tasks/mark/tareas_spec.md` | `specs/cambios_pendientes_spec/` | `specs/cambios_cerrados_spec/` |

## Procedimiento

### 1. Sincronizar

Si hay remoto, `git fetch` y `git pull` en silencio. Si hay conflictos, avisa y para.

### 2. Detectar tareas hechas

1. **`- [x]`** *(siempre)*: se borran de la lista.
2. **Con spec cerrada** *(siempre, para las entradas y sus dependencias)*: busca el identificador en la carpeta de cerradas. Si encuentras una spec suelta fuera de su carpeta con «Verificación» completa y lo descrito está en el código, muévela (`git mv`) a su carpeta de cerradas con el prefijo en mayúsculas, sin alterar su contenido.
3. **Hechas en código sin spec** *(solo con `completadas`)*: marca una tarea como hecha únicamente con evidencia inequívoca en `YaVoy_FRONT/` de que lo pedido ya está implementado por completo. Si hay duda o está a medias, no la borres.
4. Quita de las listas las tareas detectadas. No toques el contador de la cabecera.

### 3. Actualizar dependencias resueltas

Para cada entrada con `Requiere **XX-NNN**`:

1. Si la dependencia está hecha, quita el bloqueo o indica `(**XX-NNN**, cerrada)` y resume en una frase qué falta.
2. Si depende de varias y solo algunas están hechas, conserva solo las pendientes.

### 4. Ordenar

De arriba abajo, conservando el orden relativo dentro de cada nivel:

- **Nivel 1 — Errores y funcionalidades desbloqueadas**: lo que se puede hacer ya, incluidas las tareas cuyo bloqueo se resolvió en el paso 3. Dentro de la v1, respeta el orden de dependencias de `tasks/mark/plan_v1.md`.
- **Nivel 2 — Pruebas, limpieza y mantenimiento** no bloqueados.
- **Nivel 3 — Refactorizaciones oportunistas y *nice to have*.**
- **Nivel 4 — Bloqueadas**: con dependencias aún pendientes. Una tarea nunca va antes que su prerrequisito.

### 5. Si no hay nada que cambiar

Informa de que las listas ya están limpias y en orden, sin tocar archivos ni hacer commit.

### 6. Commit

1. Añade solo los archivos tocados.
2. Commit con el formato del repositorio (una línea, español, imperativo, sin punto final, ≤ 72 caracteres).
3. Si hay remoto, `git pull --rebase` en silencio (si hay conflictos, avisa y para) y `git push`.

### 7. Confirmar

Resume qué tareas se eliminaron y por qué (`[x]`, spec cerrada o código), qué specs sueltas se cerraron, qué dependencias se resolvieron, qué reordenaciones se aplicaron y el hash del commit.
