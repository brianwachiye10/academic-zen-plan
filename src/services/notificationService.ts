export interface QuietHoursPreferences {
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  quiet_hours_timezone?: string | null;
}

function parseTime(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function getCurrentMinutes(timeZone: string | null | undefined, at: Date): number | null {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timeZone || undefined,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(at);
    const hour = Number(parts.find((part) => part.type === "hour")?.value);
    const minute = Number(parts.find((part) => part.type === "minute")?.value);
    if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null;
    return hour * 60 + minute;
  } catch {
    return null;
  }
}

export function isQuietHourActive(
  preferences: QuietHoursPreferences,
  at = new Date(),
): boolean {
  if (!preferences.quiet_hours_enabled) return false;

  const start = parseTime(preferences.quiet_hours_start);
  const end = parseTime(preferences.quiet_hours_end);
  const current = getCurrentMinutes(preferences.quiet_hours_timezone, at);
  if (start === null || end === null || current === null || start === end) {
    return false;
  }

  return start < end
    ? current >= start && current < end
    : current >= start || current < end;
}
