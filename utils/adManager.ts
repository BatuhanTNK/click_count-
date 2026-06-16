import Constants from 'expo-constants';

const isExpoGo = Constants.appOwnership === 'expo';

let InterstitialAd: any = null;
let AdEventType: any = null;
let TestIds: any = null;
let interstitialInstance: any = null;

const adUnitId = __DEV__
  ? 'ca-app-pub-3940256099942544/1033173712' // Google Standard Interstitial Test ID
  : 'ca-app-pub-3940256099942544/1033173712'; // Canli reklam birimi buraya gelecek

let lastShowTime = 0;
const COOLDOWN_MS = 60000; // 1 dakika (60.000 ms) cooldown suresi

if (!isExpoGo) {
  try {
    const lib = require('react-native-google-mobile-ads');
    InterstitialAd = lib.InterstitialAd;
    AdEventType = lib.AdEventType;
    TestIds = lib.TestIds;

    const finalAdUnitId = __DEV__ ? TestIds.INTERSTITIAL : adUnitId;
    interstitialInstance = InterstitialAd.createForAdRequest(finalAdUnitId, {
      requestNonPersonalizedAdsOnly: true,
    });

    // Reklam kapatildiginda bir sonrakini arka planda otomatik yukle
    interstitialInstance.addAdEventListener(AdEventType.CLOSED, () => {
      interstitialInstance.load();
    });

    // Yukleme hatasi durumunda 10 saniye sonra tekrar dene
    interstitialInstance.addAdEventListener(AdEventType.ERROR, (error: any) => {
      console.warn('AdManager: Interstitial ad failed to load:', error);
      setTimeout(() => {
        if (interstitialInstance && !interstitialInstance.loaded) {
          interstitialInstance.load();
        }
      }, 10000);
    });

    // Ilk reklami yukle
    interstitialInstance.load();
  } catch (error) {
    console.warn('AdManager: Failed to initialize InterstitialAd:', error);
  }
}

/**
 * Zaman asimi kontrolu yaparak gecis reklamini gosterir.
 * @param force Cooldown suresini atlayip zorla reklam gostermek icin true verilir.
 */
export const showInterstitialAd = (force = false) => {
  if (isExpoGo) {
    console.log('AdManager: [Expo Go Simulasyonu] Gecis Reklami Tetiklendi');
    return;
  }

  if (!interstitialInstance) {
    console.log('AdManager: Reklam istemcisi baslatilamadi.');
    return;
  }

  const now = Date.now();
  if (force || now - lastShowTime > COOLDOWN_MS) {
    if (interstitialInstance.loaded) {
      interstitialInstance.show();
      lastShowTime = now;
    } else {
      console.log('AdManager: Reklam henuz hazir degil. Yuklenmeye calisiliyor...');
      interstitialInstance.load();
    }
  } else {
    console.log('AdManager: Reklam bekleme suresinde (cooldown).');
  }
};
