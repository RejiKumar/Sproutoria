import { useRouter } from 'expo-router';

import { QuestScreen } from '@/components/QuestScreen';

export default function QuestsRoute() {
  const router = useRouter();
  const goBack = () => router.back();
  return <QuestScreen onBack={goBack} />;
}
