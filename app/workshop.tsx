import { useRouter } from 'expo-router';

import { WorkshopScreen } from '@/components/WorkshopScreen';

export default function WorkshopRoute() {
  const router = useRouter();
  const goBack = () => router.back();
  return <WorkshopScreen onDone={goBack} />;
}
