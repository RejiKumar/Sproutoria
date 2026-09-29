import { useRouter } from 'expo-router';

import { TeachScreen } from '@/components/TeachScreen';
import { useActiveChild } from '@/parents';
import { useProgressionStore } from '@/state/progressionStore';

export default function TeachRoute() {
  const router = useRouter();
  const goBack = () => router.back();
  const { activeChildId } = useActiveChild();
  const recordTeachCompletion = useProgressionStore((state) => state.recordTeachCompletion);

  return (
    <TeachScreen
      sequenceId="count-together"
      onFinish={(sequenceId) => recordTeachCompletion(sequenceId, activeChildId)}
      onDone={goBack}
    />
  );
}
