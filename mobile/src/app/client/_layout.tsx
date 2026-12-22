import { Stack } from 'expo-router'

import { colors } from '@/shared/theme'

export default function ClientLayout() {
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: colors.background },
        headerTintColor: colors.brand,
        headerTitleStyle: { color: colors.ink, fontWeight: '600' },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="package/[id]"
        options={{ title: 'Detalle del paquete', headerBackTitle: 'Paquetes' }}
      />
    </Stack>
  )
}
