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
  }) => void;
  removeCounter: (id: string) => void;
  incrementCounter: (id: string) => void;
  decrementCounter: (id: string) => void;
  resetCounter: (id: string) => void;
  updateCounter: (
    id: string,
    data: Partial<Pick<Counter, 'name' | 'step' | 'color' | 'icon' | 'targetGoal' | 'reminderEnabled' | 'reminderTime'>>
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
    console.log('counterStore.loadCounters starting...');
    set({ isLoading: true });
    const rawCounters = await loadCountersFromStorage();
    const unlockedSlots = await loadUnlockedSlots();
    const language = await loadLanguageFromStorage();
    const soundEnabled = await loadSoundEnabledFromStorage();
    const selectedSound = await loadSelectedSoundFromStorage();
    const themePreference = await loadThemePreferenceFromStorage();
    const hapticsEnabled = await loadHapticsEnabledFromStorage();
    const dailyChallengeCompletedDate = await loadDailyChallengeCompletedDateFromStorage();

    console.log('counterStore.loadCounters storage loaded: rawCounters =', rawCounters.length, 'language =', language);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const yesterdayStart = todayStart.getTime() - 24 * 60 * 60 * 1000;

    // Günlük hedefe ulaşma serisini (streak) kontrol et ve eski serileri sıfırla
    const counters = rawCounters.map((c) => {
      const streak = c.streak || 0;
      if (c.targetGoal && streak > 0 && c.lastCompletedAt && c.lastCompletedAt < yesterdayStart) {
        return { ...c, streak: 0 };
      }
      return { ...c, streak };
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

    console.log('counterStore.loadCounters store state updated. Syncing counters from widget...');
    // Bi-directional sync with Android AppWidget on load
    await syncCountersFromWidget(counters, (updated) => set({ counters: updated }));
    console.log('counterStore.loadCounters sync from widget completed. Syncing counters to widget...');
    await syncCountersToWidget(get().counters);
    console.log('counterStore.loadCounters fully completed!');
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
    };

    const updated = [...get().counters, newCounter];
    set({ counters: updated });
    saveCountersToStorage(updated);
    syncCountersToWidget(updated);
    useAchievementStore.getState().checkAchievements(updated);
  },

  // ── Sayaç Sil ─────────────────────────────────────
  removeCounter: (id) => {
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
      return { ...c, ...data, updatedAt: Date.now() };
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
