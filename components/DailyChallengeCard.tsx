import React, { useMemo, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCounterStore } from '../store/counterStore';
import { useAchievementStore } from '../store/achievementStore';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';
import { useHaptics } from '../hooks/useHaptics';
import Confetti from './Confetti';

export default function DailyChallengeCard() {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const { triggerHaptic } = useHaptics();

  const counters = useCounterStore((s) => s.counters);
  const dailyChallengeCompletedDate = useCounterStore((s) => s.dailyChallengeCompletedDate);
  const setDailyChallengeCompletedDate = useCounterStore((s) => s.setDailyChallengeCompletedDate);
  const unlockAchievement = useAchievementStore((s) => s.unlockAchievement);

  const [showConfetti, setShowConfetti] = useState(false);

  // Günü belirle
  const today = new Date();
  const dayOfMonth = today.getDate();
  const challengeType = dayOfMonth % 3; // 0: Toplam klik, 1: Tek sayaç klik, 2: Günlük hedef tamamlama

  // Hedefleri belirle
  const target = useMemo(() => {
    if (challengeType === 0) return 30; // 30 Toplam tıklama
    if (challengeType === 1) return 20; // 20 Tek sayaç tıklama
    return 1; // 1 Hedefe ulaşmış sayaç
  }, [challengeType]);

  // Bugünün başlangıcı (Gece yarısı)
  const todayStartTime = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, [counters]); // Sayaç güncellemelerinde de tetiklensin

  // Bugünün tarih formatı YYYY-MM-DD
  const todayStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  // İlerlemeyi hesapla
  const progress = useMemo(() => {
    if (challengeType === 0) {
      // Toplam tıklama
      let count = 0;
      counters.forEach((c) => {
        const todayInc = c.history.filter(
          (h) => h.timestamp >= todayStartTime && h.action === 'increment'
        );
        count += todayInc.length;
      });
      return count;
    } else if (challengeType === 1) {
      // Tek sayaç tıklama
      let maxCount = 0;
      counters.forEach((c) => {
        const todayInc = c.history.filter(
          (h) => h.timestamp >= todayStartTime && h.action === 'increment'
        );
        if (todayInc.length > maxCount) {
          maxCount = todayInc.length;
        }
      });
      return maxCount;
    } else {
      // Hedef tamamlama
      let completed = 0;
      counters.forEach((c) => {
        if (
          c.targetGoal &&
          c.value >= c.targetGoal &&
          c.lastCompletedAt &&
          c.lastCompletedAt >= todayStartTime
        ) {
          completed += 1;
        }
      });
      return completed;
    }
  }, [counters, challengeType, todayStartTime]);

  const isCompleted = dailyChallengeCompletedDate === todayStr;

  // Tamamlanma kontrolü ve kutlama
  useEffect(() => {
    if (progress >= target && dailyChallengeCompletedDate !== todayStr) {
      setDailyChallengeCompletedDate(todayStr);
      unlockAchievement('daily_challenger');
      setShowConfetti(true);
      triggerHaptic();
      
      const timer = setTimeout(() => {
        setShowConfetti(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [
    progress,
    target,
    dailyChallengeCompletedDate,
    todayStr,
    setDailyChallengeCompletedDate,
    unlockAchievement,
    triggerHaptic,
  ]);

  if (counters.length === 0) {
    return null;
  }

  // Yüzde hesabı
  const percent = Math.min(100, (progress / target) * 100);

  // Tema odaklı renkler
  const cardBg = isDark ? '#1F2937' : '#EDF2F7';
  const accentColor = '#4A90D9';
  const progressBg = isDark ? '#374151' : '#E2E8F0';
  const checkColor = '#2ECC71';

  // Görev açıklaması
  const getChallengeDescription = () => {
    if (isCompleted) {
      return t('dailyChallengeCompleted');
    }
    if (challengeType === 0) {
      return t('dailyChallengeTotalClicks', { target });
    }
    if (challengeType === 1) {
      return t('dailyChallengeSingleCounter', { target });
    }
    return t('dailyChallengeGoalCompleted', { target });
  };

  return (
    <>
      <View style={[styles.container, { backgroundColor: cardBg }]}>
        <View style={styles.headerRow}>
          <View style={styles.titleGroup}>
            <MaterialCommunityIcons
              name={isCompleted ? "calendar-check" : "calendar-star"}
              size={20}
              color={isCompleted ? checkColor : accentColor}
            />
            <Text style={[styles.title, { color: colors.text }]}>
              {t('dailyChallenge')}
            </Text>
          </View>
          {isCompleted && (
            <View style={[styles.completedBadge, { backgroundColor: checkColor + '20' }]}>
              <Text style={[styles.completedBadgeText, { color: checkColor }]}>
                ✓ {t('unlocked')}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.body}>
          <Text style={[styles.description, { color: colors.text }]}>
            {getChallengeDescription()}
          </Text>

          <View style={styles.progressContainer}>
            <View style={[styles.progressBarBackground, { backgroundColor: progressBg }]}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    backgroundColor: isCompleted ? checkColor : accentColor,
                    width: `${percent}%`,
                  },
                ]}
              />
            </View>
            <Text style={[styles.progressText, { color: colors.subtext }]}>
              {progress} / {target}
            </Text>
          </View>
        </View>
      </View>
      {showConfetti && <Confetti />}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 18,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  completedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  completedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  body: {
    gap: 12,
  },
  description: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressBarBackground: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '700',
    minWidth: 40,
    textAlign: 'right',
  },
});
