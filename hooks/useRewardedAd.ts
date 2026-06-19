import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import Constants from 'expo-constants';
import { useTranslation } from './useTranslation';

const isExpoGo = Constants.appOwnership === 'expo';

let RewardedAd: any = null;
let RewardedAdEventType: any = null;
let AdEventType: any = null;
let TestIds: any = null;
let rewardedAdInstance: any = null;

if (!isExpoGo) {
  try {
    const lib = require('react-native-google-mobile-ads');
    RewardedAd = lib.RewardedAd;
    RewardedAdEventType = lib.RewardedAdEventType;
    AdEventType = lib.AdEventType;
    TestIds = lib.TestIds;

    const adUnitId = __DEV__ ? TestIds.REWARDED : 'ca-app-pub-3940256099942544/5224354917';
    rewardedAdInstance = RewardedAd.createForAdRequest(adUnitId, {
      requestNonPersonalizedAdsOnly: true,
    });
  } catch (error) {
    console.warn('Google Mobile Ads could not be required in useRewardedAd.ts:', error);
  }
}

export function useRewardedAd(onEarnedReward: () => void) {
  const { t } = useTranslation();
  const [adLoaded, setAdLoaded] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);

  useEffect(() => {
    if (isExpoGo || !rewardedAdInstance) return;

    const unsubscribeLoaded = rewardedAdInstance.addAdEventListener(
      RewardedAdEventType.LOADED,
      () => {
        setAdLoaded(true);
      }
    );

    const unsubscribeFailed = rewardedAdInstance.addAdEventListener(
      AdEventType.ERROR,
      (error: any) => {
        console.warn('Rewarded Ad failed to load:', error);
        setAdLoaded(false);
      }
    );

    const unsubscribeEarned = rewardedAdInstance.addAdEventListener(
      RewardedAdEventType.EARNED_REWARD,
      () => {
        onEarnedReward();
      }
    );

    const unsubscribeClosed = rewardedAdInstance.addAdEventListener(
      AdEventType.CLOSED,
      () => {
        setAdLoaded(false);
        setIsUnlocking(false);
        rewardedAdInstance.load();
      }
    );

    rewardedAdInstance.load();

    return () => {
      unsubscribeLoaded();
      unsubscribeFailed();
      unsubscribeEarned();
      unsubscribeClosed();
    };
  }, [onEarnedReward]);

  const showAd = useCallback(() => {
    if (isExpoGo) {
      setIsUnlocking(true);
      setTimeout(() => {
        onEarnedReward();
        setIsUnlocking(false);
      }, 2000);
      return;
    }

    if (adLoaded && rewardedAdInstance) {
      setIsUnlocking(true);
      rewardedAdInstance.show();
    } else {
      Alert.alert(
        t('adNotReady'),
        t('adNotReadyDesc'),
        [
          { text: 'OK' },
          {
            text: t('reload'),
            onPress: () => {
              if (rewardedAdInstance) {
                rewardedAdInstance.load();
              }
            },
          },
        ]
      );
    }
  }, [adLoaded, onEarnedReward, t]);

  const loadAd = useCallback(() => {
    if (!isExpoGo && rewardedAdInstance) {
      rewardedAdInstance.load();
    }
  }, []);

  return {
    adLoaded,
    isUnlocking,
    showAd,
    loadAd,
    setIsUnlocking,
  };
}
