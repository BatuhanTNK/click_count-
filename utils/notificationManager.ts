import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// ─── Set Notification Handler ──────────────────────────
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// ─── Request Permission ───────────────────────────────
export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return false;
  }

  // Set up Android channel if needed
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#4A90D9',
    });
  }

  return true;
}

// ─── Schedule Daily Reminder ──────────────────────────
export async function scheduleDailyReminder(
  counterId: string,
  title: string,
  body: string,
  hour: number,
  minute: number
): Promise<boolean> {
  try {
    // 1. Cancel existing reminder first to prevent duplicates
    await cancelReminder(counterId);

    // 2. Request/Verify Permissions
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return false;

    // 3. Schedule Daily Recurring Notification
    await Notifications.scheduleNotificationAsync({
      identifier: counterId,
      content: {
        title,
        body,
        data: { counterId },
        sound: true,
      },
      trigger: {
        hour,
        minute,
        repeats: true,
      } as any, // Cast because typing for trigger can vary slightly depending on expo SDK
    });

    return true;
  } catch (error) {
    console.error('scheduleDailyReminder error:', error);
    return false;
  }
}

// ─── Cancel Daily Reminder ─────────────────────────────
export async function cancelReminder(counterId: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(counterId);
  } catch (error) {
    console.error(`cancelReminder error for ${counterId}:`, error);
  }
}
