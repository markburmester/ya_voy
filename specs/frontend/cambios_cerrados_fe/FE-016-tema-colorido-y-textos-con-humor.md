# FE-016 — Aplicar el tema colorido y los textos con humor

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Se crea la base visual y de tono que usarán todas las pantallas: una paleta clara y otra oscura, un hook que elige la correcta según el modo del sistema, medidas comunes (espaciado, radios, tipografía), un módulo único con todos los textos y tres componentes base (`Pantalla`, `Texto`, `Boton`).
- La paleta es «un color vivo + acentos»: coral como primario y turquesa y amarillo como acentos, sobre fondos suaves. Se define por **roles** (`fondo`, `primario`…), no por tonos sueltos: las pantallas piden un rol y la paleta decide el color en cada modo.
- La app ya sigue el sistema (`userInterfaceStyle: "automatic"` en `app.json`, ENT-001); aquí solo se lee con `useColorScheme()` de `react-native` y se devuelve la paleta. No hay selector manual de tema.
- Tipografía: la fuente del sistema. El tono lo dan los colores, los tamaños y los pesos. No se instalan fuentes.
- Todos los textos de la app viven en `src/tema/textos.ts`. Un texto es una cadena fija o una **lista de variantes** (los textos con humor); los valores variables se escriben como `{marcador}` y se rellenan con `interpolar`. Las variantes se eligen al azar con un generador inyectable, para poder probarlo con tests.
- Lo que se aprende: lo que cambia entre pantallas (color, densidad, textos concretos) no necesita spec; sí necesita spec la **estructura** (qué módulos, qué roles, cómo se añade un texto), que es lo que fija este documento.
- No hay cambios de tablas, columnas, notificaciones programadas ni claves de ajustes. No se añaden dependencias.

## Comportamiento

### Módulos en `src/tema/`

| Archivo | Contenido |
|---|---|
| `paleta.ts` | Tipo `Paleta`, `paletaClara`, `paletaOscura` y `elegirPaleta`. |
| `medidas.ts` | `espaciado`, `radios` y `tipografia`. |
| `contraste.ts` | `contraste`: función pura para comprobar la legibilidad de la paleta. |
| `useTema.ts` | Hook `useTema`. |
| `textos.ts` | Catálogo `textos`, `interpolar` y `elegirVariante`. |

Ningún archivo de `paleta.ts`, `medidas.ts`, `contraste.ts` ni `textos.ts` importa React ni Expo (el hook sí). Todo el código nuevo está en español, como el resto del proyecto.

### `paleta.ts`

```ts
export type Paleta = {
  fondo: string;
  superficie: string;
  borde: string;
  texto: string;
  textoSuave: string;
  primario: string;
  sobrePrimario: string;
  secundario: string;
  sobreSecundario: string;
  acento: string;
  sobreAcento: string;
  exito: string;
  error: string;
};

export type EsquemaColor = "light" | "dark";

export const paletaClara: Paleta;
export const paletaOscura: Paleta;

export function elegirPaleta(esquema: EsquemaColor | null | undefined): Paleta;
```

- Todos los valores son colores `#RRGGBB` (seis dígitos, sin alfa), para que `contraste` pueda leerlos.
- Roles: `fondo` es el fondo de pantalla; `superficie`, el de tarjetas y campos; `borde`, líneas y contornos; `texto` y `textoSuave`, el texto normal y el secundario; `primario`, `secundario` y `acento` son los colores de marca (coral, turquesa y amarillo como punto de partida) y cada uno tiene su `sobre…`, el color del texto que se pone encima; `exito` y `error`, los estados.
- El tono exacto de cada color no lo fija la spec; sí lo fijan los criterios de contraste. Que `sobrePrimario` sea claro u oscuro depende del primario elegido.
- `elegirPaleta("dark")` devuelve `paletaOscura`; con `"light"`, `null` o `undefined` devuelve `paletaClara`.

### `medidas.ts`

