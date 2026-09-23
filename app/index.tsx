import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAuth, useAuthActions } from '@/auth';
import { ParentGate } from '@/components/parent-gate';
import {
  AGE_BANDS,
  AVATAR_IDS,
  canAddChild,
  useActiveChild,
  useChildProfiles,
  useCreateChild,
  useDeleteChild,
  validateChildProfile,
} from '@/parents';

function AddChildForm() {
  const { data: children = [], isLoading } = useChildProfiles();
  const { mutateAsync: createChild, isPending } = useCreateChild();

  const [nickname, setNickname] = useState('');
  const [avatarId, setAvatarId] = useState<string>(AVATAR_IDS[0]);
  const [ageBand, setAgeBand] = useState<string>(AGE_BANDS[0]);
  const [error, setError] = useState<string | null>(null);

  if (isLoading) {
    return <ActivityIndicator style={styles.form} color="#3FA66B" />;
  }

  const atCap = !canAddChild(children.length);

  async function onSubmit() {
    const validation = validateChildProfile({ nickname, avatarId, ageBand });
    if (!validation.ok) {
      setError(validation.errors[0]?.message ?? 'Please fix the form.');
      return;
    }
    const result = await createChild(validation.input);
    if (result.error) {
      setError(result.error.message);
      return;
    }
    setNickname('');
    setError(null);
  }

  if (atCap) {
    return <Text style={styles.capNote}>A parent can have up to 3 child profiles.</Text>;
  }

  return (
    <View style={styles.form}>
      <Text style={styles.formTitle}>Add a child profile</Text>
      <TextInput
        style={styles.input}
        placeholder="Nickname"
        maxLength={24}
        value={nickname}
        onChangeText={setNickname}
      />

      <Text style={styles.fieldLabel}>Avatar</Text>
      <View style={styles.avatarRow}>
        {AVATAR_IDS.map((id) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={`Avatar ${id}`}
            onPress={() => setAvatarId(id)}
            style={[styles.avatarPill, avatarId === id && styles.avatarPillActive]}
          >
            <Text style={styles.avatarEmoji}>{id.replace('sprout-', '')}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.fieldLabel}>Age band</Text>
      <View style={styles.avatarRow}>
        {AGE_BANDS.map((band) => (
          <Pressable
            key={band}
            accessibilityRole="button"
            onPress={() => setAgeBand(band)}
            style={[styles.avatarPill, ageBand === band && styles.avatarPillActive]}
          >
            <Text style={styles.avatarEmoji}>{band}</Text>
          </Pressable>
        ))}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable
        accessibilityRole="button"
        disabled={isPending}
        onPress={onSubmit}
        style={[styles.button, isPending && styles.buttonDisabled]}
      >
        {isPending ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Add child</Text>
        )}
      </Pressable>
    </View>
  );
}

function ChildList() {
  const { data: children = [], isLoading, isError } = useChildProfiles();
  const { activeChildId, setActiveChild } = useActiveChild();
  const { mutateAsync: deleteChild, isPending } = useDeleteChild();

  if (isLoading) {
    return <ActivityIndicator color="#3FA66B" />;
  }

  if (isError) {
    return <Text style={styles.error}>Could not load children. Pull to retry.</Text>;
  }

  if (children.length === 0) {
    return <Text style={styles.empty}>No child profiles yet.</Text>;
  }

  return (
    <View style={styles.childList}>
      {children.map((child) => {
        const active = child.childId === activeChildId;
        return (
          <Pressable
            key={child.childId}
            accessibilityRole="button"
            onPress={() => setActiveChild(active ? null : child.childId)}
            style={[styles.childCard, active && styles.childCardActive]}
          >
            <Text style={styles.childEmoji}>{child.avatarId.replace('sprout-', '')}</Text>
            <View style={styles.childInfo}>
              <Text style={styles.childName}>{child.nickname}</Text>
              <Text style={styles.childMeta}>
                {child.ageBand} · avatar {child.avatarId}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={isPending}
              onPress={() => deleteChild(child.childId)}
              style={styles.deleteButton}
            >
              <Text style={styles.deleteText}>Remove</Text>
            </Pressable>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function ParentHomeScreen() {
  const auth = useAuth();
  const { signOut } = useAuthActions();

  return (
    <ParentGate>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Parent area</Text>
          <Text style={styles.subtitle}>Signed in as {auth.email ?? 'parent'}</Text>
          <Pressable accessibilityRole="button" onPress={signOut} style={styles.signOut}>
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>

        <ChildList />
        <AddChildForm />
      </ScrollView>
    </ParentGate>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 24, gap: 24 },
  header: { gap: 4 },
  title: { fontSize: 24, fontWeight: '700' },
  subtitle: { fontSize: 14, opacity: 0.7 },
  signOut: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#C7D1CB',
  },
  signOutText: { fontSize: 13, fontWeight: '600', color: '#3A4A42' },
  childList: { gap: 8 },
  childCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E6E2',
    backgroundColor: '#FAFCFA',
  },
  childCardActive: { borderColor: '#3FA66B', backgroundColor: '#EFFAF2' },
  childEmoji: { fontSize: 26, width: 40, textAlign: 'center' },
  childInfo: { flex: 1 },
  childName: { fontSize: 16, fontWeight: '600' },
  childMeta: { fontSize: 12, opacity: 0.6 },
  deleteButton: { padding: 6 },
  deleteText: { color: '#B3261E', fontSize: 12, fontWeight: '600' },
  empty: { fontSize: 14, opacity: 0.6, fontStyle: 'italic' },
  form: { gap: 10 },
  formTitle: { fontSize: 16, fontWeight: '700' },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#3A4A42' },
  input: {
    borderWidth: 1,
    borderColor: '#C7D1CB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  avatarRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  avatarPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#DDE3E0',
    backgroundColor: '#FFFFFF',
  },
  avatarPillActive: { borderColor: '#3FA66B', backgroundColor: '#EFFAF2' },
  avatarEmoji: { fontSize: 13, fontWeight: '600', color: '#3A4A42' },
  error: { color: '#B3261E', fontSize: 13 },
  capNote: { fontSize: 14, color: '#6A716C' },
  button: {
    backgroundColor: '#3FA66B',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});
