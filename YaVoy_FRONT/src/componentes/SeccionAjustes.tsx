import { type JSX, useEffect, useState } from "react";
import { View } from "react-native";

import { type ErrorMinutos, RANGOS, validarAjustes } from "@/calculo/ajustes";
import { Boton } from "@/componentes/Boton";
import { CampoMinutos, textoErrorMinutos } from "@/componentes/CampoMinutos";
import { Mensaje } from "@/componentes/Mensaje";
import { Tarjeta } from "@/componentes/Tarjeta";
import { Texto } from "@/componentes/Texto";
import { TituloSeccion } from "@/componentes/TituloSeccion";
import { abrirBase } from "@/datos/abrirBase";
import { crearRepositorio } from "@/datos/repositorio";
import { textos } from "@/tema/textos";
import { useTema } from "@/tema/useTema";

type ErroresAjustes = { margenMin?: ErrorMinutos; preavisoMin?: ErrorMinutos };

export function SeccionAjustes(): JSX.Element {
  const { espaciado } = useTema();
  const [margen, setMargen] = useState("");
  const [preaviso, setPreaviso] = useState("");
  const [errores, setErrores] = useState<ErroresAjustes>({});
  const [aviso, setAviso] = useState<string | null>(null);

  // Margen y preaviso se leen solo al montar: al volver de un destino no deben pisar lo escrito sin guardar.
  useEffect(() => {
    let vigente = true;
    async function cargar() {
      try {
        const repo = crearRepositorio(await abrirBase());
        const ajustes = await repo.ajustes.leer();
        if (vigente) {
          setMargen(String(ajustes.margenMin));
          setPreaviso(String(ajustes.preavisoMin));
        }
      } catch (error) {
        console.error(error);
        if (vigente) {
          setAviso(textos.ajustes.errorCargar);
        }
      }
    }
    cargar();
    return () => {
      vigente = false;
    };
  }, []);

  function cambiarMargen(texto: string) {
    setMargen(texto);
    setErrores((e) => ({ ...e, margenMin: undefined }));
    setAviso(null);
  }

  function cambiarPreaviso(texto: string) {
    setPreaviso(texto);
    setErrores((e) => ({ ...e, preavisoMin: undefined }));
    setAviso(null);
  }

  async function guardar() {
    const resultado = validarAjustes({ margen, preaviso });
    if (!resultado.ok) {
      setErrores(resultado.errores);
      setAviso(null);
      return;
    }
    setErrores({});
    try {
      const repo = crearRepositorio(await abrirBase());
      const guardados = await repo.ajustes.guardar(resultado.ajustes);
      setMargen(String(guardados.margenMin));
      setPreaviso(String(guardados.preavisoMin));
      setAviso(textos.ajustes.guardado);
    } catch (error) {
      console.error(error);
      setAviso(textos.ajustes.errorGuardar);
    }
  }

  return (
    <View style={{ gap: espaciado.s }}>
      <TituloSeccion texto={textos.perfil.seccionMargenes} />
      <Tarjeta tono="marcada" style={{ gap: espaciado.l, padding: espaciado.l }}>
        <View style={{ gap: espaciado.xs }}>
          <CampoMinutos
            etiqueta={textos.ajustes.margen}
            valor={margen}
            onCambio={cambiarMargen}
            rango={RANGOS.margenMin}
            error={errores.margenMin ? textoErrorMinutos(errores.margenMin, RANGOS.margenMin) : undefined}
          />
          <Texto variante="pequeno" color="textoSuave">
            {textos.ajustes.margenAyuda}
          </Texto>
        </View>
        <View style={{ gap: espaciado.xs }}>
          <CampoMinutos
            etiqueta={textos.ajustes.preaviso}
            valor={preaviso}
            onCambio={cambiarPreaviso}
            rango={RANGOS.preavisoMin}
            error={
              errores.preavisoMin ? textoErrorMinutos(errores.preavisoMin, RANGOS.preavisoMin) : undefined
            }
          />
          <Texto variante="pequeno" color="textoSuave">
            {textos.ajustes.preavisoAyuda}
          </Texto>
        </View>
        {aviso ? <Mensaje tono={aviso === textos.ajustes.guardado ? "info" : "error"} texto={aviso} /> : null}
        <Boton titulo={textos.general.guardar} onPress={guardar} />
      </Tarjeta>
    </View>
  );
}