```ts
export const espaciado = { xs: 4, s: 8, m: 16, l: 24, xl: 32 } as const;
export const radios = { s: 8, m: 16, redondo: 999 } as const;

export type VarianteTexto = "titulo" | "subtitulo" | "cuerpo" | "pequeno";
export const tipografia: Record<
  VarianteTexto,
  { fontSize: number; fontWeight: "400" | "500" | "600" | "700" | "800"; lineHeight: number }
>;
```

Los valores de `tipografia` son libres; las claves y la forma no. Sin `fontFamily`: se usa la del sistema.

### `contraste.ts`

```ts
export function contraste(colorA: string, colorB: string): number;
```

Razón de contraste de WCAG 2.x entre dos colores `#RRGGBB`, de 1 a 21 y simétrica. Lanza `Error` si algún argumento no es `#RRGGBB`.

### `useTema.ts`

```ts
export type Tema = {
  esquema: EsquemaColor;
  paleta: Paleta;
  espaciado: typeof espaciado;
  radios: typeof radios;
  tipografia: typeof tipografia;
};

export function useTema(): Tema;
```

- Lee `useColorScheme()` de `react-native`, elige la paleta con `elegirPaleta` y devuelve `esquema` (`"dark"` solo si el sistema está en oscuro; en cualquier otro caso `"light"`).
- Cambia sola cuando el usuario cambia el modo del sistema. No guarda nada ni tiene selector manual.
- Las pantallas y los componentes leen los colores **solo** a través de `useTema()`; no escriben colores `#…` sueltos.

### `textos.ts`

```ts
export const textos = { /* catálogo, `as const` */ } as const;

export function interpolar<const P extends string>(
  plantilla: P,
  valores: { [M in Marcadores<P>]: string | number },
): string;

export function elegirVariante<T>(
  variantes: readonly [T, ...T[]],
  azar?: () => number,
): T;
```

`Marcadores<P>` es el tipo que extrae los nombres de los `{marcadores}` de una cadena literal:

```ts
type Marcadores<S extends string> =
  S extends `${string}{${infer M}}${infer R}` ? M | Marcadores<R> : never;
```

**Estructura del catálogo.** `textos` es un objeto de grupos por área, y cada entrada es una cadena fija o una lista de variantes (`readonly string[]` con al menos una):

```ts
export const textos = {
  app: { nombre: "Ya Voy" },
  general: { aceptar: "…", cancelar: "…", guardar: "…", borrar: "…", atras: "…", siguiente: "…" },
  humor: {
    empezarYa: ["…", "…", "…"],        // variantes sin marcadores
    llegasTarde: ["…{minutos}…", "…{minutos}…"], // variantes con marcador
  },
} as const;
```

- Claves en español, en `camelCase`, sin tildes ni `ñ`.
- `app.nombre` vale exactamente «Ya Voy». Las claves de `general` y de `humor` son las de arriba; el texto es libre, en español y con el tono de la app. `humor.empezarYa` y `humor.llegasTarde` tienen al menos 2 variantes cada una y sirven de modelo del tono («¡Venga, que a este paso llegas al postre!»); las specs de FE-003, FE-004 y FE-009 pueden reutilizarlas o añadir las suyas.
- Todas las variantes de una misma entrada usan **los mismos marcadores**, para que cualquiera de ellas se pueda interpolar con los mismos valores.

**`interpolar`.** Sustituye cada `{nombre}` de la plantilla por `String(valores.nombre)`. Un marcador que se repite se sustituye en todas sus apariciones. Si falta un valor para un marcador, lanza `Error`. Los valores sobrantes se ignoran. Una plantilla sin marcadores se devuelve igual.

**`elegirVariante`.** Devuelve `variantes[Math.floor(azar() * variantes.length)]`, con `azar` por defecto `Math.random`; `azar` devuelve un número en `[0, 1)`. Con una sola variante la devuelve sin llamar a `azar`.

**Uso desde las pantallas.**

