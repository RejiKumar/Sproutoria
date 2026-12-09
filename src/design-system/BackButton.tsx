import { BackControl } from '@/design-system/BackControl';
import { useGoBack } from '@/navigation/useGoBack';

/** Back control for screens that simply return to the previous screen (or the world). */
export function BackButton() {
  return <BackControl onPress={useGoBack()} />;
}
