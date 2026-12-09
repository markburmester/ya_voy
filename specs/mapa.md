# Mapa

Ya Voy ayuda a llegar a tiempo a los planes: pregunta a qué hora has quedado, adónde vas y qué tienes que hacer antes, y calcula a qué hora empezar a prepararte con un perfil de lo que tardas en cada cosa. Funciona entera en local en Android.

Este mapa describe la estructura que ya existe y se corrige con cada cambio que la altere. Las decisiones de producto de la primera versión están en [plan_v1.md](../tasks/mark/plan_v1.md).

## YaVoy_FRONT

Expo SDK 58 (`expo` ~58.1.2), React Native 0.88.1, React 19.3, Expo Router ~58.0.35, TypeScript ~6.0.3, Jest ~30.5 con `jest-expo`, ESLint con `eslint-config-expo`. Creado con la plantilla `default` de `create-expo-app` (**ENT-001**). Los comandos están en [YaVoy_FRONT/comandos.md](../YaVoy_FRONT/comandos.md).

| Ruta | Qué contiene |
|---|---|
| `src/app/` | Rutas de Expo Router (cada archivo es una pantalla). `_layout.tsx`: `Stack` sin cabecera. `index.tsx`: marcador «Ya Voy». |
| `src/calculo/` | Lógica pura de horario (`horario.ts`, `calcularHorario`, FE-002) y de estimación pesimista (`estimacion.ts`, `estimarPesimista`, FE-003); retraso (FE-004, pendiente). |
| `src/datos/` | `expo-sqlite` y repositorios (vacía; FE-001). |
| `src/avisos/` | Notificaciones locales (vacía; FE-010). |
| `src/componentes/` | Componentes de interfaz reutilizables (vacía). |
| `src/tema/` | Textos con tono de la diferencia de estimación (`textosDiferencia.ts`, `textoDiferencia`, FE-003); colores y tipografía (pendientes; FE-016). |
| `assets/` | Iconos y splash de la plantilla. |
| `__tests__/` | Tests de Jest fuera de `src/`. `entorno.test.ts`: prueba de humo. |

- Alias de importación: `@/` → `src/` y `@/assets/` → `assets/`, en `tsconfig.json` y en el `moduleNameMapper` de Jest (`package.json`).
- `tsconfig.json` declara `"types": ["jest"]`: TypeScript 6 no incluye tipos globales por defecto.
- `app.json`: nombre «Ya Voy», slug `ya-voy`, scheme `yavoy`, vertical, modo de color automático. Aún sin `android.package` ni plugins de notificaciones (ENT-002).
- Todavía no están instalados `expo-dev-client`, `expo-notifications` ni `expo-sqlite` (ENT-002).
