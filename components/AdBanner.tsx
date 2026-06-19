import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Constants from 'expo-constants';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';

const isExpoGo = Constants.appOwnership === 'expo';

let BannerAd: any = null;
let BannerAdSize: any = null;
let TestIds: any = null;

try {
  if (!isExpoGo) {
    const lib = require('react-native-google-mobile-ads');
    BannerAd = lib.BannerAd;
    BannerAdSize = lib.BannerAdSize;
    TestIds = lib.TestIds;
  }
} catch (error) {
  console.warn('Google Mobile Ads could not be required in AdBanner.tsx:', error);
}

export default function AdBanner() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  if (!isExpoGo && BannerAd && BannerAdSize && TestIds) {
    return (
      <View style={styles.adContainer}>
        <BannerAd
          // ⚠️ TODO: Production'a çıkmadan önce gerçek banner ID ile değiştirin!
          unitId={__DEV__ ? TestIds.BANNER : 'ca-app-pub-XXXXX/ZZZZZ'}
          size={BannerAdSize.BANNER}
          requestOptions={{
            requestNonPersonalizedAdsOnly: true,
          }}
          onAdFailedToLoad={(error: any) => {
            console.warn('Banner Ad failed to load:', error);
          }}
        />
      </View>
    );
  }

  return (
    <View style={[styles.adPlaceholder, { backgroundColor: colors.border }]}>
      <Text style={[styles.adPlaceholderText, { color: colors.subtext }]}>
        {t('adPlaceholder')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  adContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    width: '100%',
  },
  adPlaceholder: {
    height: 60,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  adPlaceholderText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
