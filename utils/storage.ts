import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { Counter, CounterGroup } from '../types';

const COUNTERS_KEY = '@click_and_count_counters';
const UNLOCKED_SLOTS_KEY = '@click_and_count_unlocked_slots';

// ─── Sayaçları Yükle ──────────────────────────────────
export async function loadCountersFromStorage(): Promise<Counter[]> {
  try {
    const json = await AsyncStorage.getItem(COUNTERS_KEY);
    if (json !== null) {
      return JSON.parse(json) as Counter[];
    }
    return [];
  } catch (error) {
    Alert.alert('Hata', 'Sayaçlar yüklenirken bir hata oluştu.');
    console.error('loadCountersFromStorage error:', error);
    return [];
  }
}

// ─── Sayaçları Kaydet ─────────────────────────────────
export async function saveCountersToStorage(counters: Counter[]): Promise<void> {
  try {
    const json = JSON.stringify(counters);
    await AsyncStorage.setItem(COUNTERS_KEY, json);
  } catch (error) {
    Alert.alert('Hata', 'Sayaçlar kaydedilirken bir hata oluştu.');
    console.error('saveCountersToStorage error:', error);
  }
}

// ─── Açık Slot Sayısını Yükle ─────────────────────────
export async function loadUnlockedSlots(): Promise<number> {
  try {
    const value = await AsyncStorage.getItem(UNLOCKED_SLOTS_KEY);
    if (value !== null) {
      return parseInt(value, 10);
    }
    return 3; // Varsayılan: 3 ücretsiz slot
  } catch (error) {
    console.error('loadUnlockedSlots error:', error);
    return 3;
  }
}

// ─── Açık Slot Sayısını Kaydet ────────────────────────
export async function saveUnlockedSlots(slots: number): Promise<void> {
  try {
    await AsyncStorage.setItem(UNLOCKED_SLOTS_KEY, slots.toString());
  } catch (error) {
    console.error('saveUnlockedSlots error:', error);
  }
}

const LANGUAGE_KEY = '@click_and_count_language';

// ─── Dil Tercihini Yükle ──────────────────────────────
export async function loadLanguageFromStorage(): Promise<'en' | 'tr' | 'de' | 'es' | 'ar'> {
  try {
    const value = await AsyncStorage.getItem(LANGUAGE_KEY);
    if (value === 'tr' || value === 'en' || value === 'de' || value === 'es' || value === 'ar') {
      return value;
    }
    return 'en'; // Varsayılan dil: İngilizce
  } catch (error) {
    console.error('loadLanguageFromStorage error:', error);
    return 'en';
  }
}

// ─── Dil Tercihini Kaydet ─────────────────────────────
export async function saveLanguageToStorage(lang: 'en' | 'tr' | 'de' | 'es' | 'ar'): Promise<void> {
  try {
    await AsyncStorage.setItem(LANGUAGE_KEY, lang);
  } catch (error) {
    console.error('saveLanguageToStorage error:', error);
  }
}

const SOUND_ENABLED_KEY = '@click_and_count_sound_enabled';
const SELECTED_SOUND_KEY = '@click_and_count_selected_sound';
const HAPTICS_ENABLED_KEY = '@click_and_count_haptics_enabled';
const DAILY_CHALLENGE_COMPLETED_DATE_KEY = '@click_and_count_daily_challenge_completed';

// ─── Ses Açık/Kapalı Tercihini Yükle ──────────────────
export async function loadSoundEnabledFromStorage(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(SOUND_ENABLED_KEY);
    if (value !== null) {
      return value === 'true';
    }
    return true; // Varsayılan: Açık
  } catch (error) {
    console.error('loadSoundEnabledFromStorage error:', error);
    return true;
  }
}

// ─── Ses Açık/Kapalı Tercihini Kaydet ─────────────────
export async function saveSoundEnabledToStorage(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(SOUND_ENABLED_KEY, enabled.toString());
  } catch (error) {
    console.error('saveSoundEnabledToStorage error:', error);
  }
}

// ─── Ses Tipi Tercihini Yükle ──────────────────────────
export async function loadSelectedSoundFromStorage(): Promise<'mechanical' | 'bubble' | 'tink'> {
  try {
    const value = await AsyncStorage.getItem(SELECTED_SOUND_KEY);
    if (value === 'mechanical' || value === 'bubble' || value === 'tink') {
      return value;
    }
    return 'mechanical'; // Varsayılan ses: Mekanik klik
  } catch (error) {
    console.error('loadSelectedSoundFromStorage error:', error);
    return 'mechanical';
  }
}

