# FE-031 — Escribir en una caja encima del teclado

Modelo: gpt-6.1-sol | claude-sonnet-5.5

## Explicación y base teórica

- En el móvil, el teclado puede tapar el campo que se está rellenando. Al tocar un campo se abre una caja pegada al borde superior del teclado, como la de WhatsApp, y se escribe ahí.
- La caja se pinta en una capa dentro de la ventana principal, por encima de la navegación, y no en un `Modal`: en Android un `Modal` es otra ventana y los eventos de teclado de React Native se calculan sobre la principal.
- La posición sale de la coordenada superior del teclado (`endCoordinates.screenY`) comparada con el alto de la capa. Así vale tanto si Android encoge la ventana como si no.
- **Decisiones del usuario (2026-12-23):** se aplica a todos los campos, nombres y minutos; al cerrar la caja de cualquier forma se conserva lo escrito.
- **No se crean ni modifican tablas, columnas, claves de ajustes ni notificaciones programadas.** No hay dependencias nuevas.

## Comportamiento

### Cuándo se usa

- En Android, siempre. En web, solo si el puntero principal es táctil (`(pointer: coarse)`); con ratón los campos se escriben en su sitio, como hasta ahora.
- La usan los dos componentes con entrada de texto, `CampoTexto` y `CampoMinutos`, y por tanto todas sus pantallas, que no cambian.

### Qué hace

- Tocar el campo abre la caja con su etiqueta, el valor actual, el foco puesto y el teclado abierto: numérico en `CampoMinutos`, de texto en `CampoTexto`. Si está vacío, muestra el mismo `placeholder` que el campo.
- Cada cambio en la caja llama en el momento al `onCambio` del campo. El campo de la pantalla y su validación se actualizan a la vez.
- La caja se cierra con su botón ✓, la tecla de confirmar del teclado, tocando fuera, con el botón atrás de Android o al ocultarse el teclado. Todas conservan lo escrito. El toque fuera solo cierra: no pulsa lo que haya debajo.
- Atrás con la caja abierta no cambia de pantalla.
- Si el campo desaparece (por ejemplo, un aviso abre otra pantalla), la caja se cierra.
- Sin teclado en pantalla (teclado físico), la caja queda abajo, por encima de la barra del sistema.

### Archivos

- `YaVoy_FRONT/src/calculo/cajaTeclado.ts`: `espacioBajoCaja(altoCapa: number, yTeclado: number | null, margenInferior: number): number`, pura. Sin teclado devuelve `margenInferior`; con teclado, `altoCapa - yTeclado`, nunca menos de 0.
- `YaVoy_FRONT/src/componentes/CajaTeclado.tsx`: `CajaTecladoProveedor`, `useCajaTeclado()` (`{ idActivo, abrir, cerrar }`) y la capa con la caja.
- `YaVoy_FRONT/src/componentes/EntradaTexto.tsx`: la entrada que comparten los dos campos. En móvil es un botón que muestra el valor y abre la caja; con ratón, un `TextInput`.
- `CampoTexto.tsx` y `CampoMinutos.tsx` usan `EntradaTexto`; sus props no cambian.
- `src/app/_layout.tsx`: el `Stack` va dentro de `CajaTecladoProveedor`.
- `src/tema/textos.ts`: grupo `cajaTeclado` con los textos de accesibilidad de los botones.
- `__tests__/calculo/cajaTeclado.test.ts` y `specs/mapa.md`.

### Lo que no cambia

- Las reglas de validación, los mensajes de error, el guardado y los botones − y + de `CampoMinutos`.

## Criterios

1. **Compilador, tests y lint.** `npm run typecheck`, `npm test` y `npm run lint` pasan.
2. **Posición.** `espacioBajoCaja` cubre: sin teclado, teclado sobre una capa que no encoge, capa ya encogida (0) y valor nunca negativo. (Tests.)
3. **Nombre del plan.** (dispositivo) En `/plan/hora`, tocar el nombre abre la caja abajo, con foco y `placeholder`; al escribir, el campo de la pantalla muestra lo mismo. ✓ la cierra y lo conserva.
4. **Tocar fuera.** (dispositivo) Tocar fuera cierra, conserva lo escrito y no pulsa lo que hay debajo. Reabrir muestra el valor conservado.
5. **Minutos.** (dispositivo) En `/perfil`, tocar un campo de minutos abre la caja con teclado numérico y actualiza el campo. − y + siguen funcionando.
6. **Encima del teclado.** (dispositivo) Al reducirse la zona visible por el teclado, la caja queda justo encima de él.
7. **Con ratón.** En web de escritorio los campos se escriben en su sitio y no se abre ninguna caja.

## Fuera

- `SelectorHora` y los botones de saltos, que no usan el teclado.
- Límite de caracteres al escribir, texto en varias líneas y pasar al campo siguiente desde la caja.

## Verificación

Navegador integrado con Metro en el puerto 8081: 375×812 con puntero táctil emulado (criterios 3 a 6) y tamaño de escritorio con ratón (criterio 7).

1. **Compilador, tests y lint.** `npm run typecheck` y `npm run lint` terminan sin errores ni avisos; `npm test` da 36 suites y 396 tests pasados. Cumple.
2. **Posición.** Los cuatro casos de `__tests__/calculo/cajaTeclado.test.ts` pasan. Cumple.
3. **Nombre del plan.** Al tocar el campo se abre la caja abajo, con el foco y el `placeholder` «Cena con Laura». Al escribir «Cena con Ana», el campo de la pantalla muestra lo mismo. ✓ la cierra y el campo conserva el texto. Cumple.
4. **Tocar fuera.** Tocar sobre «Siguiente» cierra la caja, la ruta sigue siendo `/plan/hora` y el campo conserva «Cena con Ana». Al reabrir y escribir « y Leo» queda «Cena con Ana y Leo». Cumple.
5. **Minutos.** En `/perfil`, «Preaviso» abre la caja con 10 y `inputmode` `numeric`. Al escribir 999 el campo lo muestra; con 25 e Intro la caja se cierra y el campo queda en 25; después, + lo pasa a 26. No se pulsó −, cuyo código no cambia. Cumple.
6. **Encima del teclado.** Se simuló el teclado reduciendo `visualViewport` de 812 a 512 px: la entrada pasó de terminar en 804 a 504, con la caja apoyada en 512. Cumple.
7. **Con ratón.** El campo sigue siendo un `input`, se escribe «Cine» en él y no aparece la caja. Cumple.

Limitación: el navegador no demuestra lo propio de Android: la posición con el teclado real, que se abra solo al enfocar, el botón atrás y el cierre al ocultarse el teclado. No se han probado en un móvil.
