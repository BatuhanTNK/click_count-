import { NativeModules, Platform } from 'react-native';
import { Counter, CounterHistory } from '../types';
import { MAX_HISTORY_LENGTH } from './constants';
import { saveCountersToStorage } from './storage';

const { WidgetModule } = NativeModules;

/**
 * Syncs the current React Native counters state to the Android native AppWidget.
 * Only runs on Android.
 */
export async function syncCountersToWidget(counters: Counter[]): Promise<void> {
  if (Platform.OS !== 'android' || !WidgetModule) return;
  try {
    // Sync the list of counters to SharedPreferences.
    // The widget will display the first counter in the list.
    const dataToSync = counters.map(c => ({
      id: c.id,
      name: c.name,
      value: c.value,
      initialValue: c.initialValue,
      step: c.step,
      color: c.color,
      targetGoal: c.targetGoal,
      streak: c.streak,
      lastCompletedAt: c.lastCompletedAt,
      updatedAt: c.updatedAt
    }));
    await WidgetModule.setCounters(JSON.stringify(dataToSync));
  } catch (error) {
    console.error('syncCountersToWidget error:', error);
  }
}

/**
 * Checks if the widget has updated any counter values (e.g. from lockscreen/homescreen clicks)
 * while the app was in the background or closed, and merges those changes back into the React Native state.
 * Returns true if changes were found and merged.
 */
export async function syncCountersFromWidget(
  currentCounters: Counter[],
  setCounters: (counters: Counter[]) => void
): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return false;
  }
  if (!WidgetModule) {
    return false;
  }
  try {
    const jsonString = await WidgetModule.getCounters();
    if (!jsonString) return false;

    const widgetCounters = JSON.parse(jsonString);
    if (!Array.isArray(widgetCounters) || widgetCounters.length === 0) return false;

    let hasChanges = false;
    const updatedCounters = currentCounters.map(appCounter => {
      const widgetCounter = widgetCounters.find((w: any) => w.id === appCounter.id);
      if (!widgetCounter) return appCounter;

      const widgetValue = widgetCounter.value;
      const widgetUpdatedAt = widgetCounter.updatedAt || Date.now();

      // If the widget value is different AND it was updated after the app's local counter
      if (widgetValue !== appCounter.value && widgetUpdatedAt > appCounter.updatedAt) {
        hasChanges = true;
        const diff = widgetValue - appCounter.value;
        const action = diff > 0 ? 'increment' : 'decrement';

        // Reconstruct the history log entry for this change
        const historyEntry: CounterHistory = {
          timestamp: widgetUpdatedAt,
          value: widgetValue,
          action: action,
        };
        const updatedHistory = [historyEntry, ...appCounter.history].slice(0, MAX_HISTORY_LENGTH);

        // Widget her tıklamada step kadar artırır; farktan tıklama sayısını türet
        const step = appCounter.step > 0 ? appCounter.step : 1;
        const clickCount = diff > 0 ? Math.max(1, Math.round(diff / step)) : 0;

        return {
          ...appCounter,
          value: widgetValue,
          updatedAt: widgetUpdatedAt,
          streak: widgetCounter.streak ?? appCounter.streak,
          lastCompletedAt: widgetCounter.lastCompletedAt ?? appCounter.lastCompletedAt,
          history: updatedHistory,
          totalIncrements: (appCounter.totalIncrements || 0) + clickCount
        };
      }
      return appCounter;
    });

    if (hasChanges) {
      setCounters(updatedCounters);
      await saveCountersToStorage(updatedCounters);
      return true;
    }
  } catch (error) {
    console.error('syncCountersFromWidget error:', error);
  }
  return false;
}

/**
 * Sets layout configuration for the Android AppWidget (theme and size options).
 */
export async function setWidgetSettings(
  theme: 'light' | 'dark' | 'gradient',
  size: 'small' | 'medium' | 'wide'
): Promise<void> {
  if (Platform.OS !== 'android' || !WidgetModule) return;
  try {
    await WidgetModule.setWidgetSettings(theme, size);
  } catch (error) {
    console.error('setWidgetSettings error:', error);
  }
}
