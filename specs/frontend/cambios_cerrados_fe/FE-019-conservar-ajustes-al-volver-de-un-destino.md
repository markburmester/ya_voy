# FE-019 — Conservar lo escrito en ajustes al volver de un destino

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Hoy `/ajustes` relee margen, preaviso y destinos cada vez que recupera el foco. Al volver de `/ajustes/destino` eso pisa lo escrito en margen y preaviso sin pulsar «Guardar». Se corrige separando las cargas: **margen y preaviso se leen una vez, al abrir la pantalla; solo los destinos se releen al recuperar el foco**.
- Funciona porque Expo Router apila las pantallas: al abrir `/ajustes/destino` encima, `/ajustes` sigue montada y conserva su estado de React. Basta con no sobrescribirlo.
- Es un cambio de una sola pantalla. No hay lógica nueva (la validación sigue en `src/calculo/ajustes.ts`), así que no hay tests nuevos.
- No se crean ni modifican tablas, columnas, notificaciones programadas ni claves de ajustes.
- Decisión del usuario: se descartan guardar al instante y avisar antes de perder cambios. «Guardar» sigue siendo el único modo de persistir margen y preaviso.

## Comportamiento

Archivo: `YaVoy_FRONT/src/app/ajustes/index.tsx` (único archivo que cambia). Cambia el punto 1 de «Pantalla `/ajustes`» de [FE-015](../cambios_cerrados_fe/FE-015-configurar-ajustes-y-destinos.md); el resto de FE-015 queda igual.

1. **Margen y preaviso.** Se cargan con `repo.ajustes.leer()` una sola vez, al montar la pantalla (`useEffect` con dependencias vacías, con bandera de vigencia para no escribir tras desmontar). No se releen al recuperar el foco, de modo que conservan el texto escrito, sus errores de validación y el aviso mostrado. Un fallo de lectura muestra `textos.ajustes.errorCargar` en `avisoAjustes`.
2. **Destinos.** Se cargan con `repo.destinos.listar()` al abrir y cada vez que la pantalla recupera el foco (`useFocusEffect` de `expo-router`, como ahora), para ver el destino recién creado, editado o archivado. Solo escriben `destinos`. Un fallo de lectura muestra `textos.ajustes.errorCargar` en `avisoDestinos`.
3. **Sin cambios** en «Guardar» (valida, guarda y refresca los campos con lo devuelto), en el borrado de destinos ni en `/ajustes/destino`. Sigue sin haber aviso al salir con cambios pendientes: al pulsar «Atrás» o salir de la pantalla, lo escrito sin guardar se pierde, porque la pantalla se desmonta y la siguiente apertura vuelve a leer lo guardado.
4. `useFocusEffect` y `useEffect` no escriben el mismo estado: no hay carreras entre ellos.

### Qué no puede cambiar

- Las firmas del repositorio, el esquema y `RANGOS`.
- Que «Guardar» es la única forma de persistir margen y preaviso.
- Los textos existentes; no se añaden claves.

### Documentación

Al cerrar: en `specs/mapa.md`, la fila de `ajustes/index.tsx` dice «recarga al recuperar el foco»; debe decir que los destinos se recargan al recuperar el foco y que margen y preaviso se leen solo al abrir.

## Criterios

1. `npm run typecheck` y `npm run lint` desde `YaVoy_FRONT` no dan errores en el archivo cambiado.
2. `npm test` sigue pasando (no se añaden tests: no hay lógica nueva).
3. (dispositivo, verificado en el navegador, `http://127.0.0.1:8081`) **Regresión del hallazgo.** En `/ajustes`, escribir un margen y un preaviso distintos de los guardados **sin pulsar «Guardar»**, tocar un destino, volver con «Atrás» (o guardar el destino): margen y preaviso conservan lo escrito.
4. (dispositivo, navegador) Crear un destino nuevo desde «Añadir destino» y volver: aparece en la lista y lo escrito en margen y preaviso sigue ahí.
5. (dispositivo, navegador) Editar el nombre de un destino y volver: la lista muestra el cambio.
6. (dispositivo, navegador) Salir de `/ajustes` con «Atrás» y volver a abrirla: muestra los valores guardados, no lo escrito sin guardar.
7. (dispositivo, navegador) «Guardar» con valores válidos sigue persistiendo: tras recargar la página, se ven los valores guardados.

## Fuera

- Guardar al instante margen y preaviso, o quitar el botón «Guardar».
- Avisar antes de salir de `/ajustes` con cambios sin guardar.
- Conservar lo escrito tras salir de la pantalla o cerrar la app.
- Cambios en `/ajustes/destino` o en el repositorio.

## Verificación

Hecha el 2026-12-14. Sin tests nuevos (no hay lógica nueva). Los criterios de dispositivo se comprobaron en la web (`npx expo start --web --port 8081`, `http://127.0.0.1:8081`), no en el móvil.

1. **Compilador y lint.** `npm run typecheck` (`tsc --noEmit`) sale con código 0 y sin errores. `npm run lint` (`expo lint`) sale con código 0. Cumple.
2. **Tests.** `npm test`: 20 suites, 221 tests, todos pasan. Cumple.
3. **Regresión del hallazgo (web).** En `/ajustes`, se escribió margen 40 y preaviso 12 sin pulsar «Guardar»; se creó el destino «Oficina» con «Añadir destino» y «Guardar». Al volver, margen 40 y preaviso 12 seguían en sus campos. Cumple. No se probó la vuelta con «Atrás» desde el destino; el criterio admite guardar el destino.
4. **Crear destino y volver (web).** «Oficina» aparece en la lista («20 min de trayecto + 5 de colchón») y margen 40 y preaviso 12 siguen. Cumple.
5. **Editar nombre (web).** Se cambió «Oficina» por «Oficina centro» y se guardó. La lista muestra «Oficina centro» y margen 40 y preaviso 12 siguen sin guardar. Cumple.
6. **Salir con «Atrás» y reabrir (web).** Con margen 40 y preaviso 12 sin guardar, «Atrás» llevó a la pantalla de inicio. Al volver a «Ajustes», los campos mostraban 25 y 7, los valores guardados, no 40 y 12. Cumple. Nota: el 25 y el 7 se guardaron por un clic accidental en «Guardar» durante la prueba; son los valores que la base de la web tenía al reabrir.
7. **«Guardar» persiste (web).** Con margen 15 y preaviso 5 se pulsó «Guardar» (aparece «Guardado»). Tras recargar la página, los campos muestran 15 y 5 y el destino sigue en la lista. Cumple.

**Ajuste no descrito en la spec.** Al recuperar el foco con una recarga de destinos correcta, la pantalla también borra `avisoDestinos` (igual que hace `borrarDestino` al tener éxito). La spec no lo fija; se deja así para que un error de carga anterior no quede visible tras una recarga correcta.

**Limitaciones (no bloquean el cierre).**
- La web usa `expo-sqlite` sobre OPFS, no el motor nativo de Android. La persistencia comprobada en la web no sustituye a la del dispositivo.
- Al recargar varias veces seguidas, la base de la web no abrió: `createSyncAccessHandle` (handle de una carga anterior). La pantalla mostró `errorCargar`. Se registró como FE-023 en `tasks/mark/tareas_fe.md`. Se resolvió cerrando la pestaña del origen y esperando antes de recargar.
- Los datos de prueba quedan en la base de la web (destino «Oficina centro», margen 15, preaviso 5). Solo afectan al navegador, no al dispositivo.