// ─── Ses Tipi Tercihini Kaydet ─────────────────────────
export async function saveSelectedSoundToStorage(sound: 'mechanical' | 'bubble' | 'tink'): Promise<void> {
  try {
    await AsyncStorage.setItem(SELECTED_SOUND_KEY, sound);
  } catch (error) {
    console.error('saveSelectedSoundToStorage error:', error);
  }
}

// ─── Titreşim Açık/Kapalı Tercihini Yükle ───────────────
export async function loadHapticsEnabledFromStorage(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(HAPTICS_ENABLED_KEY);
    if (value !== null) {
      return value === 'true';
    }
    return true; // Varsayılan: Açık
  } catch (error) {
    console.error('loadHapticsEnabledFromStorage error:', error);
    return true;
  }
}

// ─── Titreşim Açık/Kapalı Tercihini Kaydet ──────────────
export async function saveHapticsEnabledToStorage(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(HAPTICS_ENABLED_KEY, enabled.toString());
  } catch (error) {
    console.error('saveHapticsEnabledToStorage error:', error);
  }
}

// ─── Günlük Görev Tamamlanma Tarihini Yükle ───────────────
export async function loadDailyChallengeCompletedDateFromStorage(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(DAILY_CHALLENGE_COMPLETED_DATE_KEY);
  } catch (error) {
    console.error('loadDailyChallengeCompletedDateFromStorage error:', error);
    return null;
  }
}

// ─── Günlük Görev Tamamlanma Tarihini Kaydet ──────────────
export async function saveDailyChallengeCompletedDateToStorage(dateString: string): Promise<void> {
  try {
    await AsyncStorage.setItem(DAILY_CHALLENGE_COMPLETED_DATE_KEY, dateString);
  } catch (error) {
    console.error('saveDailyChallengeCompletedDateToStorage error:', error);
  }
}

const THEME_PREFERENCE_KEY = '@click_and_count_theme_preference';

// ─── Tema Tercihini Yükle ────────────────────────────
export async function loadThemePreferenceFromStorage(): Promise<'system' | 'light' | 'dark' | 'sunset' | 'ocean' | 'neon'> {
  try {
    const value = await AsyncStorage.getItem(THEME_PREFERENCE_KEY);
    if (value === 'system' || value === 'light' || value === 'dark' || value === 'sunset' || value === 'ocean' || value === 'neon') {
      return value;
    }
    return 'system'; // Varsayılan: Sistem teması
  } catch (error) {
    console.error('loadThemePreferenceFromStorage error:', error);
    return 'system';
  }
}

// ─── Tema Tercihini Kaydet ───────────────────────────
export async function saveThemePreferenceToStorage(pref: 'system' | 'light' | 'dark' | 'sunset' | 'ocean' | 'neon'): Promise<void> {
  try {
    await AsyncStorage.setItem(THEME_PREFERENCE_KEY, pref);
  } catch (error) {
    console.error('saveThemePreferenceToStorage error:', error);
  }
}

const ONBOARDING_SEEN_KEY = '@click_and_count_onboarding_seen';

// ─── Onboarding Görülme Durumunu Yükle ─────────────────
export async function loadOnboardingSeen(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(ONBOARDING_SEEN_KEY);
    return value === 'true';
  } catch (error) {
    console.error('loadOnboardingSeen error:', error);
    return false;
  }
}

// ─── Onboarding Görülme Durumunu Kaydet ────────────────
export async function saveOnboardingSeen(seen: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(ONBOARDING_SEEN_KEY, seen.toString());
  } catch (error) {
    console.error('saveOnboardingSeen error:', error);
  }
}

const WEEKLY_REPORT_ENABLED_KEY = '@click_and_count_weekly_report_enabled';
const WEEKLY_REPORT_DAY_KEY = '@click_and_count_weekly_report_day';
const WEEKLY_REPORT_HOUR_KEY = '@click_and_count_weekly_report_hour';
const WEEKLY_REPORT_MINUTE_KEY = '@click_and_count_weekly_report_minute';

export async function loadWeeklyReportSettings(): Promise<{ enabled: boolean; day: number; hour: number; minute: number }> {
  try {
    const enabled = await AsyncStorage.getItem(WEEKLY_REPORT_ENABLED_KEY);
    const day = await AsyncStorage.getItem(WEEKLY_REPORT_DAY_KEY);
    const hour = await AsyncStorage.getItem(WEEKLY_REPORT_HOUR_KEY);
    const minute = await AsyncStorage.getItem(WEEKLY_REPORT_MINUTE_KEY);

    return {
      enabled: enabled === 'true',
      day: day !== null ? parseInt(day, 10) : 1, // Varsayılan: Pazar (1)
      hour: hour !== null ? parseInt(hour, 10) : 10, // Varsayılan: 10:00
      minute: minute !== null ? parseInt(minute, 10) : 0,
    };
  } catch (error) {
    console.error('loadWeeklyReportSettings error:', error);
    return { enabled: false, day: 1, hour: 10, minute: 0 };
  }
}

