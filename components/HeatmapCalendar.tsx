import React, { useMemo, useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { useCounterStore } from '../store/counterStore';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../hooks/useTranslation';

interface HeatmapDay {
  timestamp: number;
  date: Date;
  clicks: number;
}

export default function HeatmapCalendar() {
  const { colors, isDark } = useTheme();
  const { t, language } = useTranslation();
  const counters = useCounterStore((s) => s.counters);
  const [selectedDay, setSelectedDay] = useState<{ dateStr: string; count: number } | null>(null);

  // ─── 90 Günlük Hücre Verilerini Hesaplama ──────────────
  const heatmapData = useMemo(() => {
    const data: HeatmapDay[] = [];
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    // Son 90 günü bulmak için 12 hafta + içinde bulunduğumuz hafta = 91 gün
    const totalDays = 91;
    const startDate = new Date(now);
    startDate.setDate(now.getDate() - (totalDays - 1));

    // Haftanın başlangıç gününe (Pazar) hizala
    const dayOfWeek = startDate.getDay();
    startDate.setDate(startDate.getDate() - dayOfWeek);

    // Toplam 13 hafta × 7 gün = 91 hücre oluştur
    const gridDays = 91;
    const dateRunner = new Date(startDate);

    // Her gün için toplam tıklama sayısını bul
    const dailyClickMap: Record<string, number> = {};

    counters.forEach((counter) => {
      counter.history.forEach((h) => {
        if (h.action === 'increment') {
          const d = new Date(h.timestamp);
          d.setHours(0, 0, 0, 0);
          const key = d.toDateString();
          dailyClickMap[key] = (dailyClickMap[key] || 0) + 1;
        }
      });
    });

    for (let i = 0; i < gridDays; i++) {
      const currentTimestamp = dateRunner.getTime();
      const key = dateRunner.toDateString();
      const clicks = dailyClickMap[key] || 0;

      data.push({
        timestamp: currentTimestamp,
        date: new Date(dateRunner),
        clicks,
      });

      // Bir sonraki güne geç
      dateRunner.setDate(dateRunner.getDate() + 1);
    }

    // Grid yapısına dönüştür: 7 satır (Günler), 13 sütun (Haftalar)
    const grid: HeatmapDay[][] = Array.from({ length: 7 }, () => []);
    
    data.forEach((day, index) => {
      const row = index % 7;
      grid[row].push(day);
    });

    return { grid, totalDays };
  }, [counters]);

  // Hücre rengini tıklama sayısına göre belirleme
  const getCellColor = (clicks: number) => {
    if (clicks === 0) {
      return isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    }
    
    // Tonlama (Mavi tonları)
    if (clicks <= 3) return isDark ? 'rgba(74, 144, 217, 0.25)' : 'rgba(74, 144, 217, 0.2)';
    if (clicks <= 10) return isDark ? 'rgba(74, 144, 217, 0.5)' : 'rgba(74, 144, 217, 0.45)';
    if (clicks <= 25) return isDark ? 'rgba(74, 144, 217, 0.75)' : 'rgba(74, 144, 217, 0.7)';
    return '#4A90D9'; // Yoğun tıklama
  };

  const handlePressCell = (day: { date: Date; clicks: number }) => {
    const formattedDate = day.date.toLocaleDateString(language === 'tr' ? 'tr-TR' : 'en-US', {
      day: 'numeric',
      month: 'short',
    });
    setSelectedDay({ dateStr: formattedDate, count: day.clicks });
  };

  const weekdays = language === 'tr' ? ['Pz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'] : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  return (
    <View style={[styles.container, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.title, { color: colors.text }]}>
        {language === 'tr' ? 'Aktivite Haritası (Son 90 Gün)' : 'Activity Map (Last 90 Days)'}
      </Text>

      <View style={styles.gridRow}>
        {/* Sol taraftaki gün etiketleri */}
        <View style={styles.weekdayLabels}>
          {weekdays.map((day, idx) => (
            <Text key={idx} style={[styles.weekdayText, { color: colors.subtext }]} numberOfLines={1}>
              {idx % 2 === 1 ? day : ''}
            </Text>
          ))}
        </View>

        {/* Heatmap Grid */}
        <View style={styles.gridContainer}>
          {heatmapData.grid.map((row, rowIdx) => (
            <View key={rowIdx} style={styles.row}>
              {row.map((day, colIdx) => (
                <TouchableOpacity
                  key={colIdx}
                  style={[
                    styles.cell,
                    {
                      backgroundColor: getCellColor(day.clicks),
                    },
                  ]}
                  onPress={() => handlePressCell(day)}
                  activeOpacity={0.7}
                />
              ))}
            </View>
          ))}
        </View>
      </View>

      {/* Seçili Gün Bilgisi */}
      <View style={styles.infoArea}>
        <Text style={[styles.infoText, { color: colors.subtext }]}>
          {selectedDay
            ? `${selectedDay.count} ${t('clicks')} • ${selectedDay.dateStr}`
            : language === 'tr'
            ? 'Detayları görmek için bir kareye dokunun'
            : 'Tap a square to see details'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    marginBottom: 16,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 16,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  weekdayLabels: {
    justifyContent: 'space-between',
    height: 112, // 7 hücre × (12 + 4 gap) - gap
    paddingVertical: 2,
    width: 24,
  },
  weekdayText: {
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'right',
  },
  gridContainer: {
    flex: 1,
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 4,
  },
  cell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 3.5,
  },
  infoArea: {
    marginTop: 14,
    alignItems: 'center',
    minHeight: 18,
  },
  infoText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
