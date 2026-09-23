import { useRouter } from 'expo-router';

import { EmptyState } from '@/components/state-views';

export default function PlayTab() {
  const router = useRouter();
  return (
    <EmptyState
      title="Games arrive in a later stage"
      message="Head to the World tab to see what's ready to explore."
      actionLabel="View World"
      onAction={() => router.push('/world')}
    />
  );
}
