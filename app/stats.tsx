import React, { useMemo } from 'react';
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
import { useCounterStore } from '../store/counterStore';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';
import HeatmapCalendar from '../components/HeatmapCalendar';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function StatsScreen() {
  const { colors, isDark } = useTheme();
  const { t, language } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const counters = useCounterStore((s) => s.counters);

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  // ─── Genel Özet Hesaplama ────────────────────────────────
  const statsSummary = useMemo(() => {
    let totalClicks = 0;
    let maxStreak = 0;
    const dailyClickMap: Record<string, number> = {};

    counters.forEach((c) => {
      if (c.streak > maxStreak) {
        maxStreak = c.streak;
      }
      
      c.history.forEach((h) => {
        if (h.action === 'increment') {
          totalClicks += 1;
          const d = new Date(h.timestamp);
          d.setHours(0, 0, 0, 0);
          const key = d.toDateString();
          dailyClickMap[key] = (dailyClickMap[key] || 0) + 1;
        }
      });
    });

    let maxClicks = 0;
    let activeDateLabel = '-';

    Object.entries(dailyClickMap).forEach(([dateStr, count]) => {
      if (count > maxClicks) {
        maxClicks = count;
        const d = new Date(dateStr);
        activeDateLabel = d.toLocaleDateString(language === 'tr' ? 'tr-TR' : 'en-US', {
          day: 'numeric',
          month: 'short',
        });
      }
    });

    return {
      totalClicks,
      maxStreak,
      mostActiveDay: maxClicks > 0 ? `${activeDateLabel} (${maxClicks})` : '-',
    };
  }, [counters, language]);

  // ─── Son 30 Günlük Trend Verileri ───────────────────────
  const monthlyTrend = useMemo(() => {
    const trend = [];
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const dailyClickMap: Record<string, number> = {};

    counters.forEach((c) => {
      c.history.forEach((h) => {
        if (h.action === 'increment') {
          const d = new Date(h.timestamp);
          d.setHours(0, 0, 0, 0);
          const key = d.toDateString();
          dailyClickMap[key] = (dailyClickMap[key] || 0) + 1;
        }
      });
    });

    // Son 30 günü geriye doğru oluştur
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toDateString();
      const clicks = dailyClickMap[key] || 0;
      trend.push({
        dayNum: d.getDate(),
        clicks,
      });
    }

    return trend;
  }, [counters]);

  // ─── Sayaç Karşılaştırma Listesi ──────────────────────────
  const counterComparison = useMemo(() => {
    const list = counters.map((c) => {
      const clicks = c.history.filter((h) => h.action === 'increment').length;
      return {
        id: c.id,
        name: c.name,
        color: c.color,
        icon: c.icon,
        clicks,
      };
    });

    // En aktif sayaca göre sırala
    return list.sort((a, b) => b.clicks - a.clicks);
  }, [counters]);

  const maxCounterClicks = Math.max(...counterComparison.map((c) => c.clicks), 1);
  const maxTrendClicks = Math.max(...monthlyTrend.map((d) => d.clicks), 1);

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
        <Text style={[styles.topTitle, { color: colors.text }]}>{t('statsTitle')}</Text>
        <View style={styles.topButtonPlaceholder} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
      >
        {/* Özet Kartları */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="gesture-tap-button" size={22} color="#4A90D9" />
            <Text style={[styles.summaryVal, { color: colors.text }]}>{statsSummary.totalClicks}</Text>
            <Text style={[styles.summaryLbl, { color: colors.subtext }]}>
              {language === 'tr' ? 'Topl. Tık' : 'Tot. Clicks'}
            </Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="fire" size={22} color="#E85D5D" />
            <Text style={[styles.summaryVal, { color: colors.text }]}>{statsSummary.maxStreak}</Text>
            <Text style={[styles.summaryLbl, { color: colors.subtext }]}>
              {language === 'tr' ? 'En Uzun Seri' : 'Best Streak'}
            </Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="calendar-check" size={22} color="#2ECC71" />
            <Text style={[styles.summaryVal, { color: colors.text, fontSize: 13, marginTop: 7, marginBottom: 7 }]} numberOfLines={1}>
              {statsSummary.mostActiveDay}
            </Text>
            <Text style={[styles.summaryLbl, { color: colors.subtext }]}>
              {language === 'tr' ? 'En Aktif Gün' : 'Most Active'}
            </Text>
          </View>
        </View>

        {/* 1. Aktivite Haritası */}
        <HeatmapCalendar />

        {/* 2. Son 30 Günlük Trend Grafik */}
        <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {language === 'tr' ? 'Son 30 Gün Trendi' : 'Last 30 Days Trend'}
          </Text>
          <View style={styles.trendChartContainer}>
            {monthlyTrend.map((item, idx) => {
              const heightPercent = (item.clicks / maxTrendClicks) * 60; // max 60px height
              return (
                <View key={idx} style={styles.trendBarColumn}>
                  <View style={[styles.trendBarWrapper, { height: 60 }]}>
                    <View
                      style={[
                        styles.trendBarFill,
                        {
                          backgroundColor: item.clicks > 0 ? '#4A90D9' : 'rgba(0,0,0,0.04)',
                          height: Math.max(2, heightPercent),
                        },
                      ]}
                    />
                  </View>
                  {/* Etiketler (Her 5 günde bir göster) */}
                  <Text style={[styles.trendBarLabel, { color: colors.subtext }]}>
                    {idx % 5 === 0 ? item.dayNum : ''}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* 3. Sayaç Dağılım / Karşılaştırma */}
        <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {language === 'tr' ? 'Sayaç Kıyaslaması' : 'Counter Comparison'}
          </Text>
          {counterComparison.length === 0 ? (
            <Text style={[styles.noDataText, { color: colors.subtext }]}>{t('noStats')}</Text>
          ) : (
            <View style={styles.compList}>
              {counterComparison.map((item) => {
                const widthPercent = (item.clicks / maxCounterClicks) * 100;
                return (
                  <View key={item.id} style={styles.compItem}>
                    <View style={styles.compHeader}>
                      <View style={styles.compLabelGroup}>
                        <View style={[styles.compDot, { backgroundColor: item.color }]}>
                          <MaterialCommunityIcons name={item.icon as any} size={12} color="#FFFFFF" />
                        </View>
                        <Text style={[styles.compName, { color: colors.text }]} numberOfLines={1}>
                          {item.name}
                        </Text>
                      </View>
                      <Text style={[styles.compCount, { color: colors.text }]}>
                        {item.clicks} {t('clicks')}
                      </Text>
                    </View>
                    <View style={[styles.compProgressBackground, { backgroundColor: colors.border }]}>
                      <View
                        style={[
                          styles.compProgressFill,
                          {
                            backgroundColor: item.color,
                            width: `${Math.max(4, widthPercent)}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          )}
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
  scrollContent: {
    paddingHorizontal: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    padding: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  summaryVal: {
    fontSize: 18,
    fontWeight: '900',
    marginTop: 4,
    marginBottom: 4,
  },
  summaryLbl: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  chartCard: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 16,
  },
  trendChartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 80,
    marginTop: 8,
  },
  trendBarColumn: {
    flex: 1,
    alignItems: 'center',
  },
  trendBarWrapper: {
    width: '75%',
    justifyContent: 'flex-end',
  },
  trendBarFill: {
    width: '100%',
    borderRadius: 4,
  },
  trendBarLabel: {
    fontSize: 9,
    fontWeight: '600',
    marginTop: 6,
  },
  compList: {
    gap: 14,
  },
  compItem: {
    width: '100%',
  },
  compHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  compLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  compDot: {
    width: 20,
    height: 20,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  compName: {
    fontSize: 14,
    fontWeight: '600',
  },
  compCount: {
    fontSize: 12,
    fontWeight: '700',
  },
  compProgressBackground: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  compProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  noDataText: {
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 20,
  },
});
