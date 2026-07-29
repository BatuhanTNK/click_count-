import { ThemeColors, Category, CounterTemplate } from '../types';

// ─── Şablonlar (7 adet) ─────────────────────────────
export const TEMPLATES: CounterTemplate[] = [
  {
    id: 'water',
    nameKey: 'templateWater',
    icon: 'water',
    color: '#4A90D9',
    step: 1,
    targetGoal: 8,
    categoryId: 'health',
    mode: 'manual',
  },
  {
    id: 'read',
    nameKey: 'templateRead',
    icon: 'book-open-variant',
    color: '#9B59B6',
    step: 1,
    targetGoal: 30,
    categoryId: 'education',
    mode: 'manual',
  },
  {
    id: 'workout',
    nameKey: 'templateWorkout',
    icon: 'dumbbell',
    color: '#E85D5D',
    step: 1,
    targetGoal: 3,
    categoryId: 'fitness',
    mode: 'stopwatch',
  },
  {
    id: 'meditate',
    nameKey: 'templateMeditate',
    icon: 'meditation',
    color: '#1ABC9C',
    step: 1,
    targetGoal: 1,
    categoryId: 'health',
    mode: 'timer',
    timerDuration: 600,
  },
  {
    id: 'pill',
    nameKey: 'templatePill',
    icon: 'pill',
    color: '#F39C12',
    step: 1,
    targetGoal: 2,
    categoryId: 'health',
    mode: 'manual',
  },
  {
    id: 'smoking-off',
    nameKey: 'templateSmokingOff',
    icon: 'smoking-off',
    color: '#E74C3C',
    step: 1,
    targetGoal: 1,
    categoryId: 'habits',
    mode: 'manual',
  },
  {
    id: 'pomodoro',
    nameKey: 'templatePomodoro',
    icon: 'clock-outline',
    color: '#E85D5D',
    step: 1,
    targetGoal: 4,
    categoryId: 'work',
    mode: 'timer',
    timerDuration: 1500,
  },
];

// ─── Kategoriler (6 adet) ───────────────────────────
export const CATEGORIES: Category[] = [
  { id: 'fitness', nameKey: 'categoryFitness', icon: 'dumbbell', color: '#E85D5D' },
  { id: 'habits', nameKey: 'categoryHabits', icon: 'star', color: '#F39C12' },
  { id: 'health', nameKey: 'categoryHealth', icon: 'heart-pulse', color: '#2ECC71' },
  { id: 'work', nameKey: 'categoryWork', icon: 'briefcase-outline', color: '#3498DB' },
  { id: 'education', nameKey: 'categoryEducation', icon: 'book-open-variant', color: '#9B59B6' },
  { id: 'uncategorized', nameKey: 'categoryUncategorized', icon: 'tag-outline', color: '#607D8B' },
];

// ─── Sayaç Renkleri (12 adet) ────────────────────────
export const COUNTER_COLORS: string[] = [
  '#4A90D9', // Mavi - Su
  '#E85D5D', // Kırmızı - Spor
  '#2ECC71', // Yeşil - Sağlık
  '#F39C12', // Turuncu - Motivasyon
  '#9B59B6', // Mor - Meditasyon
  '#1ABC9C', // Turkuaz - Genel
  '#E74C3C', // Koyu Kırmızı - Acil
  '#3498DB', // Açık Mavi - Çalışma
  '#F1C40F', // Sarı - Mutluluk
  '#E91E8C', // Pembe - Özel
  '#795548', // Kahve - Kahve/Çay
  '#607D8B', // Gri-Mavi - Diğer
];

// ─── Sayaç İkonları (12 adet, MaterialCommunityIcons) ─
export const COUNTER_ICONS: string[] = [
  'water',
  'run',
  'heart-pulse',
  'book-open-variant',
  'meditation',
  'smoking-off',
  'star',
  'coffee',
  'dumbbell',
  'pill',
  'brain',
  'clock-outline',
];

// ─── Step Seçenekleri ─────────────────────────────────
export const STEP_OPTIONS: number[] = [1, 2, 5, 10, 25, 50, 100];

// ─── Uygulama Sabitleri ───────────────────────────────
export const MAX_FREE_COUNTERS = 3;
export const MAX_HISTORY_LENGTH = 200;

// ─── Hedef Yardımcıları ───────────────────────────────
// targetGoal yalnızca tanımlı VE pozitif olduğunda geçerlidir.
// 0 değeri "hedef yok" anlamına gelir (progress hesabında NaN oluşmasını engeller).
export const hasValidGoal = (targetGoal: number | undefined): targetGoal is number =>
  typeof targetGoal === 'number' && targetGoal > 0;

// Hedefe göre ilerleme yüzdesi (0-100). Geçersiz hedefte 0 döner.
export const goalProgressPercent = (value: number, targetGoal: number | undefined): number => {
  if (!hasValidGoal(targetGoal)) return 0;
  return Math.min(100, Math.round((value / targetGoal) * 100));
};

// ─── Tema Renkleri ────────────────────────────────────
export const LIGHT_THEME: ThemeColors = {
  background: '#F5F5F5',
  card: '#FFFFFF',
  text: '#1A1A1A',
  subtext: '#666666',
  border: '#E0E0E0',
};

export const DARK_THEME: ThemeColors = {
  background: '#121212',
  card: '#1E1E1E',
  text: '#FFFFFF',
  subtext: '#A0A0A0',
  border: '#333333',
};

export const OCEAN_THEME: ThemeColors = {
  background: '#0A192F',
  card: '#172A45',
  text: '#F8FAFC',
  subtext: '#8892B0',
  border: '#233554',
};

export const SUNSET_THEME: ThemeColors = {
  background: '#1A0F24',
  card: '#2D1B35',
  text: '#FFEAE5',
  subtext: '#D8A090',
  border: '#4A2A54',
};

export const NEON_THEME: ThemeColors = {
  background: '#05050A',
  card: '#0E0E1B',
  text: '#F0F3F9',
  subtext: '#00F5FF',
  border: '#00F5FF',
};

// ─── Gradyan Renk Şablonları (8 adet) ────────────────
export const GRADIENT_PRESETS = [
  { id: 'sunset', colors: ['#FF5E62', '#FF9966'] },
  { id: 'ocean', colors: ['#00F2FE', '#4FACFE'] },
  { id: 'neon', colors: ['#F000FF', '#7B00FF'] },
  { id: 'forest', colors: ['#11998E', '#38EF7D'] },
  { id: 'lavender', colors: ['#A18CD1', '#FBC2EB'] },
  { id: 'fire', colors: ['#F12711', '#F5AF19'] },
  { id: 'berry', colors: ['#EC008C', '#FC6767'] },
  { id: 'space', colors: ['#240B36', '#C31432'] },
];