export async function saveWeeklyReportSettings(
  enabled: boolean,
  day: number,
  hour: number,
  minute: number
): Promise<void> {
  try {
    await AsyncStorage.setItem(WEEKLY_REPORT_ENABLED_KEY, enabled.toString());
    await AsyncStorage.setItem(WEEKLY_REPORT_DAY_KEY, day.toString());
    await AsyncStorage.setItem(WEEKLY_REPORT_HOUR_KEY, hour.toString());
    await AsyncStorage.setItem(WEEKLY_REPORT_MINUTE_KEY, minute.toString());
  } catch (error) {
    console.error('saveWeeklyReportSettings error:', error);
  }
}

const GROUPS_KEY = '@click_and_count_groups';

// ─── Grupları Yükle ──────────────────────────────────
export async function loadGroupsFromStorage(): Promise<CounterGroup[]> {
  try {
    const json = await AsyncStorage.getItem(GROUPS_KEY);
    if (json !== null) {
      return JSON.parse(json) as CounterGroup[];
    }
    return [];
  } catch (error) {
    console.error('loadGroupsFromStorage error:', error);
    return [];
  }
}

// ─── Grupları Kaydet ─────────────────────────────────
export async function saveGroupsToStorage(groups: CounterGroup[]): Promise<void> {
  try {
    const json = JSON.stringify(groups);
    await AsyncStorage.setItem(GROUPS_KEY, json);
  } catch (error) {
    console.error('saveGroupsToStorage error:', error);
  }
}

const WIDGET_THEME_KEY = '@click_and_count_widget_theme';
const WIDGET_SIZE_KEY = '@click_and_count_widget_size';

export async function loadWidgetSettings(): Promise<{ theme: 'light' | 'dark' | 'gradient'; size: 'small' | 'medium' | 'wide' }> {
  try {
    const theme = await AsyncStorage.getItem(WIDGET_THEME_KEY);
    const size = await AsyncStorage.getItem(WIDGET_SIZE_KEY);
    return {
      theme: (theme === 'light' || theme === 'dark' || theme === 'gradient' ? theme : 'dark') as any,
      size: (size === 'small' || size === 'medium' || size === 'wide' ? size : 'medium') as any,
    };
  } catch (error) {
    console.error('loadWidgetSettings error:', error);
    return { theme: 'dark', size: 'medium' };
  }
}

export async function saveWidgetSettings(
  theme: 'light' | 'dark' | 'gradient',
  size: 'small' | 'medium' | 'wide'
): Promise<void> {
  try {
    await AsyncStorage.setItem(WIDGET_THEME_KEY, theme);
    await AsyncStorage.setItem(WIDGET_SIZE_KEY, size);
  } catch (error) {
    console.error('saveWidgetSettings error:', error);
  }
}

const APP_LOCK_ENABLED_KEY = '@click_and_count_app_lock_enabled';
const APP_LOCK_PIN_KEY = '@click_and_count_app_lock_pin';

// ─── App Lock Değişiklik Bildirimi ─────────────────────
// Ayarlar modalında App Lock açılıp/kapatıldığında _layout'taki
// kilitleme durumunun anında güncellenmesi için basit dinleyici kaydı.
const appLockListeners = new Set<(settings: { enabled: boolean; pin: string | null }) => void>();

export function subscribeAppLockChanges(
  cb: (settings: { enabled: boolean; pin: string | null }) => void
): () => void {
  appLockListeners.add(cb);
  return () => {
    appLockListeners.delete(cb);
  };
}

export async function loadAppLockSettings(): Promise<{ enabled: boolean; pin: string | null }> {
  try {
    const enabled = await AsyncStorage.getItem(APP_LOCK_ENABLED_KEY);
    const pin = await AsyncStorage.getItem(APP_LOCK_PIN_KEY);
    return {
      enabled: enabled === 'true',
      pin: pin,
    };
  } catch (error) {
    console.error('loadAppLockSettings error:', error);
    return { enabled: false, pin: null };
  }
}

export async function saveAppLockSettings(enabled: boolean, pin: string | null): Promise<void> {
  try {
    await AsyncStorage.setItem(APP_LOCK_ENABLED_KEY, enabled.toString());
    if (pin) {
      await AsyncStorage.setItem(APP_LOCK_PIN_KEY, pin);
    } else {
      await AsyncStorage.removeItem(APP_LOCK_PIN_KEY);
    }
    // Değişikliği dinleyenlere (ör. _layout) anında bildir
    appLockListeners.forEach((cb) => cb({ enabled, pin }));
  } catch (error) {
    console.error('saveAppLockSettings error:', error);
  }
}
