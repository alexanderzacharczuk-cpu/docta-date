import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { colores, fuentes } from '../../lib/theme';

function Icono({ simbolo, color }: { simbolo: string; color: import("react-native").ColorValue }) {
  return <Text style={{ fontSize: 20, color }}>{simbolo}</Text>;
}

export default function LayoutTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colores.rojo,
        tabBarInactiveTintColor: colores.textoSuave,
        tabBarLabelStyle: { fontFamily: fuentes.textoFuerte, fontSize: 12 },
        tabBarStyle: { backgroundColor: colores.blanco, borderTopColor: colores.borde },
      }}
    >
      <Tabs.Screen name="descubrir" options={{ title: 'Descubrir', tabBarIcon: ({ color }) => <Icono simbolo="♥" color={color} /> }} />
      <Tabs.Screen name="matches" options={{ title: 'Matches', tabBarIcon: ({ color }) => <Icono simbolo="✉" color={color} /> }} />
      <Tabs.Screen name="yo" options={{ title: 'Yo', tabBarIcon: ({ color }) => <Icono simbolo="☺" color={color} /> }} />
    </Tabs>
  );
}
