# FE-025 — Que atrás tras confirmar no vuelva al asistente

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Hallazgo de FE-009. Tras «Confirmar» se hace `router.replace('/')`, que solo sustituye la pantalla del resultado. El `Stack` de `plan/` sigue montado debajo del inicio, así que el botón atrás (el del navegador o el de Android) devuelve a `/plan/tareas`, con el borrador ya vacío o inconsistente.
- La pila es: `Stack` raíz (`src/app/_layout.tsx`) con `index` y la ruta `plan`, y dentro de `plan` otro `Stack` (`src/app/plan/_layout.tsx`) con las cuatro pantallas del asistente dentro de `BorradorProveedor`. El asistente es un `Stack` anidado, no un grupo.
- `router.dismissAll()` (Expo Router 58, acción `POP_TO_TOP`) saca de la pila raíz todo lo que hay encima de su primera pantalla: desmonta `plan/` entero con sus cuatro pasos y el borrador. Si el asistente se abrió sin inicio debajo (recarga en `/plan/hora`), `dismissAll` no tiene a dónde volver; por eso se llama también a `replace('/')`, que deja el inicio como única pantalla.
- Con el inicio como única pantalla de la pila, el botón atrás de Android lo trata el sistema por defecto: sale de la app. No se añade ningún manejador propio.
- Solo cambia la navegación tras confirmar. **No se crean ni modifican tablas, columnas, claves de ajustes ni notificaciones programadas.**
- FE-011 cambiará el destino tras «Confirmar» a la pantalla del plan activo. Debe conservar esta limpieza (`dismissAll()` y después `replace(<destino>)`).

## Comportamiento

### Archivos

- `YaVoy_FRONT/src/app/plan/resultado.tsx`: en `confirmar()`, sustituir la última línea.

```ts
// antes
router.replace('/');
// después
router.dismissAll();
router.replace('/');
```

- Se mantiene el comentario provisional que ya hay sobre el destino (FE-010 y FE-011), pues sigue siendo cierto. No se añade otro.
- `YaVoy_FRONT/src/app/plan/resultado.tsx`: `volver()` (el botón «Atrás» del paso 4) no cambia.
- `specs/mapa.md`: en la fila `src/app/plan/`, donde dice que «Confirmar» llama a `planes.crear` y va a `/`, añadir que antes limpia el historial del asistente con `dismissAll()`.

### Lo que no cambia

- `planes.crear`, el borrador, `_layout.tsx` de `plan/` y de la raíz, el resto de pasos y el flujo de error de «Confirmar» (si falla, no se navega).
- El destino sigue siendo `/` hasta FE-011.

## Criterios

1. **Compilador, tests y lint.** `npm run typecheck`, `npm test` y `npm run lint` desde `YaVoy_FRONT` pasan para el archivo cambiado. (Compilador y tests.)
2. **Recorrido web, atrás tras confirmar.** En una base sin plan activo (`http://127.0.0.2:8081` u otro origen limpio, una sola pestaña por FE-023): entrar al inicio, abrir el asistente con «Crear plan», completar los cuatro pasos y pulsar «Confirmar». Se llega a `/`. El botón atrás del navegador **no** vuelve a ninguna ruta `/plan/...` (la URL no pasa por `/plan/tareas`, `/plan/resultado` ni otra del asistente).
3. **Recorrido web, atrás sin inicio debajo.** En otro origen limpio, abrir directamente `/plan/hora` (carga limpia, sin pasar por el inicio), completar los pasos y confirmar. Se llega a `/` y atrás no vuelve a ninguna ruta del asistente. Si el navegador no tiene historial previo, atrás no navega.
4. **Error al confirmar.** Con un plan activo ya creado, volver a confirmar otro desde el asistente sigue mostrando `resultadoErrorYaActivo`, no navega y la pila del asistente sigue intacta (atrás desde el resultado vuelve a `/plan/tareas`). (Recorrido web; no cambia respecto a FE-009.)
5. **Un plan nuevo empieza limpio.** Tras confirmar, si se abre de nuevo `/plan/hora`, el borrador está vacío (hora inicial, sin destino ni tareas). Como ya hay un plan activo, no se confirma de nuevo; basta con ver el paso 1 vacío.
6. **Limitación.** El navegador no demuestra el botón atrás físico de Android ni su salida de la app; se anota en «Verificación». No hay criterios `(dispositivo)`.

