export type TabId = 'home' | 'tasbih' | 'schedule' | 'cycle' | 'library';

export type PrayerSlot = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type PastelTheme =
  | 'periwinkle'
  | 'butter'
  | 'mint'
  | 'peach'
  | 'lavender'
  | 'blush'
  | 'sky';

export type IllustrationKey =
  | 'diamond'
  | 'sun'
  | 'palm'
  | 'beads'
  | 'book'
  | 'scales'
  | 'sparkleHeart'
  | 'shield'
  | 'duaHands'
  | 'crescent';

export type ModuleCategory =
  | 'Morning / Evening / Night'
  | 'Protection'
  | 'High Reward'
  | 'Dua';

export type LibraryCategory = 'All' | ModuleCategory | 'Blessed Times';

export interface AthkarModule {
  id: string;
  title: string;
  shortSubtitle: string;
  arabic: string;
  transliteration: string;
  translation: string;
  targetCount: number;
  rewardHeadline: string;
  hadithText: string;
  hadithSource: string;
  categories: ModuleCategory[];
  recommendedSlots: PrayerSlot[];
  recommendedTimeNote?: string;
  theme: PastelTheme;
  illustration: IllustrationKey;
  isCustomDua?: boolean;
  personalReflection?: string;
}

export interface ScheduledItem {
  instanceId: string;
  moduleId: string;
  prayerSlot: PrayerSlot;
  hourSlot: number; // 5..23
  completedToday: boolean;
  completedCount: number;
}

export interface PrayerTimeInfo {
  id: PrayerSlot;
  label: string;
  timeLabel: string;
  defaultHour: number;
  icon: 'sunrise' | 'sun' | 'afternoon' | 'sunset' | 'moon';
}

export interface ReminderSettings {
  prayerAthkar: Record<PrayerSlot, { enabled: boolean; offsetLabel: 'At time' | '10 min after' | '30 min after' }>;
  hourlyRemindersEnabled: boolean;
  stayConnectedMenses: boolean;
}

export interface CycleDayLog {
  date: string; // YYYY-MM-DD
  isPeriod: boolean;
  flow?: 'spotting' | 'light' | 'medium' | 'heavy';
  dischargeSign?: 'red' | 'brown' | 'yellow' | 'clear';
  symptoms: string[];
  note?: string;
}

export interface CycleState {
  isCurrentlyOnPeriod: boolean;
  cycleLength: number;
  periodLength: number;
  lastPeriodStart: string; // YYYY-MM-DD
  logs: Record<string, CycleDayLog>;
}

export interface MakeUpFastsState {
  totalOwed: number;
  completed: number;
  scheduledDates: string[]; // YYYY-MM-DD
}

export interface LearnProgressState {
  readIds: string[];
  savedIds: string[];
  ghuslChecklist: string[];
}

export interface BlessedDuaTime {
  id: string;
  number: number;
  title: string;
  bestWindow: string;
  recommendedSlot: PrayerSlot;
  summary: string;
  hadith: string;
  source: string;
  theme: PastelTheme;
}

export interface EducationTopic {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  keyPoints: string[];
  scholarlyNote: string;
  trustedSources: string[];
  theme: PastelTheme;
}

export interface ChallengeParticipant {
  id: string;
  name: string;
  avatar: 'sana' | 'layla' | 'amina' | 'noor';
  skinTone?: 'fair' | 'light' | 'medium' | 'caramel' | 'brown' | 'deep';
  count: number;
  finished: boolean;
  online?: boolean;
  joinedAt: number;
}

export interface ChallengeRoom {
  code: string;
  hostId: string;
  dhikrLabel?: string;
  durationSec: number;
  status: 'lobby' | 'active' | 'completed';
  startedAt: number | null;
  endsAt: number | null;
  participants: ChallengeParticipant[];
  createdAt: number;
}

export interface PrayerLocationConfig {
  locationLabel: string;
  city: string;
  country: string;
  method: number;
  times24: Record<PrayerSlot, string>; // "HH:MM"
}
