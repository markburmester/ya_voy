# Validación

Guía operativa para comprobar los criterios de una spec. Las reglas de cierre están en [la constitución](constitucion.md); el dominio está en [el modelo](modelo.md) y la estructura en [el mapa](mapa.md).

## Elegir las comprobaciones

- Lee los criterios y el código afectado. Elige la prueba más pequeña que demuestre cada criterio; amplía si el cambio afecta a más consumidores.
- Si hay un fallo, registra el error. Distingue un defecto introducido, uno previo demostrado y un bloqueo de entorno. No atribuyas un fallo al estado previo sin evidencia.
- No instales herramientas ni añadas runners solo para seguir esta guía. Usa los del proyecto y comunica las limitaciones.

## App (`YaVoy_FRONT`)

Desde `YaVoy_FRONT`:

```powershell
npm run typecheck
npm test
npm run lint
```

TypeScript usa la configuración del proyecto. No pases solo un archivo a `tsc` como sustituto de esa configuración. Si el proyecto ya tiene errores, compara con una ejecución anterior al cambio y revisa los archivos modificados y sus consumidores; no declares que todo el proyecto pasa.

`npm test` ejecuta Jest con el preset `jest-expo`; los alias `@/` (→ `src/`) funcionan también en los tests. `npm run lint` pasa ESLint con la configuración de Expo. La lógica de cálculo (horario, estimación pesimista, retraso y recortes) se prueba con funciones puras y horas fijas: no dependas del reloj real; inyecta la hora actual como parámetro. Para cada arreglo de comportamiento, añade una prueba de regresión que detecte el fallo original.

La persistencia se prueba a través de su repositorio con la base sustituida o en memoria, según lo que permita el proyecto; una prueba con la base sustituida no demuestra una migración real del esquema. Los tests de repositorio y de esquema usan `crearBaseEnMemoria()` (`pruebas/baseEnMemoria.ts`, `node:sqlite`, Node 22.5 o superior): ejecutan el SQL y las migraciones de verdad, pero no prueban el motor nativo de Android.

No ejecutes builds de EAS, `eas update` ni publicaciones como comprobación rutinaria.

## Dispositivo (criterios marcados `(dispositivo)`)

**Vigente desde 2026-12-09, por decisión del usuario: no se hacen recorridos en el móvil.** Cada criterio `(dispositivo)` se verifica así:

- El recorrido se hace en la web con `npx expo start --web` y el navegador integrado, o con `curl` si el navegador no está disponible. Se registra lo observado: texto en pantalla, consola y errores de Metro.
- La configuración nativa (permisos, `android.package`, canales, plugins) se comprueba con `npx expo prebuild --platform android --no-install` y leyendo `android/app/src/main/AndroidManifest.xml` y los recursos generados. `android/` está ignorado; se borra después.
- Lo que la web no puede demostrar (sonido, alarmas exactas, entrega en segundo plano, almacenamiento nativo) se anota como **limitación** en «Verificación». No bloquea el cierre.

Lo que sigue describe el procedimiento en el móvil, que queda en suspenso mientras rija esta decisión.

Las notificaciones locales, los permisos de Android (notificaciones y alarmas exactas), el sonido propio, la cuenta atrás en segundo plano y la persistencia tras cerrar la app solo se comprueban en el Android del usuario con el development build instalado y Metro levantado (ver la skill `yavoy-levantar`).

- Escribe en la spec el recorrido exacto y corto: qué abrir, qué introducir y qué debe observarse (por ejemplo, «crear un plan a +12 min con preaviso de 10 → llega el preaviso en ~2 min»). Usa horas cercanas para no esperar.
- Pide el recorrido al usuario al final de la implementación, cuando el resto de criterios esté verificado. Registra lo que él observa, con plataforma y versión de Android si la da.
- Si el usuario no puede hacerlo todavía, el criterio queda pendiente y la spec no se cierra.
- Limitación de la web (FE-023): usa **una sola pestaña del origen**. Dos pestañas a la vez se pisan la base (OPFS da un solo handle por archivo) y la segunda no puede abrir `yavoy.db` aunque se reintente. Si una carga muestra «No he podido cargar…» con `createSyncAccessHandle` en consola, cierra las demás pestañas del origen y recarga. Es una limitación de la web, no de la app.
- Base limpia sin borrar la de pruebas: cada origen tiene su propia base OPFS, así que `http://127.0.0.2:8081` (mismo Metro) arranca con una base vacía. Para leer la base, copia el fichero mayor de la carpeta `expo-sqlite` de OPFS desde la consola de la página, quita sus primeros 4096 bytes (cabecera del pool de wa-sqlite) y ábrelo con `node:sqlite` (FE-009).

## Interfaz

Para recorridos visuales rápidos se puede usar `npx expo start --web` y el navegador compartido, sabiendo que `expo-sqlite` y `expo-notifications` no se comportan igual en web: sirve para disposición y navegación, no como evidencia de persistencia ni de avisos.

- Recorre el caso principal y el caso de error relevante.
- Si afecta a navegación: apertura, cierre y botón atrás de Android.
- Si afecta a formularios: teclado, foco, validación y conservación de datos.

## Evidencia en la spec

En la sección «Verificación» de cada spec, por criterio: comprobación ejecutada (comando o recorrido), resultado observado y, si aplica, lo pendiente o bloqueado. Un resultado esperado no es evidencia.
