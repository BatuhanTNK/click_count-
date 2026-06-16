import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAchievementStore, ACHIEVEMENTS } from '../store/achievementStore';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function AchievementsScreen() {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const unlockedIds = useAchievementStore((s) => s.unlockedIds);

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const unlockedCount = ACHIEVEMENTS.filter((a) => unlockedIds.includes(a.id)).length;
  const progressPercent = Math.round((unlockedCount / ACHIEVEMENTS.length) * 100);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Üst Bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          style={[styles.topButton, { backgroundColor: colors.card }]}
          onPress={handleGoBack}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.topTitle, { color: colors.text }]}>{t('achievements')}</Text>
        <View style={styles.topButtonPlaceholder} />
      </View>

      {/* Progress Summary */}
      <View style={[styles.progressCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.progressHeader}>
          <Text style={[styles.progressLabel, { color: colors.subtext }]}>
            {unlockedCount} / {ACHIEVEMENTS.length} {t('unlocked').toLowerCase()}
          </Text>
          <Text style={[styles.progressValue, { color: '#F39C12' }]}>{progressPercent}%</Text>
        </View>
        <View style={[styles.progressBarBackground, { backgroundColor: colors.border }]}>
          <View
            style={[
              styles.progressBarFill,
              {
                backgroundColor: '#F39C12',
                width: `${progressPercent}%`,
              },
            ]}
          />
        </View>
      </View>

      {/* Grid List */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
      >
        <View style={styles.grid}>
          {ACHIEVEMENTS.map((item) => {
            const isUnlocked = unlockedIds.includes(item.id);
            return (
              <View
                key={item.id}
                style={[
                  styles.badgeCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: isUnlocked ? '#F39C12' : colors.border,
                    opacity: isUnlocked ? 1 : 0.6,
                  },
                ]}
              >
                <View
                  style={[
                    styles.badgeIconWrapper,
                    {
                      backgroundColor: isUnlocked ? 'rgba(243, 156, 18, 0.15)' : 'rgba(0, 0, 0, 0.05)',
                    },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={item.icon as any}
                    size={42}
                    color={isUnlocked ? '#F39C12' : colors.subtext}
                  />
                </View>

                <Text style={[styles.badgeTitle, { color: colors.text }]} numberOfLines={1}>
                  {t(item.titleKey as any)}
                </Text>

                <Text style={[styles.badgeDesc, { color: colors.subtext }]} numberOfLines={2}>
                  {t(item.descKey as any)}
                </Text>

                <View
                  style={[
                    styles.statusIndicator,
                    {
                      backgroundColor: isUnlocked ? 'rgba(46, 204, 113, 0.15)' : 'rgba(0, 0, 0, 0.05)',
                    },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={isUnlocked ? 'check-circle' : 'lock-outline'}
                    size={14}
                    color={isUnlocked ? '#2ECC71' : colors.subtext}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      { color: isUnlocked ? '#2ECC71' : colors.subtext },
                    ]}
                  >
                    {isUnlocked ? t('unlocked') : t('locked')}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  topButton: {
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
  topTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  topButtonPlaceholder: {
    width: 44,
  },
  progressCard: {
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    marginBottom: 20,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  progressValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  progressBarBackground: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  badgeCard: {
    width: (SCREEN_WIDTH - 44) / 2,
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 16,
    alignItems: 'center',
  },
  badgeIconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  badgeTitle: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4,
  },
  badgeDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
    fontWeight: '500',
    marginBottom: 12,
    height: 32, // Fits exactly 2 lines
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
});
