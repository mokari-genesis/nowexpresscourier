import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router/js-tabs'
import type { ColorValue } from 'react-native'

import { colors } from '@/shared/theme'

type IconName = keyof typeof Ionicons.glyphMap

function tabIcon(name: IconName, focusedName: IconName) {
  return function TabIcon({
    focused,
    color,
    size,
  }: {
    focused: boolean
    color: ColorValue
    size: number
  }) {
    return (
      <Ionicons
        name={focused ? focusedName : name}
        color={typeof color === 'string' ? color : undefined}
        size={size}
      />
    )
  }
}

export default function ClientTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.subtle,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Mi cuenta', tabBarIcon: tabIcon('home-outline', 'home') }}
      />
      <Tabs.Screen
        name="packages"
        options={{ title: 'Mis paquetes', tabBarIcon: tabIcon('cube-outline', 'cube') }}
      />
      <Tabs.Screen
        name="prealert"
        options={{
          title: 'Pre-alertar',
          tabBarIcon: tabIcon('add-circle-outline', 'add-circle'),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Perfil',
          tabBarIcon: tabIcon('person-circle-outline', 'person-circle'),
        }}
      />
    </Tabs>
  )
}
