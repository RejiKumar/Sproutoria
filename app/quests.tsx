import { useGoBack } from '@/navigation/useGoBack';

import { QuestScreen } from '@/components/QuestScreen';

export default function QuestsRoute() {
  const goBack = useGoBack();
  return <QuestScreen onBack={goBack} />;
}
