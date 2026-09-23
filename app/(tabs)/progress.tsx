import { EmptyState } from '@/components/state-views';
import { Screen } from '@/design-system/Screen';

export default function ProgressTab() {
  return (
    <Screen>
      <EmptyState
        title="Progress is coming soon"
        message="Kids' progress and achievements arrive in a later stage."
      />
    </Screen>
  );
}
