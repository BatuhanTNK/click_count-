import Constants from 'expo-constants';

const isExpoGo = Constants.appOwnership === 'expo';

let InterstitialAd: any = null;
let AdEventType: any = null;
let TestIds: any = null;
let interstitialInstance: any = null;

// ⚠️ TODO: Production'a çıkmadan önce gerçek AdMob unit ID ile değiştirin!
// Aşağıdaki her iki ID de Google test ID'sidir.
const adUnitId = __DEV__
  ? 'ca-app-pub-3940256099942544/1033173712' // Google Standard Interstitial Test ID
  : 'ca-app-pub-XXXXX/YYYYY'; // ← GERÇEK PRODUCTION ID BURAYA

let lastShowTime = 0;
const COOLDOWN_MS = 60000; // 1 dakika (60.000 ms) cooldown suresi

const loadInterstitial = () => {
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
};

export const initializeAds = () => {
  if (isExpoGo) return;
  try {
    const mobileAds = require('react-native-google-mobile-ads').default;
    mobileAds()
      .initialize()
      .then((_adapterStatuses: any) => {
        loadInterstitial();
      })
      .catch((err: any) => {
        console.warn('AdMob initialization promise rejected:', err);
      });
  } catch (error) {
    console.warn('Failed to require or initialize react-native-google-mobile-ads:', error);
  }
};


/**
 * Zaman asimi kontrolu yaparak gecis reklamini gosterir.
 * @param force Cooldown suresini atlayip zorla reklam gostermek icin true verilir.
 */
export const showInterstitialAd = (force = false) => {
  if (isExpoGo) {
    return;
  }

  if (!interstitialInstance) {
    return;
  }

  const now = Date.now();
  if (force || now - lastShowTime > COOLDOWN_MS) {
    if (interstitialInstance.loaded) {
      interstitialInstance.show();
      lastShowTime = now;
    } else {

      interstitialInstance.load();
    }
  } else {

  }
};