```ts
// texto fijo
<Texto>{textos.general.guardar}</Texto>

// texto con humor y marcador: elegir UNA vez y recordarlo, para que no cambie al repintar
const [frase] = useState(() => interpolar(elegirVariante(textos.humor.llegasTarde), { minutos: 12 }));
```

`elegirVariante` no se llama en el cuerpo de un componente sin memorizar el resultado (`useState` con inicializador o `useMemo`); si no, el texto cambiaría en cada repintado.

**Cómo añadir un texto nuevo (para FE-003 y el resto de specs).**
1. Añádelo al grupo de su área en `textos.ts` (crea el grupo si no existe); nunca como cadena suelta en una pantalla.
2. Si es un texto con humor, escríbelo como lista de **al menos 2 variantes** con los mismos marcadores; si es funcional (botón, etiqueta, error), como cadena fija.
3. Los valores variables van como `{marcador}` y se rellenan con `interpolar`; no se concatenan cadenas.
4. Los tests del catálogo (criterios 8 a 10) cubren las entradas nuevas sin tocarlos.

### Componentes base en `src/componentes/`

Cada componente es un archivo con su `export function` con el mismo nombre. Todos leen colores y medidas con `useTema()`.

```ts
// Pantalla.tsx
export function Pantalla(props: { children: React.ReactNode; style?: StyleProp<ViewStyle> }): JSX.Element;

// Texto.tsx
export function Texto(
  props: TextProps & { variante?: VarianteTexto; color?: keyof Paleta },
): JSX.Element;

// Boton.tsx
export function Boton(props: {
  titulo: string;
  onPress: () => void;
  variante?: "primario" | "secundario";
  deshabilitado?: boolean;
}): JSX.Element;
```

- `Pantalla`: `SafeAreaView` (de `react-native-safe-area-context`) con `flex: 1` y fondo `paleta.fondo`.
- `Texto`: `Text` con el estilo de `tipografia[variante]` (por defecto `"cuerpo"`) y el color `paleta[color]` (por defecto `"texto"`); el `style` recibido se aplica al final.
- `Boton`: `Pressable` con `accessibilityRole="button"` y altura mínima de 48. Variante `"primario"` (por defecto): fondo `primario`, texto `sobrePrimario`. Variante `"secundario"`: fondo `secundario`, texto `sobreSecundario`. Deshabilitado: opacidad reducida y sin llamar a `onPress`. Muestra `titulo` con `Texto`.

### Cambios en pantallas existentes

- `src/app/_layout.tsx`: mantiene el `Stack` sin cabecera y añade `<StatusBar style="auto" />` de `expo-status-bar` (ya instalado), para que la barra de estado se vea bien en ambos modos.
- `src/app/index.tsx`: deja de usar `StyleSheet` con colores propios; muestra `textos.app.nombre` con `Texto` (variante `"titulo"`) dentro de `Pantalla`, centrado. Sigue siendo un marcador: no se añade contenido.

### Qué no puede cambiar

- `userInterfaceStyle: "automatic"` en `app.json` y el alias `@/` → `src/`.
- `package.json`: no se añaden dependencias.
- Las rutas de `src/app/` (solo `_layout.tsx` e `index.tsx`).

### Documentación

Al cerrar, se actualiza `specs/mapa.md` (filas de `src/tema/` y `src/componentes/`, y la descripción de `index.tsx`) y se añade al mapa la regla de que los textos viven en `src/tema/textos.ts`.

## Criterios

Comprobables con tests y compilador, desde `YaVoy_FRONT`. Los tests viven en `__tests__/` (`tema-paleta.test.ts`, `tema-textos.test.ts`).

