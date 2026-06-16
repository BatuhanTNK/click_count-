import { useCallback } from 'react';
import * as Haptics from 'expo-haptics';
import { useCounterStore } from '../store/counterStore';

export function useHaptics() {
  const hapticsEnabled = useCounterStore((s) => s.hapticsEnabled);
  const setHapticsEnabled = useCounterStore((s) => s.setHapticsEnabled);

  const triggerHaptic = useCallback(
    async (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Medium) => {
      if (!hapticsEnabled) return;
      try {
        await Haptics.impactAsync(style);
      } catch (error) {
        // Haptic desteklemeyen cihazlarda sessizce devam et
        console.warn('Haptic feedback not available:', error);
      }
    },
    [hapticsEnabled]
  );

  const toggleHaptic = useCallback(() => {
    const nextVal = !hapticsEnabled;
    setHapticsEnabled(nextVal);
    return nextVal;
  }, [hapticsEnabled, setHapticsEnabled]);

  const getIsEnabled = useCallback(() => hapticsEnabled, [hapticsEnabled]);

  return { triggerHaptic, toggleHaptic, getIsEnabled };
}
