import * as React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useCounterStore } from '../store/counterStore';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';
import CounterCard from '../components/CounterCard';
import EmptyState from '../components/EmptyState';
import SettingsModal from '../components/SettingsModal';
import StatsPanel from '../components/StatsPanel';
import DailyChallengeCard from '../components/DailyChallengeCard';
import ReorderCountersModal from '../components/ReorderCountersModal';
import { Counter } from '../types';
import { loadOnboardingSeen } from '../utils/storage';

const isExpoGo = Constants.appOwnership === 'expo';

let BannerAd: any = null;
let BannerAdSize: any = null;
let TestIds: any = null;

if (!isExpoGo) {
  try {
    const lib = require('react-native-google-mobile-ads');
    BannerAd = lib.BannerAd;
    BannerAdSize = lib.BannerAdSize;
    TestIds = lib.TestIds;
  } catch (error) {
    console.warn('Google Mobile Ads could not be required in index.tsx:', error);
  }
}

export default function HomeScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useTranslation();
  const counters = useCounterStore((s) => s.counters);
  const isLoading = useCounterStore((s) => s.isLoading);
  const [settingsVisible, setSettingsVisible] = React.useState(false);
  const [reorderVisible, setReorderVisible] = React.useState(false);
  const [checkingOnboarding, setCheckingOnboarding] = React.useState(true);

  React.useEffect(() => {
    if (!isLoading) {
      console.log('HomeScreen checking onboarding...');
      loadOnboardingSeen().then((seen) => {
        console.log('HomeScreen onboarding seen status:', seen);
        if (!seen) {
          console.log('HomeScreen: Redirecting to onboarding screen');
          router.replace('/onboarding');
        } else {
          console.log('HomeScreen: Onboarding already completed');
          setCheckingOnboarding(false);
        }
      });
    }
  }, [isLoading, router]);

  const renderItem = ({ item, index }: { item: Counter; index: number }) => (
    <CounterCard counter={item} index={index} />
  );

  if (isLoading || checkingOnboarding) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#4A90D9" />
      </View>
    );
  }

  const renderFooter = () => {
    if (!isExpoGo && BannerAd && BannerAdSize && TestIds) {
      return (
        <View style={styles.adContainer}>
          <BannerAd
            unitId={__DEV__ ? TestIds.BANNER : 'ca-app-pub-3940256099942544/6300978111'}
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
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.title, { color: colors.text }]}>Click & Count</Text>
          <Text style={[styles.subtitle, { color: colors.subtext }]}>
            {counters.length > 0
              ? `${counters.length} ${t('activeCounters')}`
              : t('manageCounters')}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.settingsButton, { backgroundColor: colors.card }]}
            onPress={() => router.push('/achievements')}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="trophy-outline" size={22} color="#F39C12" />
          </TouchableOpacity>
          {counters.length > 1 && (
            <TouchableOpacity
              style={[styles.settingsButton, { backgroundColor: colors.card }]}
              onPress={() => setReorderVisible(true)}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="swap-vertical" size={22} color={colors.text} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.settingsButton, { backgroundColor: colors.card }]}
            onPress={() => setSettingsVisible(true)}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="cog-outline" size={22} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: colors.card }]}
            onPress={() => router.push('/add-counter')}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="plus" size={24} color="#4A90D9" />
          </TouchableOpacity>
        </View>
      </View>

      {/* İçerik */}
      {counters.length === 0 ? (
        <EmptyState />
      ) : (
        <FlatList
          data={counters}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <>
              <StatsPanel />
              <DailyChallengeCard />
            </>
          }
          ListFooterComponent={renderFooter}
        />
      )}

      {/* Ayarlar Paneli */}
      <SettingsModal
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
      />

      {/* Sayaç Sıralama Paneli */}
      <ReorderCountersModal
        visible={reorderVisible}
        onClose={() => setReorderVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerLeft: {
    flex: 1,
    marginRight: 12,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  row: {
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  listContent: {
    paddingBottom: 20,
  },
  adPlaceholder: {
    height: 60,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  adPlaceholderText: {
    color: '#999',
    fontSize: 13,
    fontWeight: '500',
  },
  adContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    width: '100%',
  },
});
