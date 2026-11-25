import { Redirect, Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useOnboardingStore } from '@/onboarding';
import { colors } from '@/theme/colors';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { palette } from '@/theme/palette';

function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return (
    <View style={styles.iconSlot}>
      {focused ? <View style={styles.activeDisc} testID="tab-active-disc" /> : null}
      <Text style={[styles.icon, { color: focused ? colors.text : colors.textMuted }]}>
        {emoji}
      </Text>
    </View>
  );
}

export default function TabsLayout() {
  const hydrated = useOnboardingStore((state) => state.hydrated);
  const completed = useOnboardingStore((state) => state.completed);
  // First run only: a child who has not met Sprout yet starts at the welcome, never mid-map.
  if (hydrated && !completed) {
    return <Redirect href="/welcome" />;
  }
  return (
    <Tabs
      initialRouteName="world"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: styles.tabBar,
        tabBarItemStyle: styles.tabItem,
        tabBarLabelStyle: styles.tabLabel,
        sceneStyle: styles.scene,
        tabBarHideOnKeyboard: true,
      }}
    >
      {/*
        The world is the app's entry point, not a menu. `initialRouteName` makes WORLD what a child
        lands on at cold launch, so "what do I do now" has one answer instead of three tabs.
      */}
      <Tabs.Screen
        name="world"
        options={{
          title: 'WORLD',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🌍" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="discover"
        options={{
          title: 'DISCOVER',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🧭" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: 'ME',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🌱" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  scene: {
    backgroundColor: colors.background,
  },
  tabBar: {
    backgroundColor: palette.gameAbyss,
    borderTopWidth: 0,
    height: 72,
    paddingTop: 8,
    paddingBottom: 8,
    elevation: 0,
    shadowOpacity: 0,
  },
  tabItem: {
    paddingVertical: 2,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  iconSlot: {
    width: 40,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDisc: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: hexToRgba(palette.gameBlue, 0.4),
    borderWidth: 1,
    borderColor: hexToRgba(palette.gameBlueBright, 0.35),
    ...glowStyle({ color: palette.gameBlueBright, radius: 8, opacity: 0.25, elevation: 0 }),
  },
  icon: {
    fontSize: 20,
  },
});
