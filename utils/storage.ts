import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { Counter } from '../types';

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
export async function loadLanguageFromStorage(): Promise<'en' | 'tr'> {
  try {
    const value = await AsyncStorage.getItem(LANGUAGE_KEY);
    if (value === 'tr' || value === 'en') {
      return value;
    }
    return 'en'; // Varsayılan dil: İngilizce
  } catch (error) {
    console.error('loadLanguageFromStorage error:', error);
    return 'en';
  }
}

// ─── Dil Tercihini Kaydet ─────────────────────────────
export async function saveLanguageToStorage(lang: 'en' | 'tr'): Promise<void> {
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