## Fuera

- Cambiar el destino tras confirmar a la pantalla del plan activo (FE-011) y el inicio según estado (FE-012).
- Programar avisos al confirmar (FE-010).
- Un manejador propio del botón atrás de Android o confirmar la salida de la app.
- Limpiar el historial al salir del asistente por «Atrás» desde el paso 1 o sin confirmar.
- Cambios en `BorradorProveedor`, en el esquema o en `planes.crear`.

## Verificación

Cambio aplicado en `YaVoy_FRONT/src/app/plan/resultado.tsx` (`dismissAll()` antes de `replace('/')`). Comprobaciones desde `YaVoy_FRONT/`, sobre el estado del árbol con el cambio:

1. **Compilador, tests y lint.** `npm run typecheck`: sale con código 0, sin errores. `npm test`: 24 suites y 259 tests pasan. `npm run lint`: sale con código 0, sin avisos. Resultado observado: cumple. No hay test nuevo: el cambio es una llamada de navegación dentro de `confirmar()`, que no tiene función pura que probar con Jest.
2. **Recorrido web, atrás tras confirmar.** Origen limpio `http://127.0.0.3:8081` (una pestaña). Inicio sin plan, «Crear plan», paso 1 con hora inicial, paso 2 con «Sin trayecto», paso 3 con «Ducha rápida» y «Siguiente», paso 4 con «Confirmar». Resultado: la URL pasó a `/`. Luego «atrás» del navegador llevó a `/`, y otro «atrás» salió del origen a `http://127.0.0.1:8081/`. Ninguna URL `/plan/...` apareció. Cumple. Nota: no se hizo una pasada de control sin el cambio, así que no se ha visto el fallo previo en este entorno.
3. **Recorrido web, atrás sin inicio debajo.** Origen limpio `http://127.0.0.4:8081`, carga directa de `/plan/hora`, mismos pasos (destino «Sin trayecto», tarea «Ducha rápida») y «Confirmar». Resultado: URL `/`. «Atrás» llevó a `http://127.0.0.1:8081/`, fuera del origen. Cumple.
4. **Error al confirmar.** Origen `http://127.0.0.2:8081`, que ya tiene plan activo. Carga directa de `/plan/hora`, pasos hasta `/plan/resultado` y «Confirmar». Resultado: el texto `resultadoErrorYaActivo` («Ya tienes un plan activo.») aparece, la URL se queda en `/plan/resultado` y «atrás» lleva a `/plan/tareas` con la tarea elegida. Cumple.
5. **Un plan nuevo empieza limpio.** En `http://127.0.0.4:8081/`, ya con un plan activo, se abre «Crear plan». Resultado: paso 1 con hora inicial 15:00 y campo de nombre vacío (valor comprobado con `javascript_tool`). «Siguiente» y «Sin trayecto» llevan a `/plan/tareas`, que muestra «Aún no has elegido ninguna». Cumple, con una salvedad: la página se había recargado antes con una navegación completa, así que el borrador vacío se observa tras una carga. No se ha observado por separado el paso en la misma sesión, justo tras confirmar y sin recargar.
6. **Limitación.** El navegador no demuestra el botón atrás físico de Android ni la salida de la app. La prueba usa «atrás» del navegador. No hay criterios `(dispositivo)`, así que la spec no queda bloqueada por esto.

Hallazgos fuera de alcance: ninguno.
