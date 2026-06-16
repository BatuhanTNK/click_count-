import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCounterStore } from '../store/counterStore';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';

export default function StatsPanel() {
  const { colors, isDark } = useTheme();
  const { t, language } = useTranslation();
  const router = useRouter();
  const counters = useCounterStore((s) => s.counters);

  const stats = useMemo(() => {
    const now = Date.now();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayMs = todayStart.getTime();
    const weekMs = todayMs - 6 * 24 * 60 * 60 * 1000;

    let totalClicks = 0;
    let todayClicks = 0;
    let weekClicks = 0;
    let mostActiveId = '';
    let mostActiveName = '';
    let mostActiveIcon = '';
    let mostActiveColor = '';
    let mostActiveCount = 0;

    for (const counter of counters) {
      let counterClicks = 0;
      for (const entry of counter.history) {
        if (entry.action === 'increment') {
          totalClicks++;
          counterClicks++;
          if (entry.timestamp >= todayMs) {
            todayClicks++;
          }
          if (entry.timestamp >= weekMs) {
            weekClicks++;
          }
        }
      }
      if (counterClicks > mostActiveCount) {
        mostActiveCount = counterClicks;
        mostActiveId = counter.id;
        mostActiveName = counter.name;
        mostActiveIcon = counter.icon;
        mostActiveColor = counter.color;
      }
    }

    return {
      totalClicks,
      todayClicks,
      weekClicks,
      mostActiveName,
      mostActiveIcon,
      mostActiveColor,
      hasData: totalClicks > 0,
    };
  }, [counters]);

  if (counters.length === 0) {
    return null;
  }

  const cardBg = isDark ? '#1A2332' : '#EDF2F8';
  const metricBg = isDark ? '#0F1923' : '#FFFFFF';
  const accentColor = '#4A90D9';

  if (!stats.hasData) {
    return (
      <View style={[styles.container, { backgroundColor: cardBg }]}>
        <View style={styles.emptyRow}>
          <MaterialCommunityIcons name="chart-line" size={20} color={colors.subtext} />
          <Text style={[styles.emptyText, { color: colors.subtext }]}>
            {t('noStats')}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: cardBg }]}>
      {/* Başlık */}
      <View style={styles.headerRow}>
        <View style={styles.headerTitleGroup}>
          <MaterialCommunityIcons name="chart-box-outline" size={18} color={accentColor} />
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {t('statsTitle')}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.seeAllButton}
          onPress={() => router.push('/stats')}
          activeOpacity={0.7}
        >
          <Text style={[styles.seeAllText, { color: accentColor }]}>
            {language === 'tr' ? 'Detaylar ›' : 'Details ›'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 3 Metrik Kartı */}
      <View style={styles.metricsRow}>
        {/* Toplam */}
        <View style={[styles.metricCard, { backgroundColor: metricBg }]}>
          <MaterialCommunityIcons name="gesture-tap" size={18} color={accentColor} />
          <Text style={[styles.metricValue, { color: colors.text }]}>
            {stats.totalClicks.toLocaleString()}
          </Text>
          <Text style={[styles.metricLabel, { color: colors.subtext }]}>
            {t('totalClicks')}
          </Text>
        </View>

        {/* Bugün */}
        <View style={[styles.metricCard, { backgroundColor: metricBg }]}>
          <MaterialCommunityIcons name="calendar-today" size={18} color="#2ECC71" />
          <Text style={[styles.metricValue, { color: colors.text }]}>
            {stats.todayClicks.toLocaleString()}
          </Text>
          <Text style={[styles.metricLabel, { color: colors.subtext }]}>
            {t('todayClicks')}
          </Text>
        </View>

        {/* Bu Hafta */}
        <View style={[styles.metricCard, { backgroundColor: metricBg }]}>
          <MaterialCommunityIcons name="calendar-week" size={18} color="#F39C12" />
          <Text style={[styles.metricValue, { color: colors.text }]}>
            {stats.weekClicks.toLocaleString()}
          </Text>
          <Text style={[styles.metricLabel, { color: colors.subtext }]}>
            {t('weeklyActivity')}
          </Text>
        </View>
      </View>

      {/* En Aktif Sayaç */}
      {stats.mostActiveName !== '' && (
        <View style={[styles.mostActiveRow, { borderTopColor: isDark ? '#1E2D3D' : '#DCE4ED' }]}>
          <Text style={[styles.mostActiveLabel, { color: colors.subtext }]}>
            {t('mostActive')}
          </Text>
          <View style={styles.mostActiveValue}>
            <View style={[styles.mostActiveIcon, { backgroundColor: stats.mostActiveColor + '20' }]}>
              <MaterialCommunityIcons
                name={stats.mostActiveIcon as any}
                size={14}
                color={stats.mostActiveColor}
              />
            </View>
            <Text
              style={[styles.mostActiveName, { color: colors.text }]}
              numberOfLines={1}
            >
              {stats.mostActiveName}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 18,
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  seeAllButton: {
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 4,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  mostActiveRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  mostActiveLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  mostActiveValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mostActiveIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mostActiveName: {
    fontSize: 14,
    fontWeight: '700',
    maxWidth: 150,
  },
  emptyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  emptyText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
