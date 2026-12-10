import { Stack } from 'expo-router';

import { BorradorProveedor } from '@/asistente/BorradorContexto';

export default function LayoutPlan() {
  return (
    <BorradorProveedor>
      <Stack screenOptions={{ headerShown: false }} />
    </BorradorProveedor>
  );
}
