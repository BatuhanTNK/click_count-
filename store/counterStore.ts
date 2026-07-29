import { create } from 'zustand';
import uuid from 'react-native-uuid';
import { Counter, CounterHistory } from '../types';
import {
  loadCountersFromStorage,
  saveCountersToStorage,
  loadUnlockedSlots,
  saveUnlockedSlots,
  loadLanguageFromStorage,
  saveLanguageToStorage,
  loadSoundEnabledFromStorage,
  saveSoundEnabledToStorage,
  loadSelectedSoundFromStorage,
  saveSelectedSoundToStorage,
  loadThemePreferenceFromStorage,
  saveThemePreferenceToStorage,
  loadHapticsEnabledFromStorage,
  saveHapticsEnabledToStorage,
  loadDailyChallengeCompletedDateFromStorage,
  saveDailyChallengeCompletedDateToStorage,
  loadWeeklyReportSettings,
  saveWeeklyReportSettings,
} from '../utils/storage';
import { MAX_HISTORY_LENGTH } from '../utils/constants';
import { useAchievementStore } from './achievementStore';
import { syncCountersToWidget, syncCountersFromWidget } from '../utils/widgetSync';
import {
  scheduleDailyReminder,
  cancelReminder,
  sendGoalProgressNotification,
  scheduleStreakRiskDigest,
} from '../utils/notificationManager';
import { translations } from '../utils/i18n';
import { updateWeeklyReportSchedule } from '../utils/weeklyReportManager';

// ─── Streak Risk Digest Helper ────────────────────
// Risk altındaki tüm sayaçları toplayıp tek bir özet bildirim planlar;
// sayaç başına ayrı bildirim yığılmasını (pile-up) önler.
const updateStreakRiskDigest = (counters: Counter[], lang: 'en' | 'tr' | 'de' | 'es' | 'ar') => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayStartTime = todayStart.getTime();

  const atRiskCounters = counters
    .filter((c) => {
      if (!c.targetGoal || c.targetGoal <= 0) return false;
      const completedToday = c.value >= c.targetGoal && c.lastCompletedAt && c.lastCompletedAt >= todayStartTime;
      return !completedToday;
    })
    .map((c) => ({ id: c.id, name: c.name }));

  const title = translations[lang]?.streakRiskTitle || 'Streak at Risk! ⚡';
  const bodyPrefix = translations[lang]?.streakRiskDigestIntro || 'Don\'t lose your streaks today! A few clicks left on:';
  // Schedule daily for 20:00 (8 PM); empty list cancels the digest
  scheduleStreakRiskDigest(atRiskCounters, title, bodyPrefix, 20, 0);
};

// ─── Save & Sync Counters Helper ───────────────────
const saveAndSyncCounters = (updated: Counter[], set: any, get: any) => {
  set({ counters: updated });
  saveCountersToStorage(updated);
  syncCountersToWidget(updated);
  updateStreakRiskDigest(updated, get().language);
  if (get().weeklyReportEnabled) {
    updateWeeklyReportSchedule(
      updated,
      true,
      get().weeklyReportDay,
      get().weeklyReportHour,
      get().weeklyReportMinute,
      get().language
    );
  }
};

// ─── Store Interface ────────────────────────────────
interface CounterStore {
  counters: Counter[];
  isLoading: boolean;
  unlockedSlots: number;
  language: 'en' | 'tr' | 'de' | 'es' | 'ar';
  soundEnabled: boolean;
  selectedSound: 'mechanical' | 'bubble' | 'tink';
  themePreference: 'system' | 'light' | 'dark' | 'sunset' | 'ocean' | 'neon';
  hapticsEnabled: boolean;
  dailyChallengeCompletedDate: string | null;

  // Milestones Celebration State
  milestoneCelebration: { counterId: string; milestone: number; percentage: number } | null;
  setMilestoneCelebration: (celebration: { counterId: string; milestone: number; percentage: number } | null) => void;

