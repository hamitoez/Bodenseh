import { format, isToday, isTomorrow, isSameDay, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

/**
 * Format date for display in German locale
 */
export function formatDate(date: Date | string, formatStr: string = 'PPP'): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, formatStr, { locale: de });
}

/**
 * Format date with weekday
 */
export function formatDateWithWeekday(date: Date | string): string {
  return formatDate(date, 'EEEE, d. MMMM yyyy');
}

/**
 * Format date short (e.g., "Do., 20. Nov.")
 */
export function formatDateShort(date: Date | string): string {
  return formatDate(date, 'EEE, d. MMM');
}

/**
 * Get relative day name (Heute, Morgen, or weekday)
 */
export function getRelativeDayName(date: Date | string): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;

  if (isToday(dateObj)) return 'Heute';
  if (isTomorrow(dateObj)) return 'Morgen';

  return format(dateObj, 'EEEE', { locale: de });
}

/**
 * Check if two dates are the same day
 */
export function isSameDayUtil(date1: Date | string, date2: Date | string): boolean {
  const date1Obj = typeof date1 === 'string' ? parseISO(date1) : date1;
  const date2Obj = typeof date2 === 'string' ? parseISO(date2) : date2;

  return isSameDay(date1Obj, date2Obj);
}

/**
 * Format time range (e.g., "20:50 - 01:00")
 */
export function formatTimeRange(startTime: string, endTime: string): string {
  return `${startTime} - ${endTime}`;
}
