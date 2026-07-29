import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Counter } from '../types';

const ACHIEVEMENTS_KEY = '@click_and_count_achievements';

export interface Achievement {
  id: string;
  titleKey: string;
  descKey: string;
  icon: string;
  conditionDesc: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_step',
    titleKey: 'achievementFirstStep',
    descKey: 'achievementFirstStepDesc',
    icon: 'baby-carriage',
    conditionDesc: 'Create your first counter',
  },
  {
    id: 'decade',
    titleKey: 'achievementTen',
    descKey: 'achievementTenDesc',
    icon: 'numeric-10-box-outline',
    conditionDesc: 'Make 10 clicks on any counter',
  },
  {
    id: 'century',
    titleKey: 'achievementHundred',
    descKey: 'achievementHundredDesc',
    icon: 'numeric-99-plus-box-outline',
    conditionDesc: 'Make 100 clicks on any counter',
  },
  {
    id: 'millennial',
    titleKey: 'achievementThousand',
    descKey: 'achievementThousandDesc',
    icon: 'trophy-award',
    conditionDesc: 'Make 1000 clicks on any counter',
  },
  {
    id: 'week_streak',
    titleKey: 'achievementWeekStreak',
    descKey: 'achievementWeekStreakDesc',
    icon: 'fire-circle',
    conditionDesc: '7-day streak on any counter',
  },
  {
    id: 'month_streak',
    titleKey: 'achievementMonthStreak',
    descKey: 'achievementMonthStreakDesc',
    icon: 'crown-outline',
    conditionDesc: '30-day streak on any counter',
  },
  {
    id: 'five_counters',
    titleKey: 'achievementFiveCounters',
    descKey: 'achievementFiveCountersDesc',
    icon: 'view-grid-plus-outline',
    conditionDesc: 'Create 5 different counters',
  },
  {
    id: 'daily_challenger',
    titleKey: 'achievementDailyChallenger',
    descKey: 'achievementDailyChallengerDesc',
    icon: 'calendar-check',
    conditionDesc: 'Complete a daily challenge',
  },
];

interface AchievementStore {
  unlockedIds: string[];
  newlyUnlocked: Achievement | null;
  unlockedQueue: Achievement[];
  isLoading: boolean;
  loadAchievements: () => Promise<void>;
  checkAchievements: (counters: Counter[]) => void;
  clearNewlyUnlocked: () => void;
  unlockAchievement: (id: string) => void;
}

export const useAchievementStore = create<AchievementStore>((set, get) => ({
  unlockedIds: [],
  newlyUnlocked: null,
  unlockedQueue: [],
  isLoading: true,

  loadAchievements: async () => {
    try {
      const json = await AsyncStorage.getItem(ACHIEVEMENTS_KEY);
      if (json !== null) {
        set({ unlockedIds: JSON.parse(json) as string[], isLoading: false });
      } else {
        set({ unlockedIds: [], isLoading: false });
      }
    } catch (error) {
      console.error('loadAchievements error:', error);
      set({ unlockedIds: [], isLoading: false });
    }
  },

  checkAchievements: (counters) => {
    const { unlockedIds } = get();
    const newUnlocked: string[] = [...unlockedIds];
    const newAchievements: Achievement[] = [];

    const unlock = (id: string) => {
      if (!newUnlocked.includes(id)) {
        newUnlocked.push(id);
        const ach = ACHIEVEMENTS.find((a) => a.id === id);
        if (ach) {
          newAchievements.push(ach);
        }
      }
    };

    // 1. First Step (İlk Adım)
    if (counters.length >= 1) {
      unlock('first_step');
    }

    // 2. Five Counters (Çoklu Takipçi)
    if (counters.length >= 5) {
      unlock('five_counters');
    }

    // Check individual counter conditions
    counters.forEach((c) => {
      // Lifetime click count (history 200 kayıtla sınırlı olduğundan kalıcı alan kullanılır)
      const clicks = c.totalIncrements ?? c.history.filter((h) => h.action === 'increment').length;

      // 3. Decade (10 clicks)
      if (clicks >= 10) {
        unlock('decade');
      }
      // 4. Century (100 clicks)
      if (clicks >= 100) {
        unlock('century');
      }
      // 5. Millennial (1000 clicks)
      if (clicks >= 1000) {
        unlock('millennial');
      }
      // 6. Week Streak (7 days)
      if (c.streak >= 7) {
        unlock('week_streak');
      }
      // 7. Month Streak (30 days)
      if (c.streak >= 30) {
        unlock('month_streak');
      }
    });

    if (newUnlocked.length !== unlockedIds.length) {
      // Kuyruk sistemi: ilk başarımı hemen göster, gerisini kuyruğa al
      const firstNew = newAchievements[0] || null;
      const queueRest = newAchievements.slice(1);
      set({
        unlockedIds: newUnlocked,
        newlyUnlocked: firstNew,
        unlockedQueue: [...get().unlockedQueue, ...queueRest],
      });
      AsyncStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(newUnlocked)).catch((err) =>
        console.error('saveAchievements error:', err)
      );
    }
  },

  clearNewlyUnlocked: () => {
    const { unlockedQueue } = get();
    if (unlockedQueue.length > 0) {
      // Kuyruktan sıradaki başarımı göster
      const [next, ...rest] = unlockedQueue;
      set({ newlyUnlocked: next, unlockedQueue: rest });
    } else {
      set({ newlyUnlocked: null });
    }
  },

  unlockAchievement: (id: string) => {
    const { unlockedIds } = get();
    if (!unlockedIds.includes(id)) {
      const newUnlocked = [...unlockedIds, id];
      const ach = ACHIEVEMENTS.find((a) => a.id === id);
      set({ unlockedIds: newUnlocked, newlyUnlocked: ach || null });
      AsyncStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(newUnlocked)).catch((err) =>
        console.error('saveAchievements error:', err)
      );
    }
  },
}));