  // Actions
  loadCounters: () => Promise<void>;
  addCounter: (data: {
    name: string;
    initialValue: number;
    step: number;
    color: string;
    icon: string;
    targetGoal?: number;
    categoryId?: string;
    mode?: 'manual' | 'timer' | 'stopwatch';
    timerDuration?: number;
    reminderEnabled?: boolean;
    reminderTime?: { hour: number; minute: number };
    backgroundType?: 'color' | 'gradient';
    gradientColors?: string[];
    // Auto reset & Milestones & Pomodoro+ Settings
    autoResetInterval?: 'none' | 'daily' | 'weekly' | 'monthly';
    milestones?: number[];
    breakDuration?: number;
    sessionsPerSet?: number;
    tags?: string[];
    groupId?: string;
  }) => void;
  removeCounter: (id: string) => void;
  incrementCounter: (id: string, note?: string) => void;
  decrementCounter: (id: string, note?: string) => void;
  resetCounter: (id: string) => void;
  updateCounter: (
    id: string,
    data: Partial<Counter>
  ) => void;
  reorderCounters: (newCounters: Counter[]) => void;
  unlockSlot: () => void;
  setLanguage: (lang: 'en' | 'tr' | 'de' | 'es' | 'ar') => void;
  setSoundEnabled: (enabled: boolean) => void;
  setSelectedSound: (sound: 'mechanical' | 'bubble' | 'tink') => void;
  setThemePreference: (pref: 'system' | 'light' | 'dark' | 'sunset' | 'ocean' | 'neon') => void;
  setHapticsEnabled: (enabled: boolean) => void;
  setDailyChallengeCompletedDate: (dateString: string) => void;
  
  weeklyReportEnabled: boolean;
  weeklyReportDay: number;
  weeklyReportHour: number;
  weeklyReportMinute: number;
  setWeeklyReportSettings: (enabled: boolean, day: number, hour: number, minute: number) => Promise<void>;
}

