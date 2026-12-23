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
