import { useRouter } from 'expo-router';

import { EmptyState } from '@/components/state-views';
import { Screen } from '@/design-system/Screen';

export default function PlayTab() {
  const router = useRouter();
  return (
    <Screen>
      <EmptyState
        title="Games arrive in a later stage"
        message="Head to the World tab to see what's ready to explore."
        actionLabel="View World"
        onAction={() => router.push('/world')}
      />
    </Screen>
  );
}