1. `npm run typecheck` termina sin errores y `npm run lint` sin errores en los archivos del cambio.
2. `elegirPaleta("dark")` devuelve `paletaOscura`; `elegirPaleta("light")`, `elegirPaleta(null)` y `elegirPaleta(undefined)` devuelven `paletaClara`.
3. Todos los valores de `paletaClara` y `paletaOscura` cumplen `/^#[0-9A-Fa-f]{6}$/`, y ambas tienen exactamente las mismas claves.
4. `contraste("#000000", "#FFFFFF")` es 21 (±0.01); `contraste("#FFFFFF", "#FFFFFF")` es 1; el resultado no cambia al intercambiar los argumentos; un argumento que no es `#RRGGBB` lanza `Error`.
5. En **ambas** paletas, el contraste es ≥ 4.5 para estos pares: `texto`/`fondo`, `texto`/`superficie`, `textoSuave`/`fondo`, `sobrePrimario`/`primario`, `sobreSecundario`/`secundario` y `sobreAcento`/`acento`.
6. `interpolar("Faltan {minutos} min", { minutos: 12 })` devuelve `"Faltan 12 min"`; un marcador repetido se sustituye en todas sus apariciones; una plantilla sin marcadores se devuelve igual; una plantilla con un marcador sin valor lanza `Error`; un valor sobrante se ignora. El compilador rechaza una llamada con un marcador sin valor (se comprueba con un `// @ts-expect-error` en el test).
7. `elegirVariante(["a", "b", "c"], () => 0)` devuelve `"a"`; con `() => 0.5`, `"b"`; con `() => 0.999`, `"c"`; con una sola variante devuelve esa sin llamar a `azar`; sin `azar` devuelve siempre un elemento de la lista (se ejecuta varias veces).
8. Todas las cadenas del catálogo `textos` (fijas y variantes) son no vacías, y todas las variantes de una misma entrada usan el mismo conjunto de marcadores.
9. Cada entrada de `humor` tiene al menos 2 variantes; `textos.app.nombre` es `"Ya Voy"`; existen las claves de `general` y `humor` listadas arriba.
10. Las claves de todos los grupos y entradas del catálogo cumplen `/^[a-z][a-zA-Z0-9]*$/`.
11. `npm test` pasa entero, incluida la prueba de humo existente (`entorno.test.ts`).
12. Ningún archivo de `src/app/` ni de `src/componentes/` contiene colores `#…` literales ni la cadena «Ya Voy» fuera de `src/tema/textos.ts` (se comprueba con `Grep`; `app.json` queda fuera).
13. En `npx expo start --web`, la pantalla de inicio muestra «Ya Voy» con el fondo y el color de texto de la paleta clara; con el navegador emulando modo oscuro (`prefers-color-scheme: dark`) pasa a la paleta oscura sin recargar a mano la app más allá de la recarga normal de Metro, y el texto sigue legible. Se registra con captura o lectura de la página (validación visual, según `validacion.md`: sirve para disposición y color, no para el dispositivo).
14. Con una pantalla temporal (que no se commitea) o el recorrido de web, `Boton` en sus dos variantes y deshabilitado se ve con los colores de la paleta en ambos modos, y `onPress` no se dispara estando deshabilitado.
15. `(dispositivo)` Con el development build y Metro levantado: abrir la app con el Android en modo claro y ver el fondo claro con «Ya Voy»; cambiar el Android a modo oscuro (Ajustes → Pantalla) y volver a la app: se ve la paleta oscura y la barra de estado es legible en ambos modos. (Disponible tras ENT-002; hasta entonces el criterio queda pendiente.)

## Fuera

- Un selector manual de tema (claro/oscuro/sistema) en ajustes (FE-015).
- Fuentes propias, íconos, ilustraciones, animaciones y degradados.
- Los colores del splash y del icono adaptativo de `app.json` (`#208AEF` y `#E6F4FE`, de la plantilla): no son parte de la paleta de la app.
- Los textos concretos de cada pantalla y de los avisos: los añade la spec de cada una siguiendo «Cómo añadir un texto nuevo». Los textos de las notificaciones (FE-010) también salen de `textos.ts`, pero no se crean aquí.
- Los textos de diferencia con humor entre lo dicho y lo medido (FE-003).
- Internacionalización: la app es solo en español, sin librería de i18n.
- Más componentes (tarjetas, campos de texto, listas, diálogos): los añade la tarea que los necesite.
- Pruebas de renderizado de componentes (no hay librería de testing de React en el proyecto): los componentes se comprueban con el compilador y en web.

