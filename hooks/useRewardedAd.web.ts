import { useState, useCallback } from 'react';

export function useRewardedAd(onEarnedReward: () => void) {
  const [adLoaded] = useState(true);
  const [isUnlocking, setIsUnlocking] = useState(false);

  const showAd = useCallback(() => {
    setIsUnlocking(true);
    setTimeout(() => {
      onEarnedReward();
      setIsUnlocking(false);
    }, 1500);
  }, [onEarnedReward]);

  const loadAd = useCallback(() => {}, []);

  return {
    adLoaded,
    isUnlocking,
    showAd,
    loadAd,
    setIsUnlocking,
  };
}
