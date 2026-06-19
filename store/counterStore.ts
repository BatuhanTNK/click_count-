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
} from '../utils/storage';
import { MAX_HISTORY_LENGTH } from '../utils/constants';
import { useAchievementStore } from './achievementStore';
import { syncCountersToWidget, syncCountersFromWidget } from '../utils/widgetSync';
import { scheduleDailyReminder, cancelReminder } from '../utils/notificationManager';
import { translations } from '../utils/i18n';

// ─── Store Interface ────────────────────────────────
interface CounterStore {
  counters: Counter[];
  isLoading: boolean;
  unlockedSlots: number;
  language: 'en' | 'tr';
  soundEnabled: boolean;
  selectedSound: 'mechanical' | 'bubble' | 'tink';
  themePreference: 'system' | 'light' | 'dark' | 'sunset' | 'ocean' | 'neon';
  hapticsEnabled: boolean;
  dailyChallengeCompletedDate: string | null;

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
  }) => void;
  removeCounter: (id: string) => void;
  incrementCounter: (id: string) => void;
  decrementCounter: (id: string) => void;
  resetCounter: (id: string) => void;
  updateCounter: (
    id: string,
    data: Partial<Pick<Counter, 'name' | 'step' | 'color' | 'icon' | 'targetGoal' | 'reminderEnabled' | 'reminderTime' | 'categoryId' | 'mode' | 'timerDuration' | 'backgroundType' | 'gradientColors'>>
  ) => void;
  reorderCounters: (newCounters: Counter[]) => void;
  unlockSlot: () => void;
  setLanguage: (lang: 'en' | 'tr') => void;
  setSoundEnabled: (enabled: boolean) => void;
  setSelectedSound: (sound: 'mechanical' | 'bubble' | 'tink') => void;
  setThemePreference: (pref: 'system' | 'light' | 'dark' | 'sunset' | 'ocean' | 'neon') => void;
  setHapticsEnabled: (enabled: boolean) => void;
  setDailyChallengeCompletedDate: (dateString: string) => void;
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



    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const yesterdayStart = todayStart.getTime() - 24 * 60 * 60 * 1000;

    // Günlük hedefe ulaşma serisini (streak) kontrol et, eski serileri sıfırla ve kategori ataması yap
    const counters = rawCounters.map((c) => {
      const streak = c.streak || 0;
      const categoryId = c.categoryId || 'uncategorized';
      const mode = c.mode || 'manual';
      const timerDuration = c.timerDuration || 1500;
      const backgroundType = c.backgroundType || 'color';
      const gradientColors = c.gradientColors;
      const updatedItem = { ...c, streak, categoryId, mode, timerDuration, backgroundType, gradientColors };
      if (c.targetGoal && streak > 0 && c.lastCompletedAt && c.lastCompletedAt < yesterdayStart) {
        updatedItem.streak = 0;
      }
      return updatedItem;
    });

    set({
      counters,
      unlockedSlots,
      language,
      soundEnabled,
      selectedSound,
      themePreference,
      hapticsEnabled,
      dailyChallengeCompletedDate,
      isLoading: false,
    });


    // Bi-directional sync with Android AppWidget on load
    await syncCountersFromWidget(counters, (updated) => set({ counters: updated }));

    await syncCountersToWidget(get().counters);

  },

  // ── Yeni Sayaç Ekle ──────────────────────────────
  addCounter: (data) => {
    const now = Date.now();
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
    };

    if (data.reminderEnabled && data.reminderTime) {
      const lang = get().language;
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
    set({ counters: updated });
    saveCountersToStorage(updated);
    syncCountersToWidget(updated);
    useAchievementStore.getState().checkAchievements(updated);
  },

  // ── Sayaç Sil ─────────────────────────────────────
  removeCounter: (id) => {
    cancelReminder(id);
    const updated = get().counters.filter((c) => c.id !== id);
    set({ counters: updated });
    saveCountersToStorage(updated);
    syncCountersToWidget(updated);
  },

  // ── Değeri Artır ──────────────────────────────────
  incrementCounter: (id) => {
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

      return {
        ...c,
        value: newValue,
        updatedAt: Date.now(),
        history,
        streak,
        lastCompletedAt,
      };
    });

    set({ counters: updated });
    saveCountersToStorage(updated);
    syncCountersToWidget(updated);
    useAchievementStore.getState().checkAchievements(updated);
  },

  // ── Değeri Azalt ──────────────────────────────────
  decrementCounter: (id) => {
    const updated = get().counters.map((c) => {
      if (c.id !== id) return c;

      const newValue = Math.max(0, c.value - c.step);
      const historyEntry: CounterHistory = {
        timestamp: Date.now(),
        value: newValue,
        action: 'decrement',
      };
      const history = [historyEntry, ...c.history].slice(0, MAX_HISTORY_LENGTH);

      return { ...c, value: newValue, updatedAt: Date.now(), history };
    });

    set({ counters: updated });
    saveCountersToStorage(updated);
    syncCountersToWidget(updated);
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

      return {
        ...c,
        value: c.initialValue,
        updatedAt: Date.now(),
        history,
      };
    });

    set({ counters: updated });
    saveCountersToStorage(updated);
    syncCountersToWidget(updated);
  },

  // ── Sayaç Ayarlarını Güncelle ─────────────────────
  updateCounter: (id, data) => {
    const updated = get().counters.map((c) => {
      if (c.id !== id) return c;
      const updatedCounter = { ...c, ...data, updatedAt: Date.now() };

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

    set({ counters: updated });
    saveCountersToStorage(updated);
    syncCountersToWidget(updated);
  },

  reorderCounters: (newCounters) => {
    set({ counters: newCounters });
    saveCountersToStorage(newCounters);
    syncCountersToWidget(newCounters);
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
}));