## Ajuste al implementar

- `YaVoy_FRONT/app.json`: `web.output` pasa de `"server"` a `"single"`. Con `server`, el HTML inicial lo renderiza el servidor sin `prefers-color-scheme` y la hidratación deja la paleta clara cuando el sistema está en oscuro. La app es solo Android; la web solo sirve para verificar. El mapa no menciona el modo de salida, así que no cambia.

## Verificación

Fecha: 2026-12-09. Comprobaciones desde `YaVoy_FRONT`, con `npx expo start --web --port 8081` para las de navegador.

1. Cumplido. `npm run typecheck` termina con código 0 y `npm run lint` con código 0.
2. Cumplido. `__tests__/tema-paleta.test.ts`: `elegirPaleta("dark")` devuelve la paleta oscura; `"light"`, `null` y `undefined` devuelven la clara.
3. Cumplido. Mismo archivo: todos los valores son `#RRGGBB` y ambas paletas tienen las mismas claves.
4. Cumplido. Mismo archivo: `contraste` da 21 para negro/blanco, 1 para blanco/blanco, es simétrica y lanza `Error` con formatos no válidos.
5. Cumplido. Mismo archivo: los seis pares superan 4.5 en ambas paletas.
6. Cumplido. `__tests__/tema-textos.test.ts`: `interpolar` (valor, repetición, sin marcadores, error por valor ausente, sobrantes). El `@ts-expect-error` del marcador sin valor lo valida `npm run typecheck`.
7. Cumplido. Mismo archivo: `elegirVariante` con `azar` inyectado, una sola variante sin llamar a `azar`, y sin `azar`.
8. Cumplido. Mismo archivo: cadenas no vacías y mismos marcadores en las variantes de cada entrada.
9. Cumplido. Mismo archivo: al menos 2 variantes en `humor`, `app.nombre` igual a «Ya Voy» y claves de `general` y `humor`.
10. Cumplido. Mismo archivo: todas las claves cumplen `/^[a-z][a-zA-Z0-9]*$/`.
11. Cumplido. `npm test`: 6 suites y 73 tests pasan, código 0, incluido `entorno.test.ts`.
12. Cumplido. `grep` sobre `src/app` y `src/componentes` no encuentra `#RRGGBB` ni «Ya Voy». Fuera de `textos.ts`, «Ya Voy» solo aparece en `app.json`.
13. Cumplido en la web con `web.output: "single"`. Carga directa en oscuro (recarga con emulación `dark`): fondo `rgb(26, 20, 32)` y texto `rgb(252, 244, 239)`. Carga directa en claro: fondo `rgb(255, 248, 243)` y texto `rgb(43, 29, 23)`. La consola no muestra errores de hidratación ni de otro tipo.
14. Cumplido con una ruta temporal que se borró después. `Boton` primario, secundario y deshabilitado usan los colores de la paleta en ambos modos, con carga directa. El deshabilitado tiene `aria-disabled="true"` y opacidad 0.5. Pulsar el primario con el ratón suma 1 en el contador. Un clic despachado sobre el deshabilitado no llama a `onPress` (el contador sigue en 1). La consola no muestra errores.
15. Limitación, no verificable en web. `(dispositivo)`: el modo del sistema en Android, la barra de estado y el development build requieren ENT-002 y el móvil del usuario. Según la decisión del 2026-12-09 no impide el cierre. En el navegador solo se comprueba el cambio de paleta con `prefers-color-scheme`.

Limitaciones anotadas: `StatusBar style="auto"` no se puede ver en web; el criterio 15 depende de ENT-002 y del Android del usuario.

Hallazgo no incorporado: `src/tema/textosDiferencia.ts` (FE-003) queda fuera de `textos.ts`, como excluye la spec. La frase «Todos los textos de la app viven en textos.ts» es más amplia que esa exclusión; se documenta en `specs/mapa.md`.
