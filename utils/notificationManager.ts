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
    // Not: expo-notifications trigger nesnesinde 'type' alanı ZORUNLU; aksi halde runtime TypeError.
    await Notifications.scheduleNotificationAsync({
      identifier: counterId,
      content: {
        title,
        body,
        data: { counterId },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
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

// ─── Send Immediate Goal Progress Notification ────────
export async function sendGoalProgressNotification(
  counterId: string,
  title: string,
  body: string
): Promise<boolean> {
  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return false;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { counterId, type: 'goal_progress' },
        sound: true,
      },
      trigger: null, // immediate
    });
    return true;
  } catch (error) {
    console.error('sendGoalProgressNotification error:', error);
    return false;
  }
}

// ─── Schedule Streak Risk Notification (Digest) ──────
// Bir sayaç başına ayrı bildirim planlamak yerine, o gün risk altındaki
// tüm sayaçları tek bir özet bildirimde topla — saat 20:00'de yığılma olmaz.
const STREAK_RISK_ID = 'streak_risk_digest';

export async function scheduleStreakRiskDigest(
  atRiskCounters: { id: string; name: string }[],
  title: string,
  bodyPrefix: string,
  hour: number = 20,
  minute: number = 0
): Promise<boolean> {
  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return false;

    // Önceki planlanmış özeti iptal et (duplicate önlemi)
    await Notifications.cancelScheduledNotificationAsync(STREAK_RISK_ID);

    if (atRiskCounters.length === 0) return true;

    const names = atRiskCounters.map((c) => `• ${c.name}`).join('\n');
    const body = `${bodyPrefix}\n${names}`;

    await Notifications.scheduleNotificationAsync({
      identifier: STREAK_RISK_ID,
      content: {
        title,
        body,
        data: { type: 'streak_risk' },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });
    return true;
  } catch (error) {
    console.error('scheduleStreakRiskDigest error:', error);
    return false;
  }
}

// ─── Cancel Streak Risk Digest ────────────────────────
export async function cancelStreakRiskNotification(_counterId?: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(STREAK_RISK_ID);
  } catch (error) {
    console.error('cancelStreakRiskNotification error:', error);
  }
}

// ─── Schedule Weekly Report Notification ──────────────
export async function scheduleWeeklyReportNotification(
  dayOfWeek: number, // 1 = Sunday, 2 = Monday, etc.
  hour: number,
  minute: number,
  title: string,
  body: string
): Promise<boolean> {
  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return false;

    const notificationId = 'weekly_report';
    await Notifications.cancelScheduledNotificationAsync(notificationId);

    await Notifications.scheduleNotificationAsync({
      identifier: notificationId,
      content: {
        title,
        body,
        data: { type: 'weekly_report' },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: dayOfWeek,
        hour,
        minute,
      },
    });
    return true;
  } catch (error) {
    console.error('scheduleWeeklyReportNotification error:', error);
    return false;
  }
}

// ─── Cancel Weekly Report Notification ────────────────
export async function cancelWeeklyReportNotification(): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync('weekly_report');
  } catch (error) {
    console.error('cancelWeeklyReportNotification error:', error);
  }
}
