import { ThemeColors } from '../types';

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
