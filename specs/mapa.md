# Mapa

Ya Voy ayuda a llegar a tiempo a los planes: pregunta a qué hora has quedado, adónde vas y qué tienes que hacer antes, y calcula a qué hora empezar a prepararte con un perfil de lo que tardas en cada cosa. Funciona entera en local en Android.

Este mapa describe la estructura que ya existe y se corrige con cada cambio que la altere. Las decisiones de producto de la primera versión están en [plan_v1.md](../tasks/mark/plan_v1.md).

## YaVoy_FRONT

Expo SDK 58 (`expo` ~58.1.2), React Native 0.88.1, React 19.3, Expo Router ~58.0.35, TypeScript ~6.0.3, Jest ~30.5 con `jest-expo`, ESLint con `eslint-config-expo`. Creado con la plantilla `default` de `create-expo-app` (**ENT-001**). Los comandos están en [YaVoy_FRONT/comandos.md](../YaVoy_FRONT/comandos.md).

| Ruta | Qué contiene |
|---|---|
| `src/app/` | Rutas de Expo Router (cada archivo es una pantalla). `_layout.tsx`: `Stack` sin cabecera, `StatusBar` automática y manejador de notificaciones en primer plano (ENT-002). `index.tsx`: muestra `textos.app.nombre` con `Texto` dentro de `Pantalla` (FE-016) y el botón provisional «Probar aviso» (ENT-002). |
| `src/calculo/` | Lógica pura de horario (`horario.ts`, `calcularHorario`, FE-002) y de estimación pesimista (`estimacion.ts`, `estimarPesimista`, FE-003); retraso (FE-004, pendiente). |
| `src/datos/` | `expo-sqlite` y repositorios (vacía; FE-001). |
| `src/avisos/` | `canal.ts`: `CANAL_AVISOS` (`avisos`) y `crearCanalAvisos()`, el único canal de notificación (ENT-002). `pruebaAviso.ts`: `lanzarAvisoDePrueba()`, provisional, lo retira FE-010 (ENT-002). El resto de avisos es de FE-010. |
| `src/componentes/` | Componentes base `Pantalla`, `Texto` y `Boton` (FE-016). Leen colores y medidas solo con `useTema()`. |
| `src/tema/` | Paleta clara y oscura (`paleta.ts`, `elegirPaleta`), medidas (`medidas.ts`), `contraste.ts`, el hook `useTema.ts` y el catálogo de textos `textos.ts` con `interpolar` y `elegirVariante` (FE-016). Textos con tono de la diferencia de estimación (`textosDiferencia.ts`, `textoDiferencia`, FE-003). |
| `assets/` | Iconos y splash de la plantilla. |
| `__tests__/` | Tests de Jest fuera de `src/`. `entorno.test.ts`: prueba de humo. |

- Los textos de la app viven en `src/tema/textos.ts` (FE-016). Los de la diferencia de estimación siguen en `src/tema/textosDiferencia.ts` (FE-003), fuera de ese catálogo.
- Alias de importación: `@/` → `src/` y `@/assets/` → `assets/`, en `tsconfig.json` y en el `moduleNameMapper` de Jest (`package.json`).
- `tsconfig.json` declara `"types": ["jest"]`: TypeScript 6 no incluye tipos globales por defecto.
- `app.json`: nombre «Ya Voy», slug `ya-voy`, scheme `yavoy`, vertical, modo de color automático. `android.package` es `com.markburmester.yavoy`. Declara los permisos `POST_NOTIFICATIONS` y `SCHEDULE_EXACT_ALARM`, y los plugins `expo-dev-client`, `expo-notifications` (con `color`) y `expo-sqlite` (ENT-002).
- Dependencias añadidas con `npx expo install` (ENT-002): `expo-dev-client`, `expo-notifications` y `expo-sqlite`. Esta última solo está instalada; la base de datos es de FE-001.
