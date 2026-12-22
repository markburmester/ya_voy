import type { JSX } from "react";

import { Texto } from "@/componentes/Texto";

export function TituloSeccion({ texto }: { texto: string }): JSX.Element {
  return (
    <Texto variante="titulo" accessibilityRole="header" style={{ fontSize: 20, lineHeight: 26 }}>
      {texto}
    </Texto>
  );
}
