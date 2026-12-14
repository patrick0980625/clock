const BASE = import.meta.env.BASE_URL;

export const SOUNDS = {
  bell: `${BASE}audio/bell.mp3`,
  bell2: `${BASE}audio/bell2.mp3`,
  preparation: `${BASE}audio/preparation.mp3`,
} as const;

export type SoundId = keyof typeof SOUNDS;

export const DEFAULT_STATUS_LABEL = "其他時段";

export interface PeriodRange {
  start: string;
  end: string;
  label: string;
  /** 生效星期：0 = 週日, 1 = 週一 ... 6 = 週六；未填或空陣列代表每天生效 */
  days?: number[];
}

export interface ScheduleTime {
  hour: number;
  minute: number;
}

export interface ChimeItem {
  id: string;
  label: string;
  enabled: boolean;
  sound: SoundId;
  /** 生效星期：0 = 週日, 1 = 週一 ... 6 = 週六；未填或空陣列代表每天生效 */
  days?: number[];
  schedules: ScheduleTime[];
}

export const PERIOD_RANGES: PeriodRange[] = [
  {start: "13:15", end: "14:55", label: "數學模考", days: [1]},
  {start: "14:55", end: "15:15", label: "下課", days: [1, 2, 4, 5]},
  {start: "10:10", end: "11:55", label: "自然模考", days: [3]},
  {start: "13:15", end: "14:00", label: "體育", days: [3]},
  {start: "14:00", end: "16:00", label: "數學模考", days: [3]},
  {start: "13:15", end: "14:55", label: "自習", days: [2, 4]},
  {start: "15:15", end: "17:05", label: "自習", days: [1, 2, 4]},
  {start: "16:00", end: "17:05", label: "自習", days: [3]},
  {start: "13:15", end: "14:55", label: "國綜模考", days: [5]},
  {start: "15:15", end: "17:05", label: "國寫模考", days: [5]},
  {start: "17:05", end: "18:15", label: "晚休", days: [1, 2, 3, 4, 5]},
  {start: "18:15", end: "21:00", label: "國寫模考", days: [1, 2, 3, 4, 5]},
];

export const CHIME_ITEMS: ChimeItem[] = [
  {
    id: "c1",
    label: "13:15",
    enabled: false,
    sound: "bell",
    days: [1, 2, 3, 4, 5],
    schedules: [{hour: 13, minute: 15}],
  },
  {
    id: "c2",
    label: "14:55",
    enabled: true,
    sound: "bell",
    days: [1, 2, 4, 5],
    schedules: [{hour: 14, minute: 55}],
  },
  {
    id: "c3",
    label: "15:13",
    enabled: true,
    sound: "preparation",
    days: [1, 2, 4, 5],
    schedules: [{hour: 15, minute: 13}],
  },
  {
    id: "c4",
    label: "15:15",
    enabled: true,
    sound: "bell",
    days: [1, 2, 4, 5],
    schedules: [{hour: 15, minute: 15}],
  },
  {
    id: "c5",
    label: "17:05",
    enabled: false,
    sound: "bell",
    days: [1, 2, 3, 4, 5],
    schedules: [{hour: 17, minute: 5}],
  },
];

export function isActiveOnDay(days: number[] | undefined, day: number): boolean {
  if (!days || days.length === 0) return true;
  return days.includes(day);
}

export function isChimeActiveOnDay(item: ChimeItem, day: number): boolean {
  return isActiveOnDay(item.days, day);
}

function toMinutesOfDay(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((v) => parseInt(v, 10) || 0);
  return h * 60 + m;
}

export function getCurrentPeriodLabel(now: Date, ranges: PeriodRange[] = PERIOD_RANGES): string {
  const curDay = now.getDay();
  const curMin = now.getHours() * 60 + now.getMinutes();

  for (const range of ranges) {
    if (!isActiveOnDay(range.days, curDay)) continue;

    const startMin = toMinutesOfDay(range.start);
    const endMin = toMinutesOfDay(range.end);
    if (startMin <= endMin) {
      if (curMin >= startMin && curMin < endMin) return range.label;
    } else if (curMin >= startMin || curMin < endMin) {
      return range.label;
    }
  }

  return DEFAULT_STATUS_LABEL;
}

export const GSAT_START_DATE = "2027-01-22";

export function getDaysUntilDate(now: Date, targetDateStr: string = GSAT_START_DATE): number {
  const [y, m, d] = targetDateStr.split("-").map((v) => parseInt(v, 10));
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetStart = new Date(y, (m || 1) - 1, d || 1).getTime();
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((targetStart - todayStart) / msPerDay);
}