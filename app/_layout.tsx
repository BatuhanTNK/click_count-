import * as React from 'react';
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, AppState, AppStateStatus, View, ActivityIndicator } from 'react-native';
import Constants from 'expo-constants';
import { useCounterStore } from '../store/counterStore';
import { useTheme } from '../hooks/useTheme';
import { preloadSounds, unloadSounds } from '../utils/soundManager';
import { useAchievementStore } from '../store/achievementStore';
import AchievementToast from '../components/AchievementToast';
import MilestoneCelebration from '../components/MilestoneCelebration';
import { syncCountersFromWidget } from '../utils/widgetSync';
import { initializeAds } from '../utils/adManager';
import { loadAppLockSettings, subscribeAppLockChanges } from '../utils/storage';
import LockScreen from '../components/LockScreen';

const isExpoGo = Constants.appOwnership === 'expo';

export default function RootLayout() {
  const { colors, isDark } = useTheme();
  const loadCounters = useCounterStore((s) => s.loadCounters);
  const isLoading = useCounterStore((s) => s.isLoading);

  // App lock state
  const [lockEnabled, setLockEnabled] = React.useState(false);
  const [savedPin, setSavedPin] = React.useState<string | null>(null);
  const [isLocked, setIsLocked] = React.useState(true);

  useEffect(() => {
    loadCounters();
    preloadSounds();
    useAchievementStore.getState().loadAchievements();

    // Check App Lock
    loadAppLockSettings().then((settings) => {
      setLockEnabled(settings.enabled);
      setSavedPin(settings.pin);
      if (!settings.enabled) {
        setIsLocked(false);
      }
    });

    return () => {
      unloadSounds();
    };
  }, []);

  // Ayarlar modali içinden App Lock durumu değiştiğinde anında senkronize ol.
  // Açma: kilidi sadece bir sonraki foreground'te devreye al (mevcut kullanımı bölme).
  // Kapatma: mevcut kilidi hemen kaldır.
  useEffect(() => {
    const unsubscribe = subscribeAppLockChanges((settings) => {
      setLockEnabled(settings.enabled);
      setSavedPin(settings.pin);
      if (!settings.enabled) {
        setIsLocked(false);
      }
    });
    return unsubscribe;
  }, []);

  // Sync widget changes & check App Lock relock when app comes to foreground
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        const currentCounters = useCounterStore.getState().counters;
        syncCountersFromWidget(currentCounters, (updated) => {
          useCounterStore.setState({ counters: updated });
        });

        // Relock if lock is enabled
        loadAppLockSettings().then((settings) => {
          setLockEnabled(settings.enabled);
          setSavedPin(settings.pin);
          if (settings.enabled) {
            setIsLocked(true);
          }
        });
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    initializeAds();
  }, []);

  if (isLoading) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <View style={[styles.root, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
            <ActivityIndicator size="large" color="#4A90D9" />
          </View>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: 'slide_from_right',
          }}
        />
        <AchievementToast />
        <MilestoneCelebration />
        {isLocked && lockEnabled && (
          <LockScreen savedPin={savedPin} onUnlock={() => setIsLocked(false)} />
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
