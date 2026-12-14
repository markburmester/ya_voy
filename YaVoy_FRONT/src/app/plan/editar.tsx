import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { useBorrador } from '@/asistente/BorradorContexto';
import { Pantalla } from '@/componentes/Pantalla';
import { Texto } from '@/componentes/Texto';
import { abrirBase } from '@/datos/abrirBase';
import { crearRepositorio } from '@/datos/repositorio';
import { useTema } from '@/tema/useTema';

export default function EditarPlan() {
  const { espaciado } = useTema();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { borrador, despachar } = useBorrador();
  const idPlan = id !== undefined && /^\d+$/.test(id) ? Number(id) : null;

  useEffect(() => {
    let vigente = true;
    (async () => {
      let plan = null;
      try {
        if (idPlan !== null) {
          plan = await crearRepositorio(await abrirBase()).planes.obtenerActivo();
        }
      } catch (error) {
        console.error(error);
      }
      if (!vigente) {
        return;
      }
      if (plan !== null && plan.id === idPlan) {
        despachar({ tipo: 'cargarPlan', plan });
      } else {
        router.replace('/plan-activo');
      }
    })();
    return () => {
      vigente = false;
    };
  }, [idPlan, despachar, router]);

  useEffect(() => {
    if (idPlan !== null && borrador.planId === idPlan) {
      router.replace('/plan/hora');
    }
  }, [borrador.planId, idPlan, router]);

  return (
    <Pantalla>
      <View style={{ padding: espaciado.l }}>
        <Texto color="textoSuave">…</Texto>
      </View>
    </Pantalla>
  );
}
