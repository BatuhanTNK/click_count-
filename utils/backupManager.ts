import { documentDirectory, writeAsStringAsync, readAsStringAsync } from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCounterStore } from '../store/counterStore';
import { useAchievementStore } from '../store/achievementStore';

const BACKUP_FILE_NAME = 'click_and_count_backup.json';

interface BackupData {
  version: number;
  app: string;
  timestamp: number;
  data: {
    counters: any[];
    unlockedSlots: number;
    achievements: string[];
    language: string;
    soundEnabled: boolean;
    selectedSound: string;
    themePreference: string;
    hapticsEnabled?: boolean;
    dailyChallengeCompletedDate?: string | null;
  };
}

export async function exportData(): Promise<boolean> {
  try {
    // 1. Gather all keys from AsyncStorage
    const countersJson = await AsyncStorage.getItem('@click_and_count_counters');
    const unlockedSlotsJson = await AsyncStorage.getItem('@click_and_count_unlocked_slots');
    const achievementsJson = await AsyncStorage.getItem('@click_and_count_achievements');
    const language = await AsyncStorage.getItem('@click_and_count_language') || 'en';
    const soundEnabledJson = await AsyncStorage.getItem('@click_and_count_sound_enabled');
    const selectedSound = await AsyncStorage.getItem('@click_and_count_selected_sound') || 'mechanical';
    const themePreference = await AsyncStorage.getItem('@click_and_count_theme_preference') || 'system';
    const hapticsEnabledJson = await AsyncStorage.getItem('@click_and_count_haptics_enabled');
    const dailyChallengeCompletedDate = await AsyncStorage.getItem('@click_and_count_daily_challenge_completed');

    const counters = countersJson ? JSON.parse(countersJson) : [];
    const unlockedSlots = unlockedSlotsJson ? parseInt(unlockedSlotsJson, 10) : 3;
    const achievements = achievementsJson ? JSON.parse(achievementsJson) : [];
    const soundEnabled = soundEnabledJson === null ? true : soundEnabledJson === 'true';
    const hapticsEnabled = hapticsEnabledJson === null ? true : hapticsEnabledJson === 'true';

    // 2. Build Backup Payload
    const backupPayload: BackupData = {
      version: 1,
      app: 'click-and-count',
      timestamp: Date.now(),
      data: {
        counters,
        unlockedSlots,
        achievements,
        language,
        soundEnabled,
        selectedSound,
        themePreference,
        hapticsEnabled,
        dailyChallengeCompletedDate,
      },
    };

    // 3. Write payload to temporary directory
    const fileUri = `${documentDirectory}${BACKUP_FILE_NAME}`;
    await writeAsStringAsync(fileUri, JSON.stringify(backupPayload, null, 2), {
      encoding: 'utf8',
    });

    // 4. Share the file using native sharing sheet
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/json',
        dialogTitle: 'Click & Count Backup',
        UTI: 'public.json',
      });
      return true;
    } else {
      console.warn('Native sharing is not available on this device');
      return false;
    }
  } catch (error) {
    console.error('exportData error:', error);
    return false;
  }
}

export async function importData(): Promise<boolean> {
  try {
    // 1. Pick JSON File
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/json',
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return false;
    }

    const fileUri = result.assets[0].uri;

    // 2. Read File Contents
    const fileContent = await readAsStringAsync(fileUri, {
      encoding: 'utf8',
    });

    // 3. Validate JSON Format
    const backup: BackupData = JSON.parse(fileContent);
    if (backup.app !== 'click-and-count' || backup.version !== 1 || !backup.data) {
      throw new Error('Invalid backup file structure or incompatible version');
    }

    const { data } = backup;

    // 4. Write back to AsyncStorage
    await AsyncStorage.setItem('@click_and_count_counters', JSON.stringify(data.counters || []));
    await AsyncStorage.setItem('@click_and_count_unlocked_slots', String(data.unlockedSlots ?? 3));
    await AsyncStorage.setItem('@click_and_count_achievements', JSON.stringify(data.achievements || []));
    await AsyncStorage.setItem('@click_and_count_language', data.language || 'en');
    await AsyncStorage.setItem('@click_and_count_sound_enabled', String(data.soundEnabled ?? true));
    await AsyncStorage.setItem('@click_and_count_selected_sound', data.selectedSound || 'mechanical');
    await AsyncStorage.setItem('@click_and_count_theme_preference', data.themePreference || 'system');
    await AsyncStorage.setItem('@click_and_count_haptics_enabled', String(data.hapticsEnabled ?? true));
    if (data.dailyChallengeCompletedDate) {
      await AsyncStorage.setItem('@click_and_count_daily_challenge_completed', data.dailyChallengeCompletedDate);
    } else {
      await AsyncStorage.removeItem('@click_and_count_daily_challenge_completed');
    }

    // 5. Reload Stores to immediately reflect changes
    await useCounterStore.getState().loadCounters();
    await useAchievementStore.getState().loadAchievements();

    return true;
  } catch (error) {
    console.error('importData error:', error);
    throw error; // Propagate validation error message
  }
}