// ─── Zustand Store ──────────────────────────────────
export const useCounterStore = create<CounterStore>((set, get) => ({
  counters: [],
  isLoading: true,
  unlockedSlots: 3,
  language: 'en',
  soundEnabled: true,
  selectedSound: 'mechanical',
  themePreference: 'system',
  hapticsEnabled: true,
  dailyChallengeCompletedDate: null,
  weeklyReportEnabled: false,
  weeklyReportDay: 1,
  weeklyReportHour: 10,
  weeklyReportMinute: 0,
  milestoneCelebration: null,
  setMilestoneCelebration: (celebration) => set({ milestoneCelebration: celebration }),

  loadCounters: async () => {
    set({ isLoading: true });
    const rawCounters = await loadCountersFromStorage();
    const unlockedSlots = await loadUnlockedSlots();
    const language = await loadLanguageFromStorage();
    const soundEnabled = await loadSoundEnabledFromStorage();
    const selectedSound = await loadSelectedSoundFromStorage();
    const themePreference = await loadThemePreferenceFromStorage();
    const hapticsEnabled = await loadHapticsEnabledFromStorage();
    const dailyChallengeCompletedDate = await loadDailyChallengeCompletedDateFromStorage();
    const weeklySettings = await loadWeeklyReportSettings();

    const nowTime = Date.now();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const yesterdayStart = todayStart.getTime() - 24 * 60 * 60 * 1000;

    let countersChanged = false;

    // Günlük hedefe ulaşma serisini (streak) kontrol et, eski serileri sıfırla, kategori ataması yap ve otomatik sıfırlamaları kontrol et
    const counters = rawCounters.map((c) => {
      const streak = c.streak || 0;
      const categoryId = c.categoryId || 'uncategorized';
      const mode = c.mode || 'manual';
      const timerDuration = c.timerDuration || 1500;
      const backgroundType = c.backgroundType || 'color';
      const gradientColors = c.gradientColors;
      
      let value = c.value;
      let lastAutoResetAt = c.lastAutoResetAt;
      let completedMilestones = c.completedMilestones || [];
      let history = c.history || [];

      // Eski kayıtlar için toplam tıklama sayısını history'den yaklaşık başlat
      let totalIncrements = c.totalIncrements;
      if (totalIncrements === undefined) {
        totalIncrements = history.filter((h) => h.action === 'increment').length;
        countersChanged = true;
      }

      let updatedItem = {
        ...c,
        value,
        streak,
        categoryId,
        mode,
        timerDuration,
        backgroundType,
        gradientColors,
        completedMilestones,
        history,
        lastAutoResetAt,
        totalIncrements,
      };

      if (c.targetGoal && streak > 0 && c.lastCompletedAt && c.lastCompletedAt < yesterdayStart) {
        updatedItem.streak = 0;
        countersChanged = true;
      }

      // ── Otomatik Sıfırlama Mantığı ──
      if (c.autoResetInterval && c.autoResetInterval !== 'none') {
        const lastReset = c.lastAutoResetAt || c.createdAt || nowTime;
        let shouldReset = false;
        const diffMs = nowTime - lastReset;

        if (c.autoResetInterval === 'daily') {
          shouldReset = diffMs >= 24 * 60 * 60 * 1000;
        } else if (c.autoResetInterval === 'weekly') {
          shouldReset = diffMs >= 7 * 24 * 60 * 60 * 1000;
        } else if (c.autoResetInterval === 'monthly') {
          shouldReset = diffMs >= 30 * 24 * 60 * 60 * 1000;
        }

        if (shouldReset) {
          updatedItem.value = c.initialValue;
          updatedItem.lastAutoResetAt = nowTime;
          const historyEntry: CounterHistory = {
            timestamp: nowTime,
            value: c.initialValue,
            action: 'auto_reset',
          };
          updatedItem.history = [historyEntry, ...history].slice(0, MAX_HISTORY_LENGTH);
          countersChanged = true;
        }
      }

      return updatedItem;
    });

    set({
      counters,
      unlockedSlots,
      language: language as any,
      soundEnabled,
      selectedSound,
      themePreference,
      hapticsEnabled,
      dailyChallengeCompletedDate,
      weeklyReportEnabled: weeklySettings.enabled,
      weeklyReportDay: weeklySettings.day,
      weeklyReportHour: weeklySettings.hour,
      weeklyReportMinute: weeklySettings.minute,
      isLoading: false,
    });

    // Update streak risk digest based on loaded state
    updateStreakRiskDigest(counters, language as any);

    // Update weekly report schedule
    updateWeeklyReportSchedule(
      counters,
      weeklySettings.enabled,
      weeklySettings.day,
      weeklySettings.hour,
      weeklySettings.minute,
      language as any
    );

    if (countersChanged) {
      saveCountersToStorage(counters);
    }

    // Bi-directional sync with Android AppWidget on load
    await syncCountersFromWidget(counters, (updated) => set({ counters: updated }));

    await syncCountersToWidget(get().counters);
  },

  // ── Yeni Sayaç Ekle ──────────────────────────────
  addCounter: (data) => {
    const now = Date.now();

    // Auto milestones calculation
    let milestones: number[] = [];
    if (data.targetGoal && data.targetGoal > 0) {
      const q25 = Math.round(data.targetGoal * 0.25);
      const q50 = Math.round(data.targetGoal * 0.50);
      const q75 = Math.round(data.targetGoal * 0.75);
      milestones = Array.from(new Set([q25, q50, q75]))
        .filter(m => m > 0 && m < data.targetGoal!)
        .sort((a, b) => a - b);
    }

    const newCounter: Counter = {
      id: uuid.v4() as string,
      name: data.name,
      value: data.initialValue,
      initialValue: data.initialValue,
      step: data.step,
      color: data.color,
      icon: data.icon,
      createdAt: now,
      updatedAt: now,
      history: [],
      targetGoal: data.targetGoal,
      streak: 0,
      categoryId: data.categoryId || 'uncategorized',
      mode: data.mode || 'manual',
      timerDuration: data.timerDuration || 1500,
      reminderEnabled: data.reminderEnabled || false,
      reminderTime: data.reminderTime || { hour: 20, minute: 0 },
      backgroundType: data.backgroundType || 'color',
      gradientColors: data.gradientColors,

      // Auto Reset
      autoResetInterval: data.autoResetInterval || 'none',
      lastAutoResetAt: now,

      // Milestones
      milestones: data.milestones || milestones,
      completedMilestones: [],

      // Pomodoro Timer
      breakDuration: data.breakDuration || 300,
      sessionsPerSet: data.sessionsPerSet || 4,
      completedSessions: 0,
      isOnBreak: false,

      // Notes & Tags
      tags: data.tags || [],
      groupId: data.groupId,

      // Lifetime clicks
      totalIncrements: 0,
    };

    const lang = get().language;
    if (data.reminderEnabled && data.reminderTime) {
      const title = translations[lang]?.reminder || 'Reminder';
      const body = (translations[lang]?.reminderMessage || 'Don\'t forget to track your "{name}" counter today!')
        .replace('{name}', data.name);
      scheduleDailyReminder(
        newCounter.id,
        title,
        body,
        data.reminderTime.hour,
        data.reminderTime.minute
      );
    }

    const updated = [...get().counters, newCounter];
    saveAndSyncCounters(updated, set, get);
    useAchievementStore.getState().checkAchievements(updated);
  },

  // ── Sayaç Sil ─────────────────────────────────────
  removeCounter: (id) => {
    cancelReminder(id);
    const updated = get().counters.filter((c) => c.id !== id);
    saveAndSyncCounters(updated, set, get);
  },

  // ── Değeri Artır ──────────────────────────────────
  incrementCounter: (id, note) => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayStartTime = todayStart.getTime();

    const updated = get().counters.map((c) => {
      if (c.id !== id) return c;

      const newValue = c.value + c.step;
      const historyEntry: CounterHistory = {
        timestamp: Date.now(),
        value: newValue,
        action: 'increment',
        note,
      };
      const history = [historyEntry, ...c.history].slice(0, MAX_HISTORY_LENGTH);

      let streak = c.streak || 0;
      let lastCompletedAt = c.lastCompletedAt;

      if (c.targetGoal && newValue >= c.targetGoal) {
        const completedToday = lastCompletedAt && lastCompletedAt >= todayStartTime;
        if (!completedToday) {
          streak += 1;
          lastCompletedAt = Date.now();
        }
      }

      // Check Milestones
      let completedMilestones = [...(c.completedMilestones || [])];
      if (c.targetGoal && c.milestones) {
        c.milestones.forEach((milestone) => {
          if (newValue >= milestone && !completedMilestones.includes(milestone)) {
            completedMilestones.push(milestone);
            const percentage = Math.round((milestone / c.targetGoal!) * 100);
            set({
              milestoneCelebration: {
                counterId: c.id,
                milestone,
                percentage,
              }
            });
          }
        });
      }

      // 80% progress notification check
      if (c.targetGoal && c.targetGoal > 0) {
        const threshold = Math.round(c.targetGoal * 0.8);
        if (c.value < threshold && newValue >= threshold) {
          const lang = get().language;
          const title = translations[lang]?.keepGoing || 'Keep going!';
          const body = (translations[lang]?.progressNotification80 || 'Almost there! You have completed 80% of your "{name}" goal today. Keep going! 🔥')
            .replace('{name}', c.name);
          sendGoalProgressNotification(c.id, title, body);
        }
      }

      const updatedCounter = {
        ...c,
        value: newValue,
        updatedAt: Date.now(),
        history,
        streak,
        lastCompletedAt,
        completedMilestones,
        totalIncrements: (c.totalIncrements || 0) + 1,
      };

      return updatedCounter;
    });

    saveAndSyncCounters(updated, set, get);
    useAchievementStore.getState().checkAchievements(updated);
  },

  // ── Değeri Azalt ──────────────────────────────────
  decrementCounter: (id, note) => {
    const updated = get().counters.map((c) => {
      if (c.id !== id) return c;

      const newValue = Math.max(0, c.value - c.step);
      const historyEntry: CounterHistory = {
        timestamp: Date.now(),
        value: newValue,
        action: 'decrement',
        note,
      };
      const history = [historyEntry, ...c.history].slice(0, MAX_HISTORY_LENGTH);

      const updatedCounter = { ...c, value: newValue, updatedAt: Date.now(), history };
      return updatedCounter;
    });

    saveAndSyncCounters(updated, set, get);
  },

  // ── Sıfırla ───────────────────────────────────────
  resetCounter: (id) => {
    const updated = get().counters.map((c) => {
      if (c.id !== id) return c;

      const historyEntry: CounterHistory = {
        timestamp: Date.now(),
        value: c.initialValue,
        action: 'reset',
      };
      const history = [historyEntry, ...c.history].slice(0, MAX_HISTORY_LENGTH);

      const updatedCounter = {
        ...c,
        value: c.initialValue,
        updatedAt: Date.now(),
        history,
        completedMilestones: [],
        completedSessions: 0,
        isOnBreak: false,
      };
      return updatedCounter;
    });

    saveAndSyncCounters(updated, set, get);
  },

  // ── Sayaç Ayarlarını Güncelle ─────────────────────
  updateCounter: (id, data) => {
    const updated = get().counters.map((c) => {
      if (c.id !== id) return c;

      // Milestone check and update
      let milestones = c.milestones;
      let completedMilestones = c.completedMilestones;
      if (data.targetGoal !== undefined && data.targetGoal !== c.targetGoal) {
        if (data.targetGoal > 0) {
          const q25 = Math.round(data.targetGoal * 0.25);
          const q50 = Math.round(data.targetGoal * 0.50);
          const q75 = Math.round(data.targetGoal * 0.75);
          milestones = Array.from(new Set([q25, q50, q75]))
            .filter(m => m > 0 && m < data.targetGoal!)
            .sort((a, b) => a - b);
          completedMilestones = (c.completedMilestones || []).filter(m => milestones!.includes(m));
        } else {
          milestones = [];
          completedMilestones = [];
        }
      }

      const updatedCounter = {
        ...c,
        ...data,
        milestones,
        completedMilestones,
        updatedAt: Date.now()
      };

      const reminderEnabledChanged = data.reminderEnabled !== undefined && data.reminderEnabled !== c.reminderEnabled;
      const reminderTimeChanged = data.reminderTime !== undefined && (
        data.reminderTime.hour !== c.reminderTime?.hour || 
        data.reminderTime.minute !== c.reminderTime?.minute
      );
      const nameChanged = data.name !== undefined && data.name !== c.name;

      if (reminderEnabledChanged || reminderTimeChanged || nameChanged) {
        const isEnabled = data.reminderEnabled !== undefined ? data.reminderEnabled : c.reminderEnabled;
        const time = data.reminderTime !== undefined ? data.reminderTime : c.reminderTime;
        
        if (isEnabled && time) {
          const lang = get().language;
          const title = translations[lang]?.reminder || 'Reminder';
          const body = (translations[lang]?.reminderMessage || 'Don\'t forget to track your "{name}" counter today!')
            .replace('{name}', updatedCounter.name);
          
          scheduleDailyReminder(
            id,
            title,
            body,
            time.hour,
            time.minute
          );
        } else {
          cancelReminder(id);
        }
      }

      return updatedCounter;
    });

    saveAndSyncCounters(updated, set, get);
  },

  reorderCounters: (newCounters) => {
    saveAndSyncCounters(newCounters, set, get);
  },

  // ── Slot Aç (Reklam sonrası) ──────────────────────
  unlockSlot: () => {
    const newSlots = get().unlockedSlots + 1;
    set({ unlockedSlots: newSlots });
    saveUnlockedSlots(newSlots);
  },

  // ── Dil Değiştir ──────────────────────────────────
  setLanguage: (lang) => {
    set({ language: lang });
    saveLanguageToStorage(lang);

    // Reschedule active notifications in the new language
    get().counters.forEach((c) => {
      if (c.reminderEnabled && c.reminderTime) {
        const title = translations[lang]?.reminder || 'Reminder';
        const body = (translations[lang]?.reminderMessage || 'Don\'t forget to track your "{name}" counter today!')
          .replace('{name}', c.name);
        
        scheduleDailyReminder(
          c.id,
          title,
          body,
          c.reminderTime.hour,
          c.reminderTime.minute
        );
      }
    });

    // Reschedule the streak risk digest in the new language
    updateStreakRiskDigest(get().counters, lang);
  },

  // ── Ses Açık/Kapalı Tercihini Değiştir ──────────────
  setSoundEnabled: (enabled) => {
    set({ soundEnabled: enabled });
    saveSoundEnabledToStorage(enabled);
  },

  // ── Ses Tipi Tercihini Değiştir ──────────────────────
  setSelectedSound: (sound) => {
    set({ selectedSound: sound });
    saveSelectedSoundToStorage(sound);
  },

  // ── Tema Tercihini Değiştir ──────────────────────────
  setThemePreference: (pref) => {
    set({ themePreference: pref });
    saveThemePreferenceToStorage(pref);
  },

  // ── Titreşim Açık/Kapalı Tercihini Değiştir ──────────────
  setHapticsEnabled: (enabled) => {
    set({ hapticsEnabled: enabled });
    saveHapticsEnabledToStorage(enabled);
  },

  // ── Günlük Görev Tamamlanma Tarihini Değiştir ──────────────
  setDailyChallengeCompletedDate: (dateString) => {
    set({ dailyChallengeCompletedDate: dateString });
    saveDailyChallengeCompletedDateToStorage(dateString);
  },

  // ── Haftalık Rapor Ayarlarını Değiştir ────────────────
  setWeeklyReportSettings: async (enabled, day, hour, minute) => {
    set({
      weeklyReportEnabled: enabled,
      weeklyReportDay: day,
      weeklyReportHour: hour,
      weeklyReportMinute: minute,
    });
    await saveWeeklyReportSettings(enabled, day, hour, minute);
    await updateWeeklyReportSchedule(
      get().counters,
      enabled,
      day,
      hour,
      minute,
      get().language
    );
  },
}));
