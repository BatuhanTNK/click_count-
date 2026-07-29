import { Counter } from '../types';
import { translations } from './i18n';
import { scheduleWeeklyReportNotification, cancelWeeklyReportNotification } from './notificationManager';

export function generateWeeklyReportContent(
  counters: Counter[],
  lang: 'en' | 'tr' | 'de' | 'es' | 'ar'
): { title: string; body: string } {
  const t = translations[lang] || translations.en;
  
  // Calculate clicks in the last 7 days
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  let totalClicks = 0;
  let mostActiveCounter: Counter | null = null;
  let mostActiveClicks = 0;
  let completedGoalsCount = 0;

  counters.forEach((counter) => {
    const weeklyLogs = (counter.history || []).filter(
      (h) => h.timestamp >= sevenDaysAgo && h.action === 'increment'
    );
    
    const clickCount = weeklyLogs.length;
    totalClicks += clickCount;

    if (clickCount > mostActiveClicks) {
      mostActiveClicks = clickCount;
      mostActiveCounter = counter;
    }

    // Goals completed this week
    const completedGoalLogs = (counter.history || []).filter((h) => {
      if (h.timestamp < sevenDaysAgo) return false;
      // We can approximate goal completions by seeing how many times newValue reached targetGoal
      return counter.targetGoal && h.value >= counter.targetGoal;
    });
    if (completedGoalLogs.length > 0) {
      completedGoalsCount++;
    }
  });

  const title = t.weeklyReport || 'Weekly Summary Report';
  let body = '';

  if (totalClicks === 0) {
    body = t.weeklyReportNoClicks || 'You haven\'t tracked any clicks this week. Start tracking your counters! 🎯';
  } else {
    const activeName = mostActiveCounter ? (mostActiveCounter as Counter).name : '';
    const summaryPattern = t.weeklyReportSummaryText || 'Weekly Summary: {clicks} clicks made this week. Most active: "{activeName}" ({activeClicks} clicks).';
    body = summaryPattern
      .replace('{clicks}', String(totalClicks))
      .replace('{activeName}', activeName)
      .replace('{activeClicks}', String(mostActiveClicks));

    if (completedGoalsCount > 0) {
      const goalPattern = t.weeklyReportGoalCompletedText || ' Hit your goal {completedGoalsCount} times! 🎉';
      body += goalPattern.replace('{completedGoalsCount}', String(completedGoalsCount));
    }
  }

  return { title, body };
}

export async function updateWeeklyReportSchedule(
  counters: Counter[],
  enabled: boolean,
  dayOfWeek: number, // 1 (Sunday) to 7 (Saturday)
  hour: number,
  minute: number,
  lang: 'en' | 'tr' | 'de' | 'es' | 'ar'
): Promise<boolean> {
  if (!enabled) {
    await cancelWeeklyReportNotification();
    return true;
  }

  const { title, body } = generateWeeklyReportContent(counters, lang);
  return scheduleWeeklyReportNotification(dayOfWeek, hour, minute, title, body);
}
