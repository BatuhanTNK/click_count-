import * as React from 'react';
import { useCallback, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { useCounterStore } from '../../store/counterStore';
import { useHaptics } from '../../hooks/useHaptics';
import { useTranslation } from '../../hooks/useTranslation';
import BigClickArea from '../../components/BigClickArea';
import { showInterstitialAd } from '../../utils/adManager';
import Confetti from '../../components/Confetti';
import { playClickSound } from '../../utils/soundManager';
import EditCounterModal from '../../components/EditCounterModal';
import ShareModal from '../../components/ShareModal';
import MilestoneCelebration from '../../components/MilestoneCelebration';
import NoteInput from '../../components/NoteInput';
import { goalProgressPercent, hasValidGoal } from '../../utils/constants';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function CounterDetailScreen() {
  const { id } = useLocalSearchParams() as { id: string };
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { triggerHaptic, toggleHaptic, getIsEnabled } = useHaptics();
  const { t, language } = useTranslation();

  const counter = useCounterStore((s) => s.counters.find((c) => c.id === id));
  const incrementCounter = useCounterStore((s) => s.incrementCounter);
  const decrementCounter = useCounterStore((s) => s.decrementCounter);
  const resetCounter = useCounterStore((s) => s.resetCounter);
  const updateCounter = useCounterStore((s) => s.updateCounter);
  const soundEnabled = useCounterStore((s) => s.soundEnabled);
  const selectedSound = useCounterStore((s) => s.selectedSound);

  const hapticEnabled = getIsEnabled();
  const [showConfetti, setShowConfetti] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [shareVisible, setShareVisible] = useState(false);
  const [noteInputVisible, setNoteInputVisible] = useState(false);
  const prevValueRef = React.useRef(counter ? counter.value : 0);

  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerStartTime, setTimerStartTime] = useState<number | null>(null);
  const [accumulatedTime, setAccumulatedTime] = useState(0);
  const [tick, setTick] = useState(0);

  const timerDuration = counter?.isOnBreak
    ? (counter?.breakDuration || 300)
    : (counter?.timerDuration || 1500);

  // Reset timer on config/id change
  useEffect(() => {
    setIsTimerRunning(false);
    setTimerStartTime(null);
    setAccumulatedTime(0);
  }, [id, counter?.mode, timerDuration]);

  // Tick interval to trigger re-renders
  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 250);
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const getActiveSeconds = useCallback(() => {
    if (!counter) return 0;
    if (counter.mode === 'timer') {
      if (!isTimerRunning || !timerStartTime) {
        return Math.max(0, timerDuration - accumulatedTime);
      }
      const delta = Math.floor((Date.now() - timerStartTime) / 1000);
      return Math.max(0, timerDuration - accumulatedTime - delta);
    } else if (counter.mode === 'stopwatch') {
      if (!isTimerRunning || !timerStartTime) {
        return accumulatedTime;
      }
      const delta = Math.floor((Date.now() - timerStartTime) / 1000);
      return accumulatedTime + delta;
    }
    return 0;
  }, [counter, isTimerRunning, timerStartTime, accumulatedTime, timerDuration]);

  const activeSeconds = getActiveSeconds();

  const handleTimerPress = useCallback(() => {
    if (!isTimerRunning) {
      setTimerStartTime(Date.now());
      setIsTimerRunning(true);
    } else {
      if (timerStartTime) {
        const delta = Math.floor((Date.now() - timerStartTime) / 1000);
        setAccumulatedTime((prev) => prev + delta);
      }
      setTimerStartTime(null);
      setIsTimerRunning(false);
    }
    if (hapticEnabled) triggerHaptic();
  }, [isTimerRunning, timerStartTime, hapticEnabled, triggerHaptic]);

  const formatTimerTime = useCallback((totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, []);

  const handleResetTimer = useCallback(() => {
    setIsTimerRunning(false);
    setTimerStartTime(null);
    setAccumulatedTime(0);
    if (hapticEnabled) triggerHaptic();
  }, [hapticEnabled, triggerHaptic]);

  useEffect(() => {
    if (!counter) return;
    const prevVal = prevValueRef.current;
    prevValueRef.current = counter.value;

    if (
      hasValidGoal(counter.targetGoal) &&
      prevVal < counter.targetGoal &&
      counter.value >= counter.targetGoal
    ) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [counter?.value, counter?.targetGoal]);

  const valueScale = useSharedValue(1);

  const valueAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: valueScale.value }],
  }));

  const handleIncrement = useCallback(() => {
    if (!id) return;
    incrementCounter(id);
    if (hapticEnabled) triggerHaptic();
    if (soundEnabled) playClickSound(selectedSound);
    valueScale.value = withSequence(
      withSpring(1.12, { damping: 6, stiffness: 300 }),
      withSpring(1, { damping: 8, stiffness: 200 })
    );
  }, [id, incrementCounter, hapticEnabled, triggerHaptic, valueScale, soundEnabled, selectedSound]);

  const handleIncrementWithNote = useCallback((note: string) => {
    if (!id) return;
    incrementCounter(id, note);
    if (hapticEnabled) triggerHaptic();
    if (soundEnabled) playClickSound(selectedSound);
    valueScale.value = withSequence(
      withSpring(1.12, { damping: 6, stiffness: 300 }),
      withSpring(1, { damping: 8, stiffness: 200 })
    );
  }, [id, incrementCounter, hapticEnabled, triggerHaptic, valueScale, soundEnabled, selectedSound]);

  const handleCompleteStopwatch = useCallback(() => {
    handleIncrement();
    setIsTimerRunning(false);
    setTimerStartTime(null);
    setAccumulatedTime(0);
  }, [handleIncrement]);

  // Completion watcher for timer mode
  useEffect(() => {
    let confettiTimer: NodeJS.Timeout;
    if (counter && counter.mode === 'timer' && isTimerRunning && activeSeconds <= 0) {
      setIsTimerRunning(false);
      setTimerStartTime(null);
      setAccumulatedTime(0);

      const isBreak = counter.isOnBreak || false;
      if (!isBreak) {
        // Work session completed
        const nextSessions = (counter.completedSessions || 0) + 1;
        const totalSetSessions = counter.sessionsPerSet || 4;

        handleIncrement();
        setShowConfetti(true);
        confettiTimer = setTimeout(() => setShowConfetti(false), 5000);

        useCounterStore.getState().updateCounter(counter.id, {
          isOnBreak: true,
          completedSessions: nextSessions,
        });

        const isLongBreak = nextSessions % totalSetSessions === 0;
        Alert.alert(
          isLongBreak ? t('longBreak') : t('onBreak'),
          isLongBreak ? t('pomodoroSetComplete') : t('pomodoroWorkComplete'),
          [{ text: t('close') || 'OK' }]
        );
      } else {
        // Break session completed
        useCounterStore.getState().updateCounter(counter.id, {
          isOnBreak: false,
        });

        Alert.alert(
          t('workSession'),
          t('pomodoroBreakComplete'),
          [{ text: t('close') || 'OK' }]
        );
      }
    }
    return () => {
      if (confettiTimer) clearTimeout(confettiTimer);
    };
  }, [activeSeconds, counter, isTimerRunning, handleIncrement, t, language]);

  const handleDecrement = useCallback(() => {
    if (!id) return;
    decrementCounter(id);
    if (hapticEnabled) triggerHaptic();
    if (soundEnabled) playClickSound(selectedSound);
    valueScale.value = withSequence(
      withSpring(0.88, { damping: 6, stiffness: 300 }),
      withSpring(1, { damping: 8, stiffness: 200 })
    );
  }, [id, decrementCounter, hapticEnabled, triggerHaptic, valueScale, soundEnabled, selectedSound]);

  const handleReset = useCallback(() => {
    if (!id || !counter) return;
    Alert.alert(
      t('resetCounterTitle'),
      t('resetCounterConfirm', { name: counter.name, value: counter.initialValue }),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('reset'),
          style: 'destructive',
          onPress: () => resetCounter(id),
        },
      ]
    );
  }, [id, counter, resetCounter, t]);

  const handleToggleHaptic = useCallback(() => {
    toggleHaptic();
  }, [toggleHaptic]);

  const handleGoBack = useCallback(() => {
    showInterstitialAd();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [router]);

  // ─── Zaman Formatlama Yardımcısı ──────────────────────────
  const formatTime = useCallback((timestamp: number) => {
    const date = new Date(timestamp);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (timestamp >= today.getTime()) {
      return `${hours}:${minutes}`;
    } else if (timestamp >= yesterday.getTime()) {
      return `${t('yesterday')} ${hours}:${minutes}`;
    } else {
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      return `${day}.${month} ${hours}:${minutes}`;
    }
  }, [language]);

  // ─── 7 Günlük Aktivite Hesaplama ────────────────────────
  const dailyActivity = React.useMemo(() => {
    if (!counter || !counter.history) return [];
    
    const days = [];
    const now = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const start = d.getTime();
      const end = start + 24 * 60 * 60 * 1000;
      
      const dailyLogs = counter.history.filter(
        (h) => h.timestamp >= start && h.timestamp < end
      );
      
      const incrementCount = dailyLogs.filter((h) => h.action === 'increment').length;
      
      const weekday = d.toLocaleDateString(language === 'tr' ? 'tr-TR' : 'en-US', {
        weekday: 'narrow',
      });
      
      days.push({
        label: weekday,
        count: incrementCount,
      });
    }
    
    return days;
  }, [counter, language]);

  // ─── Son 10 İşlemi Getir ─────────────────────────────────
  const recentHistory = React.useMemo(() => {
    if (!counter || !counter.history) return [];
    return counter.history.slice(0, 10);
  }, [counter]);

  if (!counter) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>{t('counterNotFound')}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: counter.color }]}>
      {/* Background fill (solid or gradient) */}
      {counter.backgroundType === 'gradient' && counter.gradientColors ? (
        <LinearGradient
          colors={counter.gradientColors as [string, string]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        >
          <View style={styles.gradientOverlay} />
        </LinearGradient>
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: counter.color }]}>
          <View style={styles.gradientOverlay} />
        </View>
      )}

      {/* Üst bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          style={styles.topButton}
          onPress={handleGoBack}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.topTitle} numberOfLines={1}>
          {counter.name}
        </Text>

        <TouchableOpacity
          style={styles.topButton}
          onPress={() => setEditModalVisible(true)}
        >
          <MaterialCommunityIcons name="pencil" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Kaydırılabilir İçerik */}
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 100 }
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Merkez: Sayı + Tıklama Alanı */}
        <View style={styles.centerArea}>
          {counter.mode === 'manual' ? (
            <>
              <Animated.Text style={[styles.bigValue, valueAnimatedStyle]}>
                {counter.value}
              </Animated.Text>
              <Text style={styles.totalLabel}>{t('totalClicks')}</Text>
            </>
          ) : (
            <>
              <Animated.Text style={[styles.bigValue, valueAnimatedStyle]}>
                {formatTimerTime(activeSeconds)}
              </Animated.Text>
              <Text style={styles.totalLabel}>
                {counter.mode === 'timer' ? t('modeTimer') : t('modeStopwatch')} • {counter.value} {t('clicks')}
              </Text>
              {counter.mode === 'timer' && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16 }}>
                  <MaterialCommunityIcons 
                    name={(counter.isOnBreak ? "coffee" : "timer-outline") as any} 
                    size={16} 
                    color="#FFFFFF" 
                  />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
                    {counter.isOnBreak ? t('onBreak') : t('workSession')}
                  </Text>
                  <Text style={{ fontSize: 12, fontWeight: '500', color: 'rgba(255,255,255,0.7)' }}>
                    • {counter.completedSessions || 0}/{counter.sessionsPerSet || 4} {t('sessionCount')}
                  </Text>
                </View>
              )}
            </>
          )}

          <BigClickArea
            color="#FFFFFF"
            onPress={counter.mode === 'manual' ? handleIncrement : handleTimerPress}
            onLongPress={counter.mode === 'manual' ? () => setNoteInputVisible(true) : undefined}
            isRunning={isTimerRunning}
            mode={counter.mode}
          />
        </View>

        {/* 🎯 Günlük Hedef & Seri Kartı */}
        {hasValidGoal(counter.targetGoal) && (
          <View style={[styles.statsCard, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
            <View style={styles.goalHeader}>
              <Text style={styles.sectionTitle}>{t('dailyGoal')}</Text>
              {counter.streak > 0 && (
                <View style={styles.streakBadgeDetail}>
                  <Text style={styles.streakTextDetail}>🔥 {counter.streak} {t('streak')}</Text>
                </View>
              )}
            </View>
            <View style={styles.goalProgressContainer}>
              <Text style={styles.goalProgressText}>
                {t('progress', { current: counter.value, target: counter.targetGoal })}
              </Text>
              <View style={[styles.goalProgressBarBackground, { backgroundColor: 'rgba(255,255,255,0.2)', position: 'relative' }]}>
                <View
                  style={[
                    styles.goalProgressBarFill,
                    {
                      backgroundColor: '#FFFFFF',
                      width: `${goalProgressPercent(counter.value, counter.targetGoal)}%`,
                    },
                  ]}
                />
                {/* Milestone Indicators on Progress Bar */}
                {counter.milestones && counter.milestones.map((milestone, idx) => {
                  const percent = goalProgressPercent(milestone, counter.targetGoal);
                  const isCompleted = counter.completedMilestones?.includes(milestone);
                  return (
                    <View
                      key={idx}
                      style={{
                        position: 'absolute',
                        left: `${percent}%`,
                        top: 0,
                        bottom: 0,
                        width: 2,
                        backgroundColor: isCompleted ? '#FFE082' : 'rgba(255, 255, 255, 0.4)',
                        zIndex: 2,
                      }}
                    />
                  );
                })}
              </View>

              {/* Milestone Checklist */}
              {counter.milestones && counter.milestones.length > 0 && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 10 }}>
                  {counter.milestones.map((milestone, idx) => {
                    const isCompleted = counter.completedMilestones?.includes(milestone);
                    return (
                      <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <MaterialCommunityIcons 
                          name={isCompleted ? "check-circle" : "circle-outline"} 
                          size={14} 
                          color={isCompleted ? '#FFE082' : 'rgba(255, 255, 255, 0.5)'} 
                        />
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '600',
                            color: isCompleted ? '#FFE082' : 'rgba(255, 255, 255, 0.6)',
                          }}
                        >
                          {milestone}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}
              {counter.value >= counter.targetGoal && (
                <Text style={styles.goalSuccessText}>
                  {t('goalReached')}
                </Text>
              )}
            </View>
          </View>
        )}

        {/* 📊 Haftalık Aktivite Kartı */}
        <View style={[styles.statsCard, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
          <Text style={styles.sectionTitle}>{t('last7Days')}</Text>
          <View style={styles.chartContainer}>
            {dailyActivity.map((day, idx) => {
              const maxCount = Math.max(...dailyActivity.map(d => d.count), 1);
              const barHeight = (day.count / maxCount) * 80;
              return (
                <View key={idx} style={styles.chartColumn}>
                  <Text style={styles.chartValue}>{day.count > 0 ? day.count : ''}</Text>
                  <View style={[styles.chartBarWrapper, { height: 80 }]}>
                    <View style={[styles.chartBar, { height: Math.max(3, barHeight) }]} />
                  </View>
                  <Text style={styles.chartLabel}>{day.label}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* 📜 İşlem Geçmişi Kartı */}
        <View style={[styles.historyCard, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
          <Text style={styles.sectionTitle}>{t('activityHistory')}</Text>
          {recentHistory.length === 0 ? (
            <Text style={styles.noActivityText}>{t('noActivity')}</Text>
          ) : (
            recentHistory.map((item, idx) => (
              <View key={idx} style={[styles.historyItem, { flexDirection: 'column', alignItems: 'stretch', paddingVertical: 12 }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={styles.historyLeft}>
                    <MaterialCommunityIcons
                      name={
                        item.action === 'increment'
                          ? 'plus-circle-outline'
                          : item.action === 'decrement'
                          ? 'minus-circle-outline'
                          : 'refresh-circle'
                      }
                      size={20}
                      color="#FFFFFF"
                    />
                    <Text style={styles.historyActionText} numberOfLines={1}>
                      {t(
                        item.action === 'increment'
                          ? 'actionIncrement'
                          : item.action === 'decrement'
                          ? 'actionDecrement'
                          : 'actionReset',
                        { val: item.value }
                      )}
                    </Text>
                  </View>
                  <Text style={styles.historyTimeText}>
                    {formatTime(item.timestamp)}
                  </Text>
                </View>
                {item.note ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 28, marginTop: 4 }}>
                    <MaterialCommunityIcons name="note-text" size={12} color="rgba(255,255,255,0.7)" />
                    <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginLeft: 4, fontStyle: 'italic' }}>
                      {item.note}
                    </Text>
                  </View>
                ) : null}
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Alt Kontroller (Floating) */}
      <View style={[styles.bottomBar, { bottom: insets.bottom + 16 }]}>
        {/* Sol Aksiyon Butonu */}
        {counter.mode === 'manual' ? (
          <TouchableOpacity
            style={styles.bottomButton}
            onPress={handleDecrement}
          >
            <MaterialCommunityIcons name="minus" size={28} color="#FFFFFF" />
          </TouchableOpacity>
        ) : counter.mode === 'timer' ? (
          <TouchableOpacity
            style={[
              styles.bottomButton,
              (!isTimerRunning && accumulatedTime === 0) && styles.disabledButton,
            ]}
            onPress={handleResetTimer}
            disabled={!isTimerRunning && accumulatedTime === 0}
          >
            <MaterialCommunityIcons
              name="timer-off"
              size={26}
              color={(!isTimerRunning && accumulatedTime === 0) ? 'rgba(255,255,255,0.4)' : '#FFFFFF'}
            />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[
              styles.bottomButton,
              (!isTimerRunning && accumulatedTime === 0) && styles.disabledButton,
            ]}
            onPress={handleCompleteStopwatch}
            disabled={!isTimerRunning && accumulatedTime === 0}
          >
            <MaterialCommunityIcons
              name="check-bold"
              size={26}
              color={(!isTimerRunning && accumulatedTime === 0) ? 'rgba(255,255,255,0.4)' : '#FFFFFF'}
            />
          </TouchableOpacity>
        )}

        {/* Sıfırla */}
        <TouchableOpacity
          style={[styles.bottomButton, styles.resetButton]}
          onPress={handleReset}
        >
          <MaterialCommunityIcons name="refresh" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Paylaş */}
        <TouchableOpacity
          style={[styles.bottomButton, styles.resetButton]}
          onPress={() => setShareVisible(true)}
        >
          <MaterialCommunityIcons name="share-variant" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Haptic Toggle */}
        <TouchableOpacity
          style={[
            styles.bottomButton,
            !hapticEnabled && styles.disabledButton,
          ]}
          onPress={handleToggleHaptic}
        >
          <MaterialCommunityIcons
            name={hapticEnabled ? 'vibrate' : 'vibrate-off'}
            size={24}
            color={hapticEnabled ? '#FFFFFF' : 'rgba(255,255,255,0.4)'}
          />
        </TouchableOpacity>
      </View>

      {/* Confetti Overlay */}
      {showConfetti && <Confetti />}

      {/* Milestone Celebration Overlay */}
      <MilestoneCelebration />

      {/* Edit Counter Modal */}
      <EditCounterModal
        visible={editModalVisible}
        onClose={() => setEditModalVisible(false)}
        counter={counter}
      />

      {/* Share Modal */}
      <ShareModal
        visible={shareVisible}
        onClose={() => setShareVisible(false)}
        counter={counter}
      />

      {/* Note Input Modal */}
      <NoteInput
        visible={noteInputVisible}
        onClose={() => setNoteInputVisible(false)}
        onSubmit={handleIncrementWithNote}
        themeColor={counter.color}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '50%',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    zIndex: 10,
  },
  topButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  topTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginHorizontal: 8,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 16,
    alignItems: 'center',
  },
  centerArea: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    marginBottom: 10,
  },
  bigValue: {
    fontSize: 80,
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.15)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  totalLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '500',
    marginTop: 4,
    marginBottom: 20,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  statsCard: {
    width: SCREEN_WIDTH - 32,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 1,
    opacity: 0.9,
  },
  chartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 120,
    paddingHorizontal: 4,
  },
  chartColumn: {
    alignItems: 'center',
    flex: 1,
  },
  chartValue: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  chartBarWrapper: {
    width: 14,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 7,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  chartBar: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 7,
  },
  chartLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 8,
    opacity: 0.7,
  },
  historyCard: {
    width: SCREEN_WIDTH - 32,
    borderRadius: 20,
    padding: 18,
    marginBottom: 24,
  },
  noActivityText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
    paddingVertical: 12,
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  historyActionText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  historyTimeText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '500',
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
    paddingHorizontal: 32,
    zIndex: 10,
  },
  bottomButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  resetButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  disabledButton: {
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  notFound: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#121212',
  },
  notFoundText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  streakTopButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  streakTopText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  streakBadgeDetail: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  streakTextDetail: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  goalProgressContainer: {
    width: '100%',
  },
  goalProgressText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  goalProgressBarBackground: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    width: '100%',
  },
  goalProgressBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  goalSuccessText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFE082',
    marginTop: 8,
    textAlign: 'right',
  },
});
