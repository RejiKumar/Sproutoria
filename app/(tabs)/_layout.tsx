import { Tabs } from 'expo-router';
import { StyleSheet, Text, type ColorValue } from 'react-native';

import { colors } from '@/theme/colors';

function TabIcon({ emoji, color }: { emoji: string; color: ColorValue }) {
  return <Text style={[styles.icon, { color }]}>{emoji}</Text>;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: styles.tabBar,
        sceneStyle: styles.scene,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarIcon: ({ color }) => <TabIcon emoji="🏠" color={color} /> }}
      />
      <Tabs.Screen
        name="world"
        options={{
          title: 'World',
          tabBarIcon: ({ color }) => <TabIcon emoji="🌍" color={color} />,
        }}
      />
      <Tabs.Screen
        name="play"
        options={{ title: 'Play', tabBarIcon: ({ color }) => <TabIcon emoji="🎮" color={color} /> }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Progress',
          tabBarIcon: ({ color }) => <TabIcon emoji="📈" color={color} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  icon: {
    fontSize: 20,
  },
  tabBar: {
    backgroundColor: colors.backgroundAlt,
    borderTopColor: colors.border,
  },
  scene: {
    backgroundColor: colors.background,
  },
});
