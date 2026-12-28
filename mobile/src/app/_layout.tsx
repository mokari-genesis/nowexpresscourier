import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'

import { SessionProvider, useSession } from '@/features/auth/session-provider'
import { IntakeProvider } from '@/features/intake/intake-provider'
import { colors } from '@/shared/theme'

SplashScreen.preventAutoHideAsync().catch(() => {})

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient())

  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <IntakeProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </IntakeProvider>
      </SessionProvider>
    </QueryClientProvider>
  )
}

function RootNavigator() {
  const { user, restoring } = useSession()
  const role = user?.role ?? null

  useEffect(() => {
    if (!restoring) SplashScreen.hideAsync().catch(() => {})
  }, [restoring])

  if (restoring) return null

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        headerTintColor: colors.brand,
        headerTitleStyle: { color: colors.ink, fontWeight: '600' },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'client'}>
        <Stack.Screen name="client" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'warehouse'}>
        <Stack.Screen name="index" />
        <Stack.Screen
          name="manifests"
          options={{
            presentation: 'modal',
            contentStyle: { backgroundColor: colors.surface },
          }}
        />
        <Stack.Screen
          name="scan"
          options={{ animation: 'fade', contentStyle: { backgroundColor: '#000' } }}
        />
        <Stack.Screen
          name="review"
          options={{
            headerShown: true,
            title: 'Revisar datos',
            headerBackTitle: 'Retomar',
          }}
        />
        <Stack.Screen
          name="capture"
          options={{
            presentation: 'fullScreenModal',
            animation: 'fade',
            contentStyle: { backgroundColor: '#000' },
          }}
        />
        <Stack.Screen
          name="customer-search"
          options={{
            presentation: 'modal',
            contentStyle: { backgroundColor: colors.surface },
          }}
        />
        <Stack.Screen name="success" options={{ gestureEnabled: false }} />
        <Stack.Screen name="read-error" />
      </Stack.Protected>
    </Stack>
  )
}
