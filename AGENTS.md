Al generar un mensaje de commit: una sola línea, en español, imperativo, sin punto final, máximo 72 caracteres. Di el resultado, no la lista de archivos.

## Trabajo en este repositorio

- Antes de implementar, lee [la constitución](specs/constitucion.md). Es la fuente de las reglas de trabajo; no mantengas otra copia de ellas.
- Consulta [el mapa](specs/mapa.md) para localizar los módulos y [el modelo](specs/modelo.md) para los datos e invariantes. Si discrepan del código afectado, para y señala la discrepancia.
- Antes de crear una spec, ejecuta `git fetch` y `git pull` en silencio (si hay remoto) y busca la spec del encargo en `specs/frontend/cambios_pendientes_fe/`, `specs/cambios_pendientes_ent/`, `specs/cambios_pendientes_spec/` y cambios cerrados ([frontend](specs/frontend/cambios_cerrados_fe/), `specs/cambios_cerrados_ent/`, `specs/cambios_cerrados_spec/`); si ya existe una spec con ese identificador, para y avisa sin crear otra. El nombre del archivo de cada spec debe llevar el identificador de su tarea (`FE-XXX-...md`, `ENT-XXX-...md` o `SPEC-XXX-...md`). Sigue el ciclo definido en la constitución.
- Registra los hallazgos fuera de alcance según el destino y la asignación de identificadores definidos en [la constitución](specs/constitucion.md), sin incorporarlos al cambio.
- Usa [la guía de validación](specs/validacion.md) para elegir comprobaciones y registrar evidencia de los criterios. No presentes un resultado esperado como observado.
- Las skills compartidas viven en `skills/<nombre>/SKILL.md` y no se instalan ni se registran en ninguna herramienta. Antes de empezar cualquier encargo, revisa la `description` de cada `skills/*/SKILL.md`; si una encaja con lo que se pide, aunque no se nombre la skill, lee su `SKILL.md` y sigue sus pasos.
