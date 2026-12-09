import { useGoBack } from '@/navigation/useGoBack';

import { WorkshopScreen } from '@/components/WorkshopScreen';

export default function WorkshopRoute() {
  const goBack = useGoBack();
  return <WorkshopScreen onDone={goBack} />;
}
