import { documentDirectory, writeAsStringAsync } from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Counter } from '../types';
import { translations } from './i18n';

// Helpers to format timestamp
const formatDateTime = (timestamp: number) => {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return {
    date: `${year}-${month}-${day}`,
    time: `${hours}:${minutes}:${seconds}`,
  };
};

const sanitizeCSVField = (field: any) => {
  if (field === null || field === undefined) return '';
  const str = String(field);
  // If there are commas, double quotes or newlines, wrap in quotes and escape internal quotes
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export async function exportCounterToCSV(counter: Counter): Promise<boolean> {
  try {
    const headers = ['Date', 'Time', 'Counter Name', 'Action', 'Value', 'Goal', 'Category', 'Note'];
    const rows = [headers.join(',')];

    if (counter.history && counter.history.length > 0) {
      counter.history.forEach((historyItem) => {
        const { date, time } = formatDateTime(historyItem.timestamp);
        const action = historyItem.action;
        const value = historyItem.value;
        const goal = counter.targetGoal !== undefined ? counter.targetGoal : '';
        const category = counter.categoryId || 'uncategorized';
        const note = (historyItem as any).note || '';

        const row = [
          sanitizeCSVField(date),
          sanitizeCSVField(time),
          sanitizeCSVField(counter.name),
          sanitizeCSVField(action),
          sanitizeCSVField(value),
          sanitizeCSVField(goal),
          sanitizeCSVField(category),
          sanitizeCSVField(note),
        ];
        rows.push(row.join(','));
      });
    } else {
      // If no history, just log current state
      const { date, time } = formatDateTime(counter.updatedAt || counter.createdAt);
      const row = [
        sanitizeCSVField(date),
        sanitizeCSVField(time),
        sanitizeCSVField(counter.name),
        'current_state',
        sanitizeCSVField(counter.value),
        sanitizeCSVField(counter.targetGoal !== undefined ? counter.targetGoal : ''),
        sanitizeCSVField(counter.categoryId || 'uncategorized'),
        '',
      ];
      rows.push(row.join(','));
    }

    const csvContent = rows.join('\r\n');
    const safeFileName = counter.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const fileUri = `${documentDirectory}${safeFileName}_history.csv`;

    await writeAsStringAsync(fileUri, csvContent, { encoding: 'utf8' });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/csv',
        dialogTitle: `${counter.name} CSV Export`,
        UTI: 'public.comma-separated-values-text',
      });
      return true;
    }
    return false;
  } catch (error) {
    console.error('exportCounterToCSV error:', error);
    return false;
  }
}

export async function exportAllCountersToCSV(counters: Counter[]): Promise<boolean> {
  try {
    const headers = ['Date', 'Time', 'Counter Name', 'Action', 'Value', 'Goal', 'Category', 'Note'];
    const rows = [headers.join(',')];

    counters.forEach((counter) => {
      if (counter.history && counter.history.length > 0) {
        counter.history.forEach((historyItem) => {
          const { date, time } = formatDateTime(historyItem.timestamp);
          const action = historyItem.action;
          const value = historyItem.value;
          const goal = counter.targetGoal !== undefined ? counter.targetGoal : '';
          const category = counter.categoryId || 'uncategorized';
          const note = (historyItem as any).note || '';

          const row = [
            sanitizeCSVField(date),
            sanitizeCSVField(time),
            sanitizeCSVField(counter.name),
            sanitizeCSVField(action),
            sanitizeCSVField(value),
            sanitizeCSVField(goal),
            sanitizeCSVField(category),
            sanitizeCSVField(note),
          ];
          rows.push(row.join(','));
        });
      } else {
        const { date, time } = formatDateTime(counter.updatedAt || counter.createdAt);
        const row = [
          sanitizeCSVField(date),
          sanitizeCSVField(time),
          sanitizeCSVField(counter.name),
          'current_state',
          sanitizeCSVField(counter.value),
          sanitizeCSVField(counter.targetGoal !== undefined ? counter.targetGoal : ''),
          sanitizeCSVField(counter.categoryId || 'uncategorized'),
          '',
        ];
        rows.push(row.join(','));
      }
    });

    const csvContent = rows.join('\r\n');
    const fileUri = `${documentDirectory}all_counters_history.csv`;

    await writeAsStringAsync(fileUri, csvContent, { encoding: 'utf8' });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/csv',
        dialogTitle: 'All Counters CSV Export',
        UTI: 'public.comma-separated-values-text',
      });
      return true;
    }
    return false;
  } catch (error) {
    console.error('exportAllCountersToCSV error:', error);
    return false;
  }
}
