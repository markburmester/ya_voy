# FE-030 — «En casa» como opción fija del destino

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Hoy el paso «¿A dónde vas?» (`src/app/plan/destino.tsx`, FE-007) tiene un botón «Sin trayecto» que busca o crea un destino «En casa» con trayecto 0 y colchón 0 (`buscarDestinoEnCasa` y `DESTINO_EN_CASA` en `src/calculo/pasoDestino.ts`). Una vez creado, «En casa» sale en la lista de destinos frecuentes y la opción queda duplicada: está en la lista y en el botón.
- **Petición de la usuaria (2026-12-22):** un plan en casa no debe guardarse como destino frecuente.
- **Decisiones de la usuaria (2026-12-22):**
  - Se mantiene el destino interno «En casa» en la base y se oculta de las listas de destinos frecuentes, en vez de permitir planes sin destino (eso obligaría a cambiar el esquema).
  - Desaparece el botón «Sin trayecto». «En casa» es siempre la primera opción de la lista del paso de destino, exista o no todavía en la base.
  - También se oculta en Ajustes › Destinos, de modo que no se puede editar ni borrar desde la interfaz.
  - En la revisión de un plan en casa no se pregunta el trayecto: «En casa» se queda siempre en 0 y 0.
  - Si no hay destinos propios, el paso de destino muestra la lista (con «En casa» y «+ Añadir destino»), no el formulario de alta.
- `planes.destino_id` sigue siendo obligatorio y apunta a `destinos`. Por eso «En casa» se sigue creando con `repo.destinos.crear(DESTINO_EN_CASA)` la primera vez que se usa; solo cambia dónde se ve.
- El filtro vive en una función pura de `src/calculo/pasoDestino.ts`, con tests, y las pantallas solo la llaman.
- **No se crean ni modifican tablas, columnas, claves de ajustes ni notificaciones programadas.**

## Comportamiento

### Archivos

- `YaVoy_FRONT/src/calculo/pasoDestino.ts`: nueva función pura

  ```ts
  export function quitarDestinoEnCasa(destinos: Destino[]): Destino[]
  ```

  Devuelve la lista sin el destino que devolvería `buscarDestinoEnCasa(destinos)`, en el mismo orden. Si no hay ninguno, devuelve una lista con los mismos elementos. Solo quita ese destino: otro «En casa» con valores distintos de 0 y 0, o un segundo «En casa» con 0 y 0, se queda en la lista. `buscarDestinoEnCasa` y `DESTINO_EN_CASA` no cambian.

- `YaVoy_FRONT/src/app/plan/destino.tsx`:
  - Al cargar, guarda el destino «En casa» si existe (`buscarDestinoEnCasa(lista)`) y la lista de los demás (`quitarDestinoEnCasa(lista)`).
  - La elección pasa a admitir «En casa» aunque aún no exista en la base (por ejemplo, `type Eleccion = number | 'casa' | null`). Si `borrador.destinoId` es el `id` del «En casa» existente, se inicia en `'casa'`; si es el de otro destino de la lista, en ese `id`; si no, `null`.
  - La lista de la vista `'lista'` muestra, en este orden:
    1. una `Opcion` «En casa» (`textos.asistente.destinoEnCasa`) con el detalle «Sin trayecto» (`textos.asistente.destinoEnCasaDetalle`), marcada cuando la elección es `'casa'`;
    2. los demás destinos con su `Opcion` de siempre;
    3. el botón «+ Añadir destino».
  - «Siguiente», con la elección `'casa'`, hace lo que hoy hace `sinTrayecto`: lista los destinos, reutiliza el «En casa» existente o lo crea con `repo.destinos.crear(DESTINO_EN_CASA)`, y llama a `irAlSiguiente` con su `id`. Mientras tanto queda `ocupado`; si falla, muestra `t.destinoErrorGuardar` y registra el error con `console.error`. Con un `id` de destino, «Siguiente» se comporta como hoy.
  - La vista inicial es siempre `'lista'`, también si no hay destinos propios. El formulario de alta se abre solo con «+ Añadir destino» y siempre muestra «Cancelar». Se quita el párrafo `t.destinoVacio` del formulario.
  - Se quitan el botón «Sin trayecto», su texto de ayuda y la función `sinTrayecto`.
  - Las demás pantallas que pasan por `irAlSiguiente` («Guardar y elegir») guardan en el estado la lista sin «En casa».
