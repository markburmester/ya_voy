import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type JSX,
  type ReactNode,
} from "react";
import { BackHandler, Keyboard, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { espacioBajoCaja } from "@/calculo/cajaTeclado";
import { Texto } from "@/componentes/Texto";
import { textos } from "@/tema/textos";
import { useTema } from "@/tema/useTema";

type Peticion = {
  id: string;
  etiqueta: string;
  valor: string;
  onCambio: (texto: string) => void;
  placeholder?: string;
  numerico: boolean;
};

type CajaTeclado = {
  idActivo: string | null;
  abrir: (peticion: Peticion) => void;
  cerrar: (id: string) => void;
};

const Contexto = createContext<CajaTeclado | null>(null);

export function useCajaTeclado(): CajaTeclado {
  const caja = useContext(Contexto);
  if (!caja) {
    throw new Error("useCajaTeclado necesita CajaTecladoProveedor");
  }
  return caja;
}

export function CajaTecladoProveedor({ children }: { children: ReactNode }): JSX.Element {
  const [peticion, setPeticion] = useState<Peticion | null>(null);
  const cerrar = useCallback(
    (id: string) => setPeticion((actual) => (actual?.id === id ? null : actual)),
    [],
  );
  const idActivo = peticion?.id ?? null;
  const caja = useMemo(() => ({ idActivo, abrir: setPeticion, cerrar }), [idActivo, cerrar]);

  return (
    <Contexto.Provider value={caja}>
      <View style={{ flex: 1 }}>
        {children}
        {peticion ? <Capa key={peticion.id} peticion={peticion} cerrar={cerrar} /> : null}
      </View>
    </Contexto.Provider>
  );
}

function tecladoVisible(): number | null {
  return Keyboard.isVisible() ? (Keyboard.metrics()?.screenY ?? null) : null;
}

// Borde superior del teclado, o null si no se ve. `alOcultar` solo salta si antes se ha mostrado.
function useYTeclado(alOcultar: () => void): number | null {
  const [y, setY] = useState<number | null>(tecladoVisible);

  useEffect(() => {
    if (Platform.OS === "web") {
      // En web no hay eventos de teclado: el navegador encoge la zona visible.
      const zona = window.visualViewport;
      if (!zona) return;
      const medir = () => setY(zona.offsetTop + zona.height);
      medir();
      zona.addEventListener("resize", medir);
      zona.addEventListener("scroll", medir);
      return () => {
        zona.removeEventListener("resize", medir);
        zona.removeEventListener("scroll", medir);
      };
    }
    let mostrado = false;
    const alMostrar = Keyboard.addListener("keyboardDidShow", (evento) => {
      mostrado = true;
      setY(evento.endCoordinates.screenY);
    });
    const alEsconder = Keyboard.addListener("keyboardDidHide", () => {
      setY(null);
      if (mostrado) alOcultar();
    });
    return () => {
      alMostrar.remove();
      alEsconder.remove();
    };
  }, [alOcultar]);

  return y;
}

// Capa en la ventana principal y no un `Modal`: en Android el Modal es otra ventana y los
// eventos de teclado se miden sobre la principal.
function Capa({
  peticion,
  cerrar,
}: {
  peticion: Peticion;
  cerrar: (id: string) => void;
}): JSX.Element {
  const { paleta, espaciado, radios, tipografia, anchoMaximo } = useTema();
  const margenes = useSafeAreaInsets();
  const { id, etiqueta, onCambio, placeholder, numerico } = peticion;
  const [texto, setTexto] = useState(peticion.valor);
  const [altoCapa, setAltoCapa] = useState<number | null>(null);

  const cerrarCaja = useCallback(() => cerrar(id), [cerrar, id]);
  const yTeclado = useYTeclado(cerrarCaja);

  useEffect(() => {
    const atras = BackHandler.addEventListener("hardwareBackPress", () => {
      cerrarCaja();
      return true;
    });
    return () => atras.remove();
  }, [cerrarCaja]);

  function cambiar(nuevo: string) {
    setTexto(nuevo);
    onCambio(nuevo);
  }

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          justifyContent: "flex-end",
          paddingBottom:
            altoCapa === null ? margenes.bottom : espacioBajoCaja(altoCapa, yTeclado, margenes.bottom),
        },
      ]}
      onLayout={(evento) => setAltoCapa(evento.nativeEvent.layout.height)}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={textos.cajaTeclado.cerrar}
        onPress={cerrarCaja}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={{
          backgroundColor: paleta.superficieAlterna,
          borderTopWidth: 2,
          borderColor: paleta.tinta,
          paddingHorizontal: espaciado.m,
          paddingVertical: espaciado.s,
        }}
      >
        <View style={{ width: "100%", maxWidth: anchoMaximo, alignSelf: "center", gap: espaciado.xs }}>
          <Texto variante="pequeno" style={{ fontWeight: "800" }}>
            {etiqueta}
          </Texto>
          <View style={{ flexDirection: "row", alignItems: "center", gap: espaciado.s }}>
            <TextInput
              autoFocus
              accessibilityLabel={etiqueta}
              value={texto}
              onChangeText={cambiar}
              onSubmitEditing={cerrarCaja}
              returnKeyType="done"
              keyboardType={numerico ? "number-pad" : "default"}
              placeholder={placeholder}
              placeholderTextColor={paleta.textoSuave}
              style={{
                flex: 1,
                minWidth: 0,
                minHeight: 48,
                borderWidth: 2,
                borderColor: paleta.enfasis,
                borderRadius: radios.esquina,
                paddingHorizontal: espaciado.m - 1,
                backgroundColor: paleta.superficie,
                color: paleta.texto,
                fontSize: tipografia.cuerpo.fontSize,
                outlineWidth: 0,
              }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={textos.cajaTeclado.listo}
              onPress={cerrarCaja}
              style={({ pressed }) => ({
                width: 48,
                height: 48,
                borderRadius: radios.redondo,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: paleta.primario,
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <View
                style={{
                  width: 10,
                  height: 18,
                  marginTop: -4,
                  borderRightWidth: 3,
                  borderBottomWidth: 3,
                  borderColor: paleta.sobrePrimario,
                  transform: [{ rotate: "45deg" }],
                }}
              />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}
