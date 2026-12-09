import { StyleSheet, Text, View } from "react-native";

export default function Inicio() {
  return (
    <View style={estilos.contenedor}>
      <Text style={estilos.titulo}>Ya Voy</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  titulo: {
    fontSize: 32,
    fontWeight: "bold",
  },
});
