---
name: yavoy-idea
description: "Registra una idea de funcionalidad futura en ideas/ideas_a_futuro.md, sin asignar ID ni crear tareas. Use when: se invoca /yavoy-idea o se pide apuntar una idea para más adelante."
argument-hint: "<descripción de la funcionalidad>"
user-invocable: true
disable-model-invocation: true
---

# Apuntar una funcionalidad futura (`/yavoy-idea`)

**Modelo recomendado**: `gpt-6-luna` (OpenAI) | `claude-haiku-5.5` (Claude).

Guarda ideas no priorizadas en [ideas_a_futuro.md](../../ideas/ideas_a_futuro.md). No son tareas: no llevan identificador ni van a `tasks/`. Para convertirlas en tareas se usa `/yavoy-tarea`.

## Procedimiento

1. Si no llega descripción por parámetro, pregunta con la herramienta de preguntas de opciones (`vscode_askQuestions` en VS Code, `AskUserQuestion` en Claude Code, con respuesta libre habilitada) qué funcionalidad quiere apuntar y espera.
2. Consulta `specs/mapa.md` y el código de `YaVoy_FRONT/` solo lo justo para nombrar archivos, pantallas o módulos afectados. Lee `ideas/ideas_a_futuro.md`, `tasks/` y `tasks/mark/plan_v1.md` para no duplicar una entrada ya existente.
3. Añade al final de `ideas/ideas_a_futuro.md` (créalo con su cabecera si no existe):
   - `- [ ] <Título breve e imperativo>`
   - En la línea siguiente, sangrada con dos espacios, 1–4 frases de contexto: qué falta hoy, archivos afectados, límites conocidos y alternativas. Si la idea rompe el principio de «todo en local», dilo.
4. No edites `tasks/`, no asignes `FE-XXX` / `ENT-XXX` / `SPEC-XXX` ni toques contadores.
5. Responde en una línea indicando la entrada añadida.
