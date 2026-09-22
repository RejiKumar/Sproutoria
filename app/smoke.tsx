import { Fit, RiveFileFactory, RiveView, type RiveFile } from '@rive-app/react-native';
import { Canvas, RoundedRect } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { env, envLabel } from '@/config/env';
import { contentProvider } from '@/data';

function SkiaSample() {
  return (
    <Canvas style={styles.sampleBox}>
      <RoundedRect x={24} y={24} width={112} height={112} r={20} color="#3FA66B" />
    </Canvas>
  );
}

function RiveSample() {
  const [file, setFile] = useState<RiveFile | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    RiveFileFactory.fromURL('https://cdn.rive.app/animations/vehicles.riv', undefined)
      .then((riveFile) => {
        if (active) setFile(riveFile);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (failed) {
    return <Text style={styles.note}>Rive sample unavailable (offline).</Text>;
  }
  if (!file) {
    return (
      <View style={styles.sampleBox}>
        <Text style={styles.note}>loading Rive…</Text>
      </View>
    );
  }
  return (
    <View style={styles.sampleBox}>
      <RiveView file={file} fit={Fit.Contain} style={styles.riveBox} />
    </View>
  );
}

function ReanimatedSample() {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(withSpring(1, { damping: 8, stiffness: 80 }), -1, false);
  }, [progress]);

  const style = useAnimatedStyle(() => ({
    transform:
      progress.value === 1 ? [{ translateY: 0 }] : [{ translateY: 48 - progress.value * 48 }],
    opacity: withTiming(progress.value, { duration: 400 }),
  }));

  return (
    <View style={styles.sampleBox}>
      <Animated.View style={[styles.pulseDot, style]} />
    </View>
  );
}

export default function SmokeScreen() {
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <Text style={styles.title}>DEV SMOKE SCREEN</Text>
      <Text style={styles.note}>
        Disposable diagnostic screen — delete before real screens land.
      </Text>
      <Text style={styles.info}>runtime env: {envLabel(env.appEnv)}</Text>
      <Text style={styles.info}>content pack: v{contentProvider.version}</Text>

      <Text style={styles.section}>Skia</Text>
      <SkiaSample />
      <Text style={styles.section}>Rive</Text>
      <RiveSample />
      <Text style={styles.section}>Reanimated</Text>
      <ReanimatedSample />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 24, gap: 8 },
  title: { fontSize: 18, fontWeight: '700' },
  note: { fontSize: 13, opacity: 0.6 },
  info: { fontSize: 13 },
  section: { fontSize: 15, fontWeight: '600', marginTop: 16 },
  sampleBox: {
    width: 160,
    height: 160,
    backgroundColor: '#F0F4F2',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  riveBox: { width: 120, height: 120 },
  pulseDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#208AEF',
  },
});
