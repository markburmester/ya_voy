import { Pantalla } from "@/componentes/Pantalla";
import { Texto } from "@/componentes/Texto";
import { textos } from "@/tema/textos";

export default function Inicio() {
  return (
    <Pantalla style={{ alignItems: "center", justifyContent: "center" }}>
      <Texto variante="titulo">{textos.app.nombre}</Texto>
    </Pantalla>
  );
}
