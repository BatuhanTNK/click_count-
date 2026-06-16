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
import { syncCountersFromWidget } from '../utils/widgetSync';

const isExpoGo = Constants.appOwnership === 'expo';

export default function RootLayout() {
  const { colors, isDark } = useTheme();
  const loadCounters = useCounterStore((s) => s.loadCounters);
  const isLoading = useCounterStore((s) => s.isLoading);

  console.log('RootLayout render: isLoading =', isLoading);

  useEffect(() => {
    console.log('RootLayout mount: calling loadCounters and preloads');
    loadCounters();
    preloadSounds();
    useAchievementStore.getState().loadAchievements();

    return () => {
      console.log('RootLayout unmount: calling unloadSounds');
      unloadSounds();
    };
  }, []);

  // Sync widget changes when app comes to foreground
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      console.log('RootLayout AppState change:', nextAppState);
      if (nextAppState === 'active') {
        const currentCounters = useCounterStore.getState().counters;
        console.log('RootLayout active AppState: syncing counters from widget');
        syncCountersFromWidget(currentCounters, (updated) => {
          console.log('RootLayout: updating counters from widget sync');
          useCounterStore.setState({ counters: updated });
        });
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {

    if (!isExpoGo) {
      try {
        const mobileAds = require('react-native-google-mobile-ads').default;
        mobileAds()
          .initialize()
          .then((adapterStatuses: any) => {
            console.log('AdMob initialized successfully:', adapterStatuses);
          })
          .catch((err: any) => {
            console.warn('AdMob initialization promise rejected:', err);
          });
      } catch (error) {
        console.warn('Failed to require or initialize react-native-google-mobile-ads:', error);
      }
    }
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
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
