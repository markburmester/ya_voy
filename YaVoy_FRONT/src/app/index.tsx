import { useEffect, useState } from "react";
import { View } from "react-native";

import { lanzarAvisoDePrueba } from "@/avisos/pruebaAviso";
import { Boton } from "@/componentes/Boton";
import { Pantalla } from "@/componentes/Pantalla";
import { Texto } from "@/componentes/Texto";
import { abrirBase } from "@/datos/abrirBase";
import { crearRepositorio } from "@/datos/repositorio";
import { useTema } from "@/tema/useTema";
import { interpolar, textos } from "@/tema/textos";

async function contarTareas(): Promise<number> {
  const repo = crearRepositorio(await abrirBase());
  return (await repo.tareas.listar()).length;
}

export default function Inicio() {
  const { espaciado } = useTema();
  const [resultado, setResultado] = useState<string | null>(null);
  // Provisional: FE-005 retira el contador y el botón de prueba cuando el inicio tenga contenido real.
  const [tareasGuardadas, setTareasGuardadas] = useState<number | null>(null);

  useEffect(() => {
    contarTareas().then(setTareasGuardadas, console.error);
  }, []);

  async function probarAviso() {
    const estado = await lanzarAvisoDePrueba();
    setResultado(estado === "programado" ? textos.avisos.programado : textos.avisos.sinPermiso);
  }

  async function anadirTareaDePrueba() {
    const repo = crearRepositorio(await abrirBase());
    await repo.tareas.crear({ nombre: "Prueba", estimacionMin: 5 });
    setTareasGuardadas(await contarTareas());
  }

  return (
    <Pantalla style={{ alignItems: "center", justifyContent: "center", padding: espaciado.l }}>
      <Texto variante="titulo">{textos.app.nombre}</Texto>
      {tareasGuardadas !== null ? (
        <Texto style={{ marginTop: espaciado.l }}>
          {interpolar(textos.datos.tareasGuardadas, { n: tareasGuardadas })}
        </Texto>
      ) : null}
      <View style={{ marginTop: espaciado.m }}>
        <Boton titulo={textos.datos.anadirPrueba} onPress={anadirTareaDePrueba} />
      </View>
      <View style={{ marginTop: espaciado.l }}>
        <Boton titulo={textos.avisos.probar} onPress={probarAviso} />
      </View>
      {resultado ? <Texto variante="pequeno" style={{ marginTop: espaciado.m }}>{resultado}</Texto> : null}
    </Pantalla>
  );
}
