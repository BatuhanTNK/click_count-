import React, { useMemo, useState, useEffect } from 'react';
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
import { CATEGORIES } from '../utils/constants';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function StatsScreen() {
  const { colors, isDark } = useTheme();
  const { t, language } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const counters = useCounterStore((s) => s.counters);

  const [activeRange, setActiveRange] = useState<'week' | 'month' | 'year'>('week');
  const [selectedBarIndex, setSelectedBarIndex] = useState<number | null>(null);

  // Compare Counter states
  const sortedCounters = useMemo(() => {
    const list = counters.map((c) => {
      const clicks = c.history.filter((h) => h.action === 'increment').length;
      return { id: c.id, clicks };
    });
    return list.sort((a, b) => b.clicks - a.clicks);
  }, [counters]);

  const [compareIdA, setCompareIdA] = useState<string | null>(null);
  const [compareIdB, setCompareIdB] = useState<string | null>(null);

  // Initialize comparison selections
  useEffect(() => {
    if (sortedCounters.length >= 2) {
      if (!compareIdA) setCompareIdA(sortedCounters[0].id);
      if (!compareIdB) setCompareIdB(sortedCounters[1].id);
    }
  }, [sortedCounters]);

  const [selectedCompIndex, setSelectedCompIndex] = useState<number | null>(null);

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

  // ─── Trend Verileri Hesaplama (Haftalık / Aylık / Yıllık) ─
  const trendData = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const dailyClickMap: Record<string, number> = {};
    const monthlyClickMap: Record<string, number> = {}; // key: "YYYY-MM"

    counters.forEach((c) => {
      c.history.forEach((h) => {
        if (h.action === 'increment') {
          const d = new Date(h.timestamp);
          d.setHours(0, 0, 0, 0);
          
          const dayKey = d.toDateString();
          dailyClickMap[dayKey] = (dailyClickMap[dayKey] || 0) + 1;

          const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          monthlyClickMap[monthKey] = (monthlyClickMap[monthKey] || 0) + 1;
        }
      });
    });

    const data = [];
    if (activeRange === 'week') {
      // Last 7 days
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toDateString();
        const clicks = dailyClickMap[key] || 0;
        data.push({
          label: d.toLocaleDateString(language === 'tr' ? 'tr-TR' : 'en-US', { weekday: 'short' }),
          clicks,
        });
      }
    } else if (activeRange === 'month') {
      // Last 30 days
      for (let i = 29; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toDateString();
        const clicks = dailyClickMap[key] || 0;
        data.push({
          label: String(d.getDate()),
          clicks,
        });
      }
    } else {
      // Last 12 months
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now);
        d.setMonth(now.getMonth() - i);
        const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const clicks = monthlyClickMap[monthKey] || 0;
        data.push({
          label: d.toLocaleDateString(language === 'tr' ? 'tr-TR' : 'en-US', { month: 'short' }),
          clicks,
        });
      }
    }

    return data;
  }, [counters, activeRange, language]);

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

  // ─── Kategori Bazlı Dağılım Hesaplama ─────────────────────
  const categoryStats = useMemo(() => {
    const statsMap: Record<string, { clicks: number; countersCount: number }> = {};
    
    CATEGORIES.forEach((cat) => {
      statsMap[cat.id] = { clicks: 0, countersCount: 0 };
    });
    statsMap['uncategorized'] = { clicks: 0, countersCount: 0 };

    counters.forEach((c) => {
      const catId = c.categoryId || 'uncategorized';
      const clicks = c.history.filter((h) => h.action === 'increment').length;
      
      if (!statsMap[catId]) {
        statsMap[catId] = { clicks: 0, countersCount: 0 };
      }
      
      statsMap[catId].clicks += clicks;
      statsMap[catId].countersCount += 1;
    });

    const list = CATEGORIES.map((cat) => {
      const { clicks, countersCount } = statsMap[cat.id] || { clicks: 0, countersCount: 0 };
      return {
        ...cat,
        clicks,
        countersCount,
      };
    }).filter(item => item.countersCount > 0);

    return list.sort((a, b) => b.clicks - a.clicks);
  }, [counters]);

  // ─── Sayaç Karşılaştırma Grafiği Verisi ─────────────────────
  const comparisonData = useMemo(() => {
    if (!compareIdA || !compareIdB) return [];

    const counterA = counters.find((c) => c.id === compareIdA);
    const counterB = counters.find((c) => c.id === compareIdB);

    const mapA: Record<string, number> = {};
    const mapB: Record<string, number> = {};

    counterA?.history.forEach((h) => {
      if (h.action === 'increment') {
        const d = new Date(h.timestamp);
        d.setHours(0, 0, 0, 0);
        const key = d.toDateString();
        mapA[key] = (mapA[key] || 0) + 1;
      }
    });

    counterB?.history.forEach((h) => {
      if (h.action === 'increment') {
        const d = new Date(h.timestamp);
        d.setHours(0, 0, 0, 0);
        const key = d.toDateString();
        mapB[key] = (mapB[key] || 0) + 1;
      }
    });

    const trend = [];
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toDateString();
      trend.push({
        dayLabel: d.toLocaleDateString(language === 'tr' ? 'tr-TR' : 'en-US', { weekday: 'short' }),
        clicksA: mapA[key] || 0,
        clicksB: mapB[key] || 0,
      });
    }

    return trend;
  }, [counters, compareIdA, compareIdB, language]);

  const maxCounterClicks = Math.max(...counterComparison.map((c) => c.clicks), 1);
  const maxTrendClicks = Math.max(...trendData.map((d) => d.clicks), 1);
  const maxCompVal = useMemo(() => {
    let maxVal = 1;
    comparisonData.forEach((d) => {
      if (d.clicksA > maxVal) maxVal = d.clicksA;
      if (d.clicksB > maxVal) maxVal = d.clicksB;
    });
    return maxVal;
  }, [comparisonData]);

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

        {/* 2. Aktivite Trendi (Trend Chart) */}
        <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.chartHeaderRow}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {t('trendChartTitle')}
            </Text>
            {/* Range Selector */}
            <View style={[styles.rangeSelectorContainer, { backgroundColor: colors.border }]}>
              {(['week', 'month', 'year'] as const).map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[
                    styles.rangeButton,
                    activeRange === r && { backgroundColor: colors.card },
                  ]}
                  onPress={() => {
                    setActiveRange(r);
                    setSelectedBarIndex(null);
                  }}
                >
                  <Text
                    style={[
                      styles.rangeButtonText,
                      { color: activeRange === r ? colors.text : colors.subtext },
                    ]}
                  >
                    {r === 'week' ? t('weekly') : r === 'month' ? t('monthly') : t('yearly')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.trendChartContainer}>
            {trendData.map((item, idx) => {
              const heightPercent = (item.clicks / maxTrendClicks) * 60; // max 60px height
              const isSelected = selectedBarIndex === idx;
              return (
                <TouchableOpacity
                  key={idx}
                  activeOpacity={0.8}
                  style={styles.trendBarColumn}
                  onPress={() => setSelectedBarIndex(isSelected ? null : idx)}
                >
                  {/* Tooltip */}
                  {isSelected && (
                    <View style={[styles.tooltipContainer, { backgroundColor: colors.text }]}>
                      <Text style={[styles.tooltipText, { color: colors.background }]}>
                        {item.clicks}
                      </Text>
                      <View style={[styles.tooltipArrow, { borderTopColor: colors.text }]} />
                    </View>
                  )}

                  <View style={[styles.trendBarWrapper, { height: 60 }]}>
                    <View
                      style={[
                        styles.trendBarFill,
                        {
                          backgroundColor: item.clicks > 0 ? '#4A90D9' : (isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)'),
                          height: Math.max(2, heightPercent),
                        },
                        isSelected && { backgroundColor: '#FF9966' },
                      ]}
                    />
                  </View>
                  {/* Label */}
                  <Text style={[styles.trendBarLabel, { color: colors.subtext }]} numberOfLines={1}>
                    {activeRange === 'month' ? (idx % 5 === 0 ? item.label : '') : item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 3. Sayaç Paylaşımı (Counter Share Segmented Bar) */}
        <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {t('counterShare')}
          </Text>
          
          {statsSummary.totalClicks === 0 ? (
            <View style={[styles.segmentedBarEmpty, { backgroundColor: colors.border }]}>
              <Text style={{ color: colors.subtext, fontSize: 12 }}>
                {t('noStats')}
              </Text>
            </View>
          ) : (
            <View>
              {/* Segmented Bar */}
              <View style={[styles.segmentedBarContainer, { backgroundColor: colors.border }]}>
                {counterComparison.map((item) => {
                  if (item.clicks === 0) return null;
                  const pct = (item.clicks / statsSummary.totalClicks) * 100;
                  return (
                    <View
                      key={item.id}
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        backgroundColor: item.color,
                      }}
                    />
                  );
                })}
              </View>

              {/* Legend Grid */}
              <View style={styles.legendGrid}>
                {counterComparison.map((item) => {
                  const pct = statsSummary.totalClicks > 0 
                    ? ((item.clicks / statsSummary.totalClicks) * 100).toFixed(1) 
                    : '0.0';
                  return (
                    <View key={item.id} style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                      <Text style={[styles.legendText, { color: colors.text }]} numberOfLines={1}>
                        {item.name} • <Text style={{ fontWeight: '700' }}>{item.clicks}</Text> ({pct}%)
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}
        </View>

        {/* 4. Sayaç Karşılaştırma Listesi (Kıyaslama) */}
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

        {/* 5. Kategori Dağılımı */}
        {categoryStats.length > 0 && (
          <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {language === 'tr' ? 'Kategori Dağılımı' : 'Category Distribution'}
            </Text>
            <View style={styles.compList}>
              {categoryStats.map((item) => {
                const maxCategoryClicks = Math.max(...categoryStats.map((c) => c.clicks), 1);
                const widthPercent = (item.clicks / maxCategoryClicks) * 100;
                return (
                  <View key={item.id} style={styles.compItem}>
                    <View style={styles.compHeader}>
                      <View style={styles.compLabelGroup}>
                        <View style={[styles.compDot, { backgroundColor: item.color }]}>
                          <MaterialCommunityIcons name={item.icon as any} size={12} color="#FFFFFF" />
                        </View>
                        <Text style={[styles.compName, { color: colors.text }]} numberOfLines={1}>
                          {t(item.nameKey as any)}
                        </Text>
                      </View>
                      <Text style={[styles.compCount, { color: colors.text }]}>
                        {item.clicks} {t('clicks')} ({item.countersCount} {language === 'tr' ? 'sayaç' : 'counters'})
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
          </View>
        )}

        {/* 6. Sayaç Karşılaştırma Grafiği (Side-by-side Dual Bar) */}
        {counters.length >= 2 && compareIdA && compareIdB && (
          <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {t('compareTitle')}
            </Text>

            {/* Select Counter A */}
            <View style={styles.selectorContainer}>
              <Text style={[styles.selectorLabel, { color: colors.subtext }]}>
                {t('selectCounterA')}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.selectorScroll}>
                {counters.map((c) => {
                  const isSelected = compareIdA === c.id;
                  const isDisabled = compareIdB === c.id;
                  return (
                    <TouchableOpacity
                      key={c.id}
                      disabled={isDisabled}
                      style={[
                        styles.selectorTag,
                        { borderColor: c.color, backgroundColor: isSelected ? c.color : 'transparent' },
                        isDisabled && { opacity: 0.3 }
                      ]}
                      onPress={() => setCompareIdA(c.id)}
                    >
                      <Text style={[styles.selectorTagText, { color: isSelected ? '#FFFFFF' : colors.text }]}>
                        {c.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Select Counter B */}
            <View style={[styles.selectorContainer, { marginTop: 12 }]}>
              <Text style={[styles.selectorLabel, { color: colors.subtext }]}>
                {t('selectCounterB')}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.selectorScroll}>
                {counters.map((c) => {
                  const isSelected = compareIdB === c.id;
                  const isDisabled = compareIdA === c.id;
                  return (
                    <TouchableOpacity
                      key={c.id}
                      disabled={isDisabled}
                      style={[
                        styles.selectorTag,
                        { borderColor: c.color, backgroundColor: isSelected ? c.color : 'transparent' },
                        isDisabled && { opacity: 0.3 }
                      ]}
                      onPress={() => setCompareIdB(c.id)}
                    >
                      <Text style={[styles.selectorTagText, { color: isSelected ? '#FFFFFF' : colors.text }]}>
                        {c.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Side-by-Side Dual Bar Chart */}
            <View style={styles.compChartContainer}>
              {comparisonData.map((item, idx) => {
                const heightA = (item.clicksA / maxCompVal) * 80;
                const heightB = (item.clicksB / maxCompVal) * 80;
                const isSelected = selectedCompIndex === idx;
                
                const colorA = counters.find((c) => c.id === compareIdA)?.color || '#4A90D9';
                const colorB = counters.find((c) => c.id === compareIdB)?.color || '#FF9966';

                return (
                  <TouchableOpacity
                    key={idx}
                    activeOpacity={0.8}
                    style={styles.compBarColumnContainer}
                    onPress={() => setSelectedCompIndex(isSelected ? null : idx)}
                  >
                    {/* Floating Tooltips */}
                    {isSelected && (
                      <View style={styles.dualTooltipContainer}>
                        <View style={[styles.tooltipMini, { backgroundColor: colorA }]}>
                          <Text style={styles.tooltipMiniText}>{item.clicksA}</Text>
                        </View>
                        <View style={[styles.tooltipMini, { backgroundColor: colorB }]}>
                          <Text style={styles.tooltipMiniText}>{item.clicksB}</Text>
                        </View>
                      </View>
                    )}

                    <View style={styles.compBarWrapper}>
                      {/* Bar A */}
                      <View
                        style={[
                          styles.compBarFill,
                          {
                            backgroundColor: colorA,
                            height: Math.max(2, heightA),
                          },
                        ]}
                      />
                      {/* Bar B */}
                      <View
                        style={[
                          styles.compBarFill,
                          {
                            backgroundColor: colorB,
                            height: Math.max(2, heightB),
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.trendBarLabel, { color: colors.subtext }]}>
                      {item.dayLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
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
  chartHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  rangeSelectorContainer: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 2,
  },
  rangeButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  rangeButtonText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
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
    position: 'relative',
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
  tooltipContainer: {
    position: 'absolute',
    bottom: 72,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99,
    minWidth: 28,
  },
  tooltipText: {
    fontSize: 9,
    fontWeight: '800',
  },
  tooltipArrow: {
    position: 'absolute',
    bottom: -4,
    width: 0,
    height: 0,
    borderLeftWidth: 4,
    borderLeftColor: 'transparent',
    borderRightWidth: 4,
    borderRightColor: 'transparent',
    borderTopWidth: 4,
  },
  segmentedBarContainer: {
    height: 16,
    borderRadius: 8,
    flexDirection: 'row',
    overflow: 'hidden',
    width: '100%',
    marginBottom: 16,
  },
  segmentedBarEmpty: {
    height: 32,
    borderRadius: 8,
    width: '100%',
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: '47%',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '500',
  },
  selectorContainer: {
    width: '100%',
  },
  selectorLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  selectorScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  selectorTag: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  selectorTagText: {
    fontSize: 12,
    fontWeight: '700',
  },
  compChartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 110,
    marginTop: 20,
  },
  compBarColumnContainer: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
  },
  compBarWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    height: 80,
  },
  compBarFill: {
    width: 12,
    borderRadius: 3,
  },
  dualTooltipContainer: {
    position: 'absolute',
    bottom: 96,
    flexDirection: 'row',
    gap: 4,
    zIndex: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tooltipMini: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tooltipMiniText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#FFFFFF',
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