- `YaVoy_FRONT/src/app/ajustes/index.tsx`: la lista de destinos (carga al recuperar el foco y recarga tras archivar) se filtra con `quitarDestinoEnCasa`. Si solo existe «En casa», se ve el mensaje de lista vacía.
- `YaVoy_FRONT/src/app/revision.tsx`: si `buscarDestinoEnCasa([destino])` no es `null`, no se muestra la `Tarjeta` del trayecto. El estado `trayecto` se queda con el valor cargado (`"0"`), así que `armarCierreRevision` recibe el mismo trayecto actual y nuevo y no corrige el destino.
- `YaVoy_FRONT/src/tema/textos.ts`, en `asistente`: se añaden `destinoEnCasa: "En casa"` y `destinoEnCasaDetalle: "Sin trayecto"`; se quitan `destinoO`, `destinoSinTrayecto`, `destinoSinTrayectoAyuda` y `destinoVacio` si ya no los usa nadie.
- `specs/mapa.md`: en la fila de `src/app/plan/`, la descripción de `destino.tsx` pasa a «lista de destinos frecuentes con «En casa» siempre primero (se crea con 0 y 0 la primera vez que se elige), una elección, y «Añadir destino» con el formulario de alta dentro de la misma pantalla (FE-030)». En la de Ajustes y en la de revisión, anotar que «En casa» no se lista y que su revisión no pregunta el trayecto (FE-030).
- `specs/modelo.md`: en las reglas, añadir que «En casa» (nombre «En casa» sin distinguir mayúsculas ni espacios alrededor, trayecto 0 y colchón 0; `buscarDestinoEnCasa`) es un destino interno: se crea la primera vez que se elige, no aparece en las listas de destinos de la interfaz (`quitarDestinoEnCasa`) y la revisión no corrige su trayecto (FE-030).

### Lo que no cambia

- El esquema y el repositorio: `destinos.listar` sigue devolviendo «En casa»; el filtro es de las pantallas.
- El alta y la edición de destinos propios, y `validarDestino`.
- El cálculo del horario con un destino de 0 y 0.
- Los planes ya guardados con «En casa».

## Criterios

1. **Compilador, tests y lint.** `npm run typecheck`, `npm test` y `npm run lint` desde `YaVoy_FRONT` pasan. (Compilador y tests.)
2. **`quitarDestinoEnCasa`.** Tests en `__tests__/calculo/pasoDestino.test.ts`: quita «En casa» con 0 y 0 y conserva el orden del resto; con la lista vacía devuelve una lista vacía; conserva «En casa» con trayecto o colchón distintos de 0; si hay dos «En casa» con 0 y 0, solo quita el que devuelve `buscarDestinoEnCasa`. (Tests.)
3. **Primera vez.** (dispositivo) Con `npx expo start --web`, en una sola pestaña de un origen limpio (FE-023), tras el onboarding y sin destinos propios: en «¿A dónde vas?» se ve la lista con «En casa» (detalle «Sin trayecto») y «+ Añadir destino», no el formulario. No hay botón «Sin trayecto» ni la «o». Elegir «En casa» y pulsar «Siguiente» lleva al paso de tareas. (Navegador.)
4. **Sin duplicado.** (dispositivo) En el mismo origen, tras confirmar un plan en casa, cancelarlo y empezar otro: en «¿A dónde vas?» «En casa» aparece una sola vez, la primera, y en Ajustes › Destinos no aparece. Tras crear «Gimnasio», la lista del paso de destino es «En casa» y «Gimnasio», en ese orden. (Navegador.)
5. **Editar un plan en casa.** (dispositivo) Con un plan en casa activo, «Editar» y «Siguiente» en la hora: en «¿A dónde vas?» «En casa» sale marcada. (Navegador.)
6. **Revisión en casa.** (dispositivo) En la revisión de un plan en casa no aparece el campo del trayecto, y al terminar el destino «En casa» sigue con 0 y 0 (el siguiente plan lo sigue mostrando una sola vez, primero). (Navegador.)

Limitación conocida: en web la creación de «En casa» no falla en condiciones normales, así que el mensaje de error al guardar no se puede provocar. Se anota en «Verificación» y no impide cerrar.

## Fuera

- Permitir planes sin destino (`planes.destino_id` opcional) y la migración que supondría.
- Impedir que la usuaria cree a mano en Ajustes un destino «En casa» con 0 y 0, o editarlo entrando por URL en `/ajustes/destino?id=N`; si lo hace, pasa a ser el «En casa» interno.
- Los cambios de estilo de `Opcion` y de los botones.

## Verificación

Fecha: 2026-12-22.

1. **Compilador, tests y lint.** Observado: `npm run typecheck` y `npm run lint` terminan sin errores; `npm test` pasa 35 suites y 390 tests.
2. **`quitarDestinoEnCasa`.** Observado: los cuatro tests nuevos de `__tests__/calculo/pasoDestino.test.ts` (quita «En casa» y conserva el orden, lista vacía, conserva «En casa» con valores distintos de 0, con dos «En casa» solo quita el primero) pasan.
3. a 6. **Recorridos en el navegador.** Comprobados por la usuaria en la app web el 2026-12-22, que pidió no repetir las pruebas («ya lo he comprobado yo»). No hay detalle propio de cada recorrido: la evidencia es su confirmación.

Limitación: en web la creación de «En casa» no falla, así que el mensaje `t.destinoErrorGuardar` al elegirla no se ha podido provocar.
