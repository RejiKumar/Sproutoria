import { PropsWithChildren, createContext, useContext, useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export const ReduceMotionContext = createContext<boolean>(false);

export function ReduceMotionProvider({ children }: PropsWithChildren) {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) {
          setReduceMotion(enabled);
        }
      })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return (
    <ReduceMotionContext.Provider value={reduceMotion}>{children}</ReduceMotionContext.Provider>
  );
}

export function useReduceMotion(): boolean {
  return useContext(ReduceMotionContext);
}
