import { Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { glowStyle, hexToRgba } from '@/theme/glow';
import { radii } from '@/theme/radii';

const TAB_TONES: Record<string, string> = {
  index: colors.accentSky,
  world: colors.accentLeaf,
  play: colors.accentSun,
  progress: colors.accentGrape,
};

function TabIcon({ route, emoji, focused }: { route: string; emoji: string; focused: boolean }) {
  const tone = TAB_TONES[route] ?? colors.primary;
  return (
    <View
      style={[
        styles.iconWrap,
        focused && [
          styles.iconActive,
          {
            borderColor: tone,
            backgroundColor: hexToRgba(tone, 0.18),
          },
          glowStyle({ color: tone, radius: 14, opacity: focused ? 0.6 : 0 }),
        ],
      ]}
    >
      <Text style={[styles.icon, { opacity: focused ? 1 : 0.6 }]}>{emoji}</Text>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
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
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => <TabIcon route="index" emoji="🏠" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="world"
        options={{
          title: 'World',
          tabBarIcon: ({ focused }) => <TabIcon route="world" emoji="🌍" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="play"
        options={{
          title: 'Play',
          tabBarIcon: ({ focused }) => <TabIcon route="play" emoji="🎮" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Progress',
          tabBarIcon: ({ focused }) => <TabIcon route="progress" emoji="🏆" focused={focused} />,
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
    backgroundColor: colors.backgroundAlt,
    borderTopWidth: 1,
    borderTopColor: hexToRgba(colors.border, 0.5),
    height: 68,
    paddingTop: 6,
    elevation: 0,
    shadowOpacity: 0,
  },
  tabItem: {
    paddingVertical: 4,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  iconActive: {
    borderWidth: 2,
  },
  icon: {
    fontSize: 21,
  },
});
