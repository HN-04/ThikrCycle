import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  CalendarHeart,
  Check,
  Home,
  MapPin,
  Moon,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AthkarModule,
  CycleState,
  LearnProgressState,
  MakeUpFastsState,
  PrayerLocationConfig,
  PrayerSlot,
  PrayerTimeInfo,
  ReminderSettings,
  ScheduledItem,
  TabId,
} from './types/app';
import {
  INITIAL_ATHKAR,
  INITIAL_SCHEDULE,
  PRAYER_TIMES,
  isMorningAndEveningAthkar,
} from './data/adhkarData';
import {
  AvatarIllustration,
  AvatarVariant,
  SKIN_TONES,
  SkinTone,
} from './components/PastelIcons';
import { HomeView } from './components/HomeView';
import { ScheduleView } from './components/ScheduleView';
import { TasbihView } from './components/TasbihView';
import { CycleView } from './components/CycleView';
import { LibraryView } from './components/LibraryView';
import { AthkarFlowModal } from './components/AthkarFlowModal';
import { AddModuleModal } from './components/AddModuleModal';
import { RemindersSheet } from './components/RemindersSheet';
import { PrayerTimesModal } from './components/PrayerTimesModal';
import { CycleQuickGuideModal } from './components/CycleQuickGuideModal';
import {
  OnboardingFlow,
  OnboardingResult,
  STARTER_ATHKAR_SLOTS,
} from './components/OnboardingFlow';
import { PWAInstallButton } from './components/PWAInstallButton';
import {
  buildReminderSlots,
  getActivePushSubscription,
  syncPhoneNotificationSchedule,
} from './utils/phoneNotifications';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getDefaultCycleState(): CycleState {
  const now = new Date();
  const toYmd = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;

  const d0 = toYmd(now);
  const d1 = toYmd(new Date(now.getTime() - 86400000));
  const d2 = toYmd(new Date(now.getTime() - 2 * 86400000));

  return {
    isCurrentlyOnPeriod: true,
    cycleLength: 28,
    periodLength: 6,
    lastPeriodStart: d2,
    logs: {
      [d2]: { date: d2, isPeriod: true, flow: 'medium', symptoms: ['Cramps', 'Reflective'] },
      [d1]: { date: d1, isPeriod: true, flow: 'heavy', symptoms: ['Fatigue', 'Reflective'] },
      [d0]: { date: d0, isPeriod: true, flow: 'medium', symptoms: ['Peaceful'] },
    },
  };
}

const DEFAULT_REMINDERS: ReminderSettings = {
  prayerAthkar: {
    fajr: { enabled: true, offsetLabel: '10 min after' },
    dhuhr: { enabled: true, offsetLabel: '10 min after' },
    asr: { enabled: true, offsetLabel: 'At time' },
    maghrib: { enabled: true, offsetLabel: '10 min after' },
    isha: { enabled: true, offsetLabel: '30 min after' },
  },
  hourlyRemindersEnabled: true,
  stayConnectedMenses: true,
};

const DEFAULT_PRAYER_CONFIG: PrayerLocationConfig = {
  locationLabel: 'Set location',
  city: '',
  country: 'USA',
  method: 2,
  times24: {
    fajr: '05:18',
    dhuhr: '12:24',
    asr: '15:02',
    maghrib: '17:15',
    isha: '18:45',
  },
};

function format24To12(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

function TasbihNavIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <circle cx="12" cy="5.5" r="2" />
      <circle cx="16.8" cy="7.5" r="2" />
      <circle cx="18.2" cy="12.5" r="2" />
      <circle cx="14.8" cy="16.6" r="2" />
      <circle cx="9.2" cy="16.6" r="2" />
      <circle cx="5.8" cy="12.5" r="2" />
      <circle cx="7.2" cy="7.5" r="2" />
      <path d="M9.2 18.6L6.8 21.5M9.2 18.6L8.8 22" strokeLinecap="round" />
    </svg>
  );
}

const NAV_ITEMS: Array<{ id: TabId; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'tasbih', label: 'Tasbih' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'cycle', label: 'Cycle' },
  { id: 'library', label: 'Library' },
];

export default function App() {
  const [pendingChallengeCode, setPendingChallengeCode] = useState<string | null>(() => {
    try {
      const code = new URLSearchParams(window.location.search).get('challenge');
      return code ? code.trim().toUpperCase() : null;
    } catch {
      return null;
    }
  });

  const [hasOnboarded, setHasOnboarded] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sakinah_onboarded') === 'true';
    } catch {
      return false;
    }
  });
  const [previewingOnboarding, setPreviewingOnboarding] = useState(false);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('thikrcycle_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('thikrcycle_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const [activeTab, setActiveTab] = useState<TabId>(() =>
    pendingChallengeCode ? 'tasbih' : 'schedule'
  );

  const [userName, setUserName] = useState<string>(() =>
    loadStored('sakinah_user_name', 'Sana')
  );
  const [userAvatar, setUserAvatar] = useState<AvatarVariant>(() =>
    loadStored<AvatarVariant>('sakinah_user_avatar', 'sana')
  );
  const [userSkinTone, setUserSkinTone] = useState<SkinTone>(() =>
    loadStored<SkinTone>('sakinah_user_skin_tone', 'medium')
  );
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(userName);

  const [customDuas, setCustomDuas] = useState<AthkarModule[]>(() =>
    loadStored('sakinah_custom_duas', [])
  );
  const [schedule, setSchedule] = useState<ScheduledItem[]>(() =>
    loadStored('sakinah_schedule', INITIAL_SCHEDULE)
  );
  const [scheduleMode, setScheduleMode] = useState<'salah' | '24h'>(() =>
    loadStored('sakinah_schedule_mode', 'salah')
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    loadStored('sakinah_favorites', ['treasure-of-paradise', 'morning-athkar-sea-foam'])
  );
  const [cycle, setCycle] = useState<CycleState>(() =>
    loadStored('sakinah_cycle', getDefaultCycleState())
  );
  const [reminders, setReminders] = useState<ReminderSettings>(() =>
    loadStored('sakinah_reminders', DEFAULT_REMINDERS)
  );
  const [soloTasbihCount, setSoloTasbihCount] = useState<number>(() =>
    loadStored('sakinah_solo_tasbih', 34)
  );
  const [todayBeadsTotal, setTodayBeadsTotal] = useState<number>(() =>
    loadStored('sakinah_beads_today', 134)
  );
  const [prayerConfig, setPrayerConfig] = useState<PrayerLocationConfig>(() =>
    loadStored('sakinah_prayer_config', DEFAULT_PRAYER_CONFIG)
  );
  const [learnProgress, setLearnProgress] = useState<LearnProgressState>(() =>
    loadStored<LearnProgressState>('thikrcycle_learn_progress', {
      readIds: [],
      savedIds: [],
      ghuslChecklist: [],
    })
  );
  const [makeUpFasts, setMakeUpFasts] = useState<MakeUpFastsState>(() =>
    loadStored<MakeUpFastsState>('thikrcycle_makeup_fasts', {
      totalOwed: 6,
      completed: 2,
      scheduledDates: [],
    })
  );
  const [showQuickGuide, setShowQuickGuide] = useState(false);

  // Active modals & overlays
  const [activeFlow, setActiveFlow] = useState<{
    module: AthkarModule;
    scheduleItem?: ScheduledItem;
  } | null>(null);
  const [addModalState, setAddModalState] = useState<{
    open: boolean;
    tab: 'library' | 'dua';
    slot: PrayerSlot;
    libraryOnly?: boolean;
  }>({ open: false, tab: 'library', slot: 'fajr', libraryOnly: false });
  const [showReminders, setShowReminders] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [pendingQuickScheduleMod, setPendingQuickScheduleMod] = useState<AthkarModule | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Persist state to localStorage
  useEffect(() => {
    localStorage.setItem('sakinah_user_name', JSON.stringify(userName));
  }, [userName]);
  useEffect(() => {
    localStorage.setItem('sakinah_user_avatar', JSON.stringify(userAvatar));
  }, [userAvatar]);
  useEffect(() => {
    localStorage.setItem('sakinah_user_skin_tone', JSON.stringify(userSkinTone));
  }, [userSkinTone]);
  useEffect(() => {
    localStorage.setItem('sakinah_custom_duas', JSON.stringify(customDuas));
  }, [customDuas]);
  useEffect(() => {
    localStorage.setItem('sakinah_schedule', JSON.stringify(schedule));
  }, [schedule]);
  useEffect(() => {
    localStorage.setItem('sakinah_schedule_mode', JSON.stringify(scheduleMode));
  }, [scheduleMode]);
  useEffect(() => {
    localStorage.setItem('sakinah_favorites', JSON.stringify(favoriteIds));
  }, [favoriteIds]);
  useEffect(() => {
    localStorage.setItem('sakinah_cycle', JSON.stringify(cycle));
  }, [cycle]);
  useEffect(() => {
    localStorage.setItem('sakinah_reminders', JSON.stringify(reminders));
  }, [reminders]);
  useEffect(() => {
    localStorage.setItem('sakinah_solo_tasbih', JSON.stringify(soloTasbihCount));
  }, [soloTasbihCount]);
  useEffect(() => {
    localStorage.setItem('sakinah_beads_today', JSON.stringify(todayBeadsTotal));
  }, [todayBeadsTotal]);
  useEffect(() => {
    localStorage.setItem('sakinah_prayer_config', JSON.stringify(prayerConfig));
  }, [prayerConfig]);
  useEffect(() => {
    localStorage.setItem('thikrcycle_learn_progress', JSON.stringify(learnProgress));
  }, [learnProgress]);
  useEffect(() => {
    localStorage.setItem('thikrcycle_makeup_fasts', JSON.stringify(makeUpFasts));
  }, [makeUpFasts]);

  const prayerTimes: PrayerTimeInfo[] = useMemo(() => {
    return PRAYER_TIMES.map((base) => {
      const t24 = prayerConfig.times24[base.id] || '05:00';
      const parsedHour = Number(t24.split(':')[0]);
      return {
        ...base,
        timeLabel: format24To12(t24),
        defaultHour: Number.isFinite(parsedHour) ? Math.max(5, Math.min(22, parsedHour)) : base.defaultHour,
      };
    });
  }, [prayerConfig]);

  const allModules = useMemo(() => [...INITIAL_ATHKAR, ...customDuas], [customDuas]);

  const activeRemindersEnabled =
    scheduleMode === '24h' ? reminders.hourlyRemindersEnabled : reminders.stayConnectedMenses;

  const reminderSlots = useMemo(
    () =>
      buildReminderSlots({
        scheduleMode,
        schedule,
        modules: allModules,
        prayerTimes24: prayerConfig.times24,
        isOnPeriod: cycle.isCurrentlyOnPeriod,
      }),
    [scheduleMode, schedule, allModules, prayerConfig.times24, cycle.isCurrentlyOnPeriod]
  );

  // Keep active phone Web Push subscription synced whenever schedule, prayer times, or toggles change
  useEffect(() => {
    void syncPhoneNotificationSchedule(reminderSlots, activeRemindersEnabled);
  }, [reminderSlots, activeRemindersEnabled]);

  // Foreground notification backup for devices with Notification permission but no PushManager subscription
  useEffect(() => {
    if (!activeRemindersEnabled || reminderSlots.length === 0) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const firedToday = new Set<string>();
    const checkLocalReminders = async () => {
      // Skip foreground local firing if Web Push is already subscribed so the user never gets duplicates
      const activePush = await getActivePushSubscription();
      if (activePush) return;

      const now = new Date();
      const ymd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate()
      ).padStart(2, '0')}`;
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(
        2,
        '0'
      )}`;

      for (const slot of reminderSlots) {
        if (slot.time !== hhmm) continue;
        const key = `${ymd}:${slot.id}:${slot.time}`;
        if (firedToday.has(key)) continue;
        firedToday.add(key);

        try {
          const reg = await navigator.serviceWorker?.getRegistration();
          if (reg) {
            await reg.showNotification(slot.title, {
              body: slot.body,
              icon: '/pwa-192x192.png',
              badge: '/pwa-192x192.png',
              tag: `thikrcycle-${slot.id}`,
              data: { url: '/' },
            });
          } else {
            new Notification(slot.title, { body: slot.body, icon: '/pwa-192x192.png' });
          }
        } catch {
          // Ignore browser display errors
        }
      }
    };

    const interval = window.setInterval(() => {
      void checkLocalReminders();
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [activeRemindersEnabled, reminderSlots]);

  const handleOnboardingComplete = (result: OnboardingResult) => {
    const now = new Date();
    const todayYmd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;

    const starterSchedule: ScheduledItem[] = result.selectedModuleIds.flatMap((moduleId, idx) => {
      const mod = INITIAL_ATHKAR.find((m) => m.id === moduleId);
      if (!mod) return [];
      const slots: PrayerSlot[] = STARTER_ATHKAR_SLOTS[moduleId] ?? [
        mod.recommendedSlots[0] ?? 'fajr',
      ];
      return slots.map((slot, slotIdx) => {
        const t24 = result.prayerConfig.times24[slot];
        const parsedHour = t24 ? Number(t24.split(':')[0]) : NaN;
        const fallbackHour = PRAYER_TIMES.find((p) => p.id === slot)?.defaultHour ?? 5;
        const hourSlot = Number.isFinite(parsedHour)
          ? Math.max(5, Math.min(22, parsedHour))
          : fallbackHour;
        return {
          instanceId: `sched-init-${idx}-${slotIdx}-${Date.now()}`,
          moduleId: mod.id,
          prayerSlot: slot,
          hourSlot,
          completedToday: false,
          completedCount: 0,
        };
      });
    });

    setUserName(result.userName);
    setUserAvatar(result.avatar);
    setUserSkinTone(result.skinTone);
    setScheduleMode(result.scheduleMode);
    setPrayerConfig(result.prayerConfig);
    setSchedule(starterSchedule);
    setFavoriteIds(result.selectedModuleIds.slice(0, 2));
    setCycle({
      isCurrentlyOnPeriod: result.isOnPeriod,
      cycleLength: 28,
      periodLength: 6,
      lastPeriodStart: todayYmd,
      logs: result.isOnPeriod
        ? {
            [todayYmd]: {
              date: todayYmd,
              isPeriod: true,
              flow: 'medium',
              symptoms: ['Reflective'],
            },
          }
        : {},
    });
    setReminders((prev) => ({
      ...prev,
      stayConnectedMenses: result.remindersEnabled,
      hourlyRemindersEnabled: result.remindersEnabled,
    }));
    setSoloTasbihCount(0);
    setTodayBeadsTotal(0);

    try {
      localStorage.setItem('sakinah_onboarded', 'true');
    } catch {
      // ignore storage quota errors
    }
    setHasOnboarded(true);
    setPreviewingOnboarding(false);
    setActiveTab('schedule');
    showToast(`Welcome, ${result.userName}! Your sanctuary is ready.`);
  };

  const handleToggleFavorite = (moduleId: string) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(moduleId);
      const next = exists ? prev.filter((id) => id !== moduleId) : [moduleId, ...prev];
      const mod = allModules.find((m) => m.id === moduleId);
      if (mod) {
        showToast(exists ? `Removed ${mod.title} from Favorites` : `Saved ${mod.title} to Favorites`);
      }
      return next;
    });
  };

  const handleScheduleAthkar = (mod: AthkarModule, slot: PrayerSlot, hourSlot: number) => {
    const newItem: ScheduledItem = {
      instanceId: `sched-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      moduleId: mod.id,
      prayerSlot: slot,
      hourSlot,
      completedToday: false,
      completedCount: 0,
    };
    setSchedule((prev) => [...prev, newItem]);
    const slotLabel = PRAYER_TIMES.find((p) => p.id === slot)?.label ?? slot;
    showToast(`Added ${mod.title} around ${slotLabel}`);
  };

  const handleScheduleAthkarSlots = (
    mod: AthkarModule,
    slots: Array<{ slot: PrayerSlot; hourSlot: number }>
  ) => {
    const newEntries = slots.filter(
      (entry) =>
        !schedule.some((item) => item.moduleId === mod.id && item.prayerSlot === entry.slot)
    );
    const entriesToAdd = newEntries.length > 0 ? newEntries : slots;
    const nowTs = Date.now();

    setSchedule((prev) => [
      ...prev,
      ...entriesToAdd.map((entry) => ({
        instanceId: `sched-${nowTs}-${entry.slot}-${Math.random().toString(36).slice(2, 6)}`,
        moduleId: mod.id,
        prayerSlot: entry.slot,
        hourSlot: entry.hourSlot,
        completedToday: false,
        completedCount: 0,
      })),
    ]);

    const labelText = entriesToAdd
      .map((entry) => PRAYER_TIMES.find((p) => p.id === entry.slot)?.label ?? entry.slot)
      .join(' & ');
    showToast(`Added ${mod.title} around ${labelText}`);
  };

  const handleCreateCustomDua = (
    dua: AthkarModule,
    slot: PrayerSlot,
    hourSlot: number,
    favorite: boolean,
    scheduleAlso = true
  ) => {
    setCustomDuas((prev) => [dua, ...prev]);
    if (favorite) {
      setFavoriteIds((prev) => [dua.id, ...prev]);
    }
    if (scheduleAlso) {
      handleScheduleAthkar(dua, slot, hourSlot);
    } else {
      showToast(`Saved "${dua.title}" to Dua Library`);
    }
  };

  const handleDeleteCustomDua = (duaId: string) => {
    const target = customDuas.find((d) => d.id === duaId);
    setCustomDuas((prev) => prev.filter((d) => d.id !== duaId));
    setFavoriteIds((prev) => prev.filter((id) => id !== duaId));
    setSchedule((prev) => prev.filter((item) => item.moduleId !== duaId));
    setActiveFlow((prev) => (prev?.module.id === duaId ? null : prev));
    if (target) {
      showToast(`Deleted "${target.title}" from library`);
    }
  };

  const handleMoveScheduleItem = (
    instanceId: string,
    newPrayerSlot: PrayerSlot,
    newHourSlot: number
  ) => {
    setSchedule((prev) =>
      prev.map((item) =>
        item.instanceId === instanceId
          ? { ...item, prayerSlot: newPrayerSlot, hourSlot: newHourSlot }
          : item
      )
    );
    const slotLabel = PRAYER_TIMES.find((p) => p.id === newPrayerSlot)?.label ?? newPrayerSlot;
    showToast(`Moved to ${slotLabel}`);
  };

  const handleRemoveScheduleItem = (instanceId: string) => {
    setSchedule((prev) => prev.filter((item) => item.instanceId !== instanceId));
    showToast('Removed from today’s schedule');
  };

  const handleFlowProgress = (nextCount: number) => {
    if (!activeFlow?.scheduleItem) return;
    const targetId = activeFlow.scheduleItem.instanceId;
    setSchedule((prev) =>
      prev.map((item) =>
        item.instanceId === targetId ? { ...item, completedCount: nextCount } : item
      )
    );
  };

  const handleFlowComplete = (finalCount: number) => {
    if (!activeFlow) return;
    const { module, scheduleItem } = activeFlow;
    if (scheduleItem) {
      const prevCount = scheduleItem.completedCount;
      const added = Math.max(0, finalCount - prevCount);
      if (added > 0) setTodayBeadsTotal((t) => t + added);
      setSchedule((prev) =>
        prev.map((item) =>
          item.instanceId === scheduleItem.instanceId
            ? { ...item, completedToday: true, completedCount: finalCount }
            : item
        )
      );
    } else {
      setTodayBeadsTotal((t) => t + finalCount);
    }
    showToast(`${module.title} completed! May Allah accept it.`);
    setActiveFlow(null);
  };

  const todayShortDate = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
    []
  );

  const handleToggleGhuslStep = useCallback((stepId: string) => {
    setLearnProgress((prev) => {
      const has = prev.ghuslChecklist.includes(stepId);
      return {
        ...prev,
        ghuslChecklist: has
          ? prev.ghuslChecklist.filter((s) => s !== stepId)
          : [...prev.ghuslChecklist, stepId],
      };
    });
  }, []);

  const handleCopyCycleSummary = useCallback(() => {
    const periodDates = Object.values(cycle.logs)
      .filter((l) => l.isPeriod)
      .sort((a, b) => a.date.localeCompare(b.date));
    const recentPeriodLines = periodDates
      .slice(-10)
      .map(
        (l) =>
          `- ${l.date}: ${l.flow ?? 'period'}${l.dischargeSign ? ` (${l.dischargeSign})` : ''}${
            l.note ? ` — ${l.note}` : ''
          }`
      )
      .join('\n');
    const remainingFasts = Math.max(0, makeUpFasts.totalOwed - makeUpFasts.completed);
    const summaryText = [
      `ThikrCycle Summary (${todayShortDate})`,
      `Status: ${cycle.isCurrentlyOnPeriod ? 'Period active' : 'State of Taharah'}`,
      `Usual bleeding habit (ʿādah): ${cycle.periodLength} days`,
      `Average cycle length: ${cycle.cycleLength} days (~${Math.max(
        15,
        cycle.cycleLength - cycle.periodLength
      )}d purity)`,
      `Last logged period start: ${cycle.lastPeriodStart}`,
      `Ramadan make-up fasts: ${remainingFasts} left (${makeUpFasts.completed}/${makeUpFasts.totalOwed} made up)`,
      recentPeriodLines ? `Recent logged period days:\n${recentPeriodLines}` : 'No period days logged yet.',
    ].join('\n');
    navigator.clipboard?.writeText(summaryText).catch(() => {});
    showToast('Cycle summary copied to clipboard');
  }, [cycle, makeUpFasts, todayShortDate, showToast]);

  const headerSubtitle: Record<TabId, string> = {
    home: todayShortDate,
    tasbih: todayShortDate,
    schedule: todayShortDate,
    cycle: cycle.isCurrentlyOnPeriod ? 'Cycle mode active' : todayShortDate,
    library: 'Discover & save athkar',
  };

  const renderNavIcon = (id: TabId, className: string) => {
    switch (id) {
      case 'home':
        return <Home className={className} />;
      case 'tasbih':
        return <TasbihNavIcon className={className} />;
      case 'schedule':
        return <CalendarHeart className={className} />;
      case 'cycle':
        return <Moon className={className} />;
      case 'library':
        return <BookOpen className={className} />;
    }
  };

  if ((!hasOnboarded && !pendingChallengeCode && activeTab !== 'tasbih') || previewingOnboarding) {
    return (
      <OnboardingFlow
        initialName={previewingOnboarding ? userName : ''}
        initialAvatar={userAvatar}
        initialSkinTone={userSkinTone}
        initialPrayerConfig={prayerConfig}
        isPreview={previewingOnboarding}
        onComplete={handleOnboardingComplete}
        onCancelPreview={() => setPreviewingOnboarding(false)}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-white dark:bg-[#141213] text-[#1C191A] dark:text-[#F4EFF0] flex flex-col lg:flex-row transition-colors">
      {/* Desktop Left Sidebar Navigation (lg+) */}
      <aside className="hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col lg:justify-between border-r border-[#F0EDEC] dark:border-[#292426] bg-[#FAF9F8] dark:bg-[#1A1719] p-6 sticky top-0 h-dvh transition-colors">
        <div className="space-y-7">
          {/* Brand Wordmark */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xl font-extrabold tracking-tight text-[#1C191A] dark:text-[#F4EFF0] whitespace-nowrap">
              ThikrCycle
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleTheme}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F2EFEF] dark:bg-[#272325] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#E9E4E3] dark:hover:bg-[#332E30] transition-colors cursor-pointer"
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setShowLocationModal(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F2EFEF] dark:bg-[#272325] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#E9E4E3] dark:hover:bg-[#332E30] transition-colors cursor-pointer"
                aria-label="Set location and prayer times"
                title={`Prayer Times (${prayerConfig.locationLabel})`}
              >
                <MapPin className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowReminders(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F2EFEF] dark:bg-[#272325] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#E9E4E3] dark:hover:bg-[#332E30] transition-colors cursor-pointer"
                aria-label="Open Athkar Reminders"
                title="Athkar Reminders"
              >
                <Bell className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* User Greeting Card */}
          <div className="flex items-center gap-3 rounded-3xl bg-[#F4F1F0] dark:bg-[#242022] p-3.5">
            <button
              type="button"
              onClick={() => setShowAvatarModal(true)}
              className="rounded-full transition-transform hover:scale-105 cursor-pointer"
              aria-label="Customize avatar and skin tone"
              title="Customize avatar & skin tone"
            >
              <AvatarIllustration variant={userAvatar} skinTone={userSkinTone} size={44} />
            </button>
            <div className="min-w-0 flex-1">
              {editingName ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (nameDraft.trim()) setUserName(nameDraft.trim());
                    setEditingName(false);
                  }}
                  className="flex items-center gap-1"
                >
                  <input
                    autoFocus
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onBlur={() => {
                      if (nameDraft.trim()) setUserName(nameDraft.trim());
                      setEditingName(false);
                    }}
                    className="w-full rounded-lg border border-[#DCD6D4] dark:border-[#3D3739] bg-white dark:bg-[#1B181A] px-2 py-0.5 text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0] focus:outline-none"
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(userName);
                    setEditingName(true);
                  }}
                  className="text-left block w-full truncate text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0] hover:text-[#8B5D66] dark:hover:text-[#C5939D] cursor-pointer"
                  title="Click to edit your name"
                >
                  Hey, {userName}
                </button>
              )}
              <p className="text-xs text-[#6E686A] dark:text-[#A49C9F] truncate">{headerSubtitle[activeTab]}</p>
            </div>
          </div>

          {/* Primary Nav Items */}
          <nav className="space-y-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[46px] rounded-2xl px-4 flex items-center gap-3 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#1C191A] text-white dark:bg-[#F4EFF0] dark:text-[#141213]'
                      : 'text-[#5A5456] dark:text-[#A9A1A4] hover:bg-[#F2EFEF] dark:hover:bg-[#272325] hover:text-[#1C191A] dark:hover:text-[#F4EFF0]'
                  }`}
                >
                  {renderNavIcon(item.id, 'h-5 w-5 shrink-0')}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Quick Action */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setAddModalState({ open: true, tab: 'library', slot: 'fajr' })}
            className="btn-pastel-rose w-full min-h-[48px] rounded-full text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Athkar or Dua</span>
          </button>

          <p className="text-center text-[11px] font-medium text-[#857F81] dark:text-[#968E91] tabular-nums">
            {todayBeadsTotal} beads remembered today
          </p>

          <PWAInstallButton fullWidth />

          <button
            type="button"
            onClick={() => setPreviewingOnboarding(true)}
            className="w-full min-h-[38px] rounded-full bg-[#F2EFEF] dark:bg-[#272325] hover:bg-[#E9E4E3] dark:hover:bg-[#332E30] text-[11px] font-semibold text-[#5A5456] dark:text-[#B8B0B3] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Replay Welcome Setup</span>
          </button>
        </div>
      </aside>

      {/* Main Content Canvas */}
      <div className="flex-1 flex flex-col min-w-0 bg-white dark:bg-[#141213] transition-colors">
        {/* Mobile Top Greeting Header */}
        <header className="lg:hidden sticky top-0 z-30 bg-white/95 dark:bg-[#141213]/95 backdrop-blur-md px-4 pt-3.5 pb-2.5 transition-colors">
          <div className="mx-auto max-w-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setShowAvatarModal(true)}
                className="rounded-full transition-transform active:scale-95 cursor-pointer"
                aria-label="Customize avatar and skin tone"
              >
                <AvatarIllustration variant={userAvatar} skinTone={userSkinTone} size={46} />
              </button>
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(userName);
                    setEditingName(true);
                  }}
                  className="text-left block text-[19px] font-bold text-[#1C191A] dark:text-[#F4EFF0] leading-tight truncate cursor-pointer"
                >
                  Hey, {userName}
                </button>
                <p className="text-xs font-medium text-[#6E686A] dark:text-[#A49C9F] truncate mt-0.5">
                  {headerSubtitle[activeTab]}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <PWAInstallButton compact />
              <button
                type="button"
                onClick={toggleTheme}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F4F1F0] dark:bg-[#272325] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#332E30] transition-colors cursor-pointer"
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {theme === 'dark' ? (
                  <Sun className="h-[18px] w-[18px]" />
                ) : (
                  <Moon className="h-[18px] w-[18px]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowLocationModal(true)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F4F1F0] dark:bg-[#272325] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#332E30] transition-colors cursor-pointer"
                aria-label="Set location and prayer times"
              >
                <MapPin className="h-[18px] w-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => setShowReminders(true)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F4F1F0] dark:bg-[#272325] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#332E30] transition-colors cursor-pointer"
                aria-label="Open Athkar Reminders"
              >
                <Bell className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Page Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-10 pt-5 pb-28 lg:pb-12">
          <div className="mx-auto max-w-5xl">
            {activeTab === 'home' && (
              <HomeView
                schedule={schedule}
                modules={allModules}
                todayBeadsTotal={todayBeadsTotal}
                cycle={cycle}
                onOpenModule={(mod, item) => setActiveFlow({ module: mod, scheduleItem: item })}
                onNavigate={setActiveTab}
                onOpenAddModal={() => setAddModalState({ open: true, tab: 'dua', slot: 'fajr' })}
                onOpenQuickGuide={() => setShowQuickGuide(true)}
              />
            )}

            {activeTab === 'schedule' && (
              <ScheduleView
                schedule={schedule}
                modules={allModules}
                prayerTimes={prayerTimes}
                locationLabel={prayerConfig.locationLabel}
                onOpenLocationModal={() => setShowLocationModal(true)}
                scheduleMode={scheduleMode}
                onChangeMode={setScheduleMode}
                isOnPeriod={cycle.isCurrentlyOnPeriod}
                onOpenModule={(mod, item) => setActiveFlow({ module: mod, scheduleItem: item })}
                onOpenAddModal={(slot = 'fajr') =>
                  setAddModalState({ open: true, tab: 'library', slot })
                }
                onMoveItem={handleMoveScheduleItem}
                onRemoveItem={handleRemoveScheduleItem}
              />
            )}

            {activeTab === 'tasbih' && (
              <TasbihView
                userName={userName}
                userAvatar={userAvatar}
                userSkinTone={userSkinTone}
                onUpdateUserName={setUserName}
                initialChallengeCode={pendingChallengeCode}
                onClearInitialChallengeCode={() => {
                  setPendingChallengeCode(null);
                  try {
                    const url = new URL(window.location.href);
                    if (url.searchParams.has('challenge')) {
                      url.searchParams.delete('challenge');
                      window.history.replaceState({}, '', url.toString());
                    }
                  } catch {
                    // ignore history errors
                  }
                }}
                soloCount={soloTasbihCount}
                onChangeSoloCount={setSoloTasbihCount}
                onRecordDhikrTotal={(delta) => setTodayBeadsTotal((t) => t + delta)}
                onNotify={showToast}
              />
            )}

            {activeTab === 'cycle' && (
              <CycleView
                cycle={cycle}
                makeUpFasts={makeUpFasts}
                stayConnectedMenses={reminders.stayConnectedMenses}
                onUpdateCycle={setCycle}
                onUpdateMakeUpFasts={setMakeUpFasts}
                onToggleStayConnected={(enabled) => {
                  setReminders((prev) => ({ ...prev, stayConnectedMenses: enabled }));
                  showToast(
                    enabled
                      ? 'Stay Connected reminders enabled around prayer times'
                      : 'Stay Connected reminders paused'
                  );
                }}
                onCopyCycleSummary={handleCopyCycleSummary}
                onNotify={showToast}
              />
            )}

            {activeTab === 'library' && (
              <LibraryView
                modules={allModules}
                favoriteIds={favoriteIds}
                onToggleFavorite={handleToggleFavorite}
                onOpenModule={(mod) => setActiveFlow({ module: mod })}
                onQuickSchedule={(mod) => {
                  if (isMorningAndEveningAthkar(mod)) {
                    const hasFajr = schedule.some(
                      (item) => item.moduleId === mod.id && item.prayerSlot === 'fajr'
                    );
                    const hasMaghrib = schedule.some(
                      (item) => item.moduleId === mod.id && item.prayerSlot === 'maghrib'
                    );
                    if (!hasFajr || !hasMaghrib) {
                      setPendingQuickScheduleMod(mod);
                      return;
                    }
                  }
                  const defaultSlot = mod.recommendedSlots[0] ?? 'fajr';
                  const defaultHour =
                    prayerTimes.find((p) => p.id === defaultSlot)?.defaultHour ?? 5;
                  handleScheduleAthkar(mod, defaultSlot, defaultHour);
                }}
                onOpenCreateLibraryDua={() =>
                  setAddModalState({ open: true, tab: 'dua', slot: 'fajr', libraryOnly: true })
                }
                onOpenBlankDuaForSlot={(slot) =>
                  setAddModalState({ open: true, tab: 'dua', slot, libraryOnly: false })
                }
                onDeleteCustomDua={handleDeleteCustomDua}
              />
            )}
          </div>
        </main>
      </div>

      {/* Mobile Floating Rounded Bottom Tab Dock */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-3 inset-x-2.5 z-40 mx-auto max-w-lg"
      >
        <div className="grid grid-cols-5 items-center rounded-full bg-white/95 dark:bg-[#1C191B]/95 backdrop-blur-md border border-[#EFECEB] dark:border-[#2C2729] p-1.5 shadow-[0_10px_30px_-10px_rgba(28,25,26,0.14)] dark:shadow-[0_10px_30px_-10px_rgba(0,0,0,0.55)]">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[50px] rounded-full flex flex-col items-center justify-center gap-0.5 px-1 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#1C191A] text-white dark:bg-[#F4EFF0] dark:text-[#141213]'
                    : 'text-[#6A6466] dark:text-[#A49C9F] hover:text-[#1C191A] dark:hover:text-[#F4EFF0]'
                }`}
              >
                {renderNavIcon(item.id, 'h-5 w-5')}
                <span className="text-[10px] font-semibold tracking-tight leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* 2-Step Athkar Flow Modal (Step 1: Hadith & Reward -> Step 2: Digital Tasbih + I'm done) */}
      <AnimatePresence>
        {activeFlow && (
          <AthkarFlowModal
            module={activeFlow.module}
            initialCount={activeFlow.scheduleItem?.completedCount ?? 0}
            isFavorite={favoriteIds.includes(activeFlow.module.id)}
            onToggleFavorite={handleToggleFavorite}
            onDeleteCustomDua={activeFlow.module.isCustomDua ? handleDeleteCustomDua : undefined}
            onClose={() => setActiveFlow(null)}
            onProgressChange={handleFlowProgress}
            onComplete={handleFlowComplete}
          />
        )}
      </AnimatePresence>

      {/* Add Module Bottom Sheet / Modal */}
      <AnimatePresence>
        {addModalState.open && (
          <AddModuleModal
            modules={allModules}
            prayerTimes={prayerTimes}
            scheduledItems={schedule}
            initialTab={addModalState.tab}
            initialSlot={addModalState.slot}
            libraryOnly={Boolean(addModalState.libraryOnly)}
            scheduleMode={scheduleMode}
            onClose={() => setAddModalState((prev) => ({ ...prev, open: false, libraryOnly: false }))}
            onScheduleAthkar={handleScheduleAthkar}
            onScheduleAthkarSlots={handleScheduleAthkarSlots}
            onCreateCustomDua={handleCreateCustomDua}
          />
        )}
      </AnimatePresence>

      {/* Morning & Evening Quick-Schedule Confirmation from Library */}
      <AnimatePresence>
        {pendingQuickScheduleMod && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C191A]/40 dark:bg-black/65 backdrop-blur-sm p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setPendingQuickScheduleMod(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#211E20] border border-transparent dark:border-[#342E30] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F7F3EA] dark:bg-[#2D2722] text-[#B88B3B] dark:text-[#DEB05A]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                    Morning &amp; Evening Sunnah
                  </h4>
                  <p className="text-sm text-[#6E686A] dark:text-[#B4ACB0] leading-relaxed">
                    The hadith recommends reciting {pendingQuickScheduleMod.title} in both the
                    morning and evening. Would you like to add it for both Fajr &amp; Maghrib?
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const fajrHour = prayerTimes.find((p) => p.id === 'fajr')?.defaultHour ?? 5;
                    const maghribHour =
                      prayerTimes.find((p) => p.id === 'maghrib')?.defaultHour ?? 17;
                    handleScheduleAthkarSlots(pendingQuickScheduleMod, [
                      { slot: 'fajr', hourSlot: fajrHour },
                      { slot: 'maghrib', hourSlot: maghribHour },
                    ]);
                    setPendingQuickScheduleMod(null);
                  }}
                  className="btn-pastel-rose w-full min-h-[46px] rounded-full text-white font-bold text-sm cursor-pointer"
                >
                  Add for both Fajr &amp; Maghrib
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const fajrHour = prayerTimes.find((p) => p.id === 'fajr')?.defaultHour ?? 5;
                    handleScheduleAthkar(pendingQuickScheduleMod, 'fajr', fajrHour);
                    setPendingQuickScheduleMod(null);
                  }}
                  className="w-full min-h-[44px] rounded-full bg-[#F3F0EE] dark:bg-[#2C2729] text-sm font-semibold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#383235] transition-colors cursor-pointer"
                >
                  Only around Fajr
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reminders & Notifications Sheet */}
      <AnimatePresence>
        {showReminders && (
          <RemindersSheet
            userName={userName}
            userAvatar={userAvatar}
            userSkinTone={userSkinTone}
            scheduleMode={scheduleMode}
            scheduledCount={schedule.length}
            reminders={reminders}
            reminderSlots={reminderSlots}
            onUpdateReminders={setReminders}
            onTestReminder={showToast}
            onReplayOnboarding={() => {
              setShowReminders(false);
              setPreviewingOnboarding(true);
            }}
            onClose={() => setShowReminders(false)}
          />
        )}
      </AnimatePresence>

      {/* Prayer Times & Location Modal */}
      <AnimatePresence>
        {showLocationModal && (
          <PrayerTimesModal
            config={prayerConfig}
            onSave={(next) => {
              setPrayerConfig(next);
              showToast(`Prayer times updated for ${next.locationLabel}`);
            }}
            onClose={() => setShowLocationModal(false)}
          />
        )}
      </AnimatePresence>

      {/* Summarized Cycle & Worship Quick Guide Modal */}
      <AnimatePresence>
        {showQuickGuide && (
          <CycleQuickGuideModal
            ghuslChecklist={learnProgress.ghuslChecklist}
            onToggleGhuslStep={handleToggleGhuslStep}
            onResetGhuslChecklist={() =>
              setLearnProgress((prev) => ({ ...prev, ghuslChecklist: [] }))
            }
            onNavigate={setActiveTab}
            onClose={() => setShowQuickGuide(false)}
          />
        )}
      </AnimatePresence>

      {/* Quick Avatar & Skin Tone Customizer Modal */}
      <AnimatePresence>
        {showAvatarModal && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C191A]/40 dark:bg-black/65 backdrop-blur-sm p-0 sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowAvatarModal(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-md rounded-t-[2rem] sm:rounded-[2rem] bg-white dark:bg-[#1D1A1C] border border-transparent dark:border-[#2E292B] shadow-2xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#1C191A] dark:text-[#F4EFF0]">Customize Avatar</h2>
                <button
                  type="button"
                  onClick={() => setShowAvatarModal(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F1F0] dark:bg-[#2A2527] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#353032] cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex justify-center">
                <AvatarIllustration variant={userAvatar} skinTone={userSkinTone} size={80} />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#6E686A] dark:text-[#A49C9F] text-center">Skin tone</p>
                <div className="flex items-center justify-center gap-2.5 flex-wrap">
                  {SKIN_TONES.map((tone) => {
                    const active = userSkinTone === tone.id;
                    return (
                      <button
                        key={tone.id}
                        type="button"
                        onClick={() => setUserSkinTone(tone.id)}
                        aria-label={tone.label}
                        title={tone.label}
                        className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-all cursor-pointer ${
                          active
                            ? 'ring-2 ring-offset-2 dark:ring-offset-[#1D1A1C] ring-[#8E6069] dark:ring-[#B6848E] scale-105'
                            : 'ring-1 ring-[#E4DFDD] dark:ring-[#3A3437] hover:scale-105'
                        }`}
                        style={{ backgroundColor: tone.skin }}
                      >
                        {active && (
                          <Check
                            className={`h-4 w-4 stroke-[3] ${
                              tone.id === 'brown' || tone.id === 'deep'
                                ? 'text-white'
                                : 'text-[#1C191A]'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#6E686A] dark:text-[#A49C9F] text-center">Hijab color</p>
                <div className="flex items-center justify-center gap-3">
                  {(
                    [
                      { id: 'sana', label: 'Rose' },
                      { id: 'layla', label: 'Lavender' },
                      { id: 'amina', label: 'Mint' },
                      { id: 'noor', label: 'Peach' },
                    ] as Array<{ id: AvatarVariant; label: string }>
                  ).map((item) => {
                    const active = userAvatar === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setUserAvatar(item.id)}
                        className={`flex flex-col items-center gap-1 rounded-2xl p-2 transition-all cursor-pointer ${
                          active
                            ? 'bg-[#F6F0F2] dark:bg-[#2F2528] ring-2 ring-[#8E6069] dark:ring-[#B6848E]'
                            : 'hover:bg-[#F5F2F0] dark:hover:bg-[#282325]'
                        }`}
                      >
                        <AvatarIllustration
                          variant={item.id}
                          skinTone={userSkinTone}
                          size={46}
                        />
                        <span className="text-[11px] font-semibold text-[#4A4446] dark:text-[#D5CED0]">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowAvatarModal(false);
                  showToast('Avatar updated');
                }}
                className="btn-pastel-rose w-full min-h-[48px] rounded-full text-white font-bold text-sm cursor-pointer"
              >
                Save Avatar
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Subtle Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-22 lg:bottom-6 left-1/2 -translate-x-1/2 z-60 max-w-sm w-[calc(100%-2rem)] rounded-2xl bg-[#1C191A] dark:bg-[#F4EFF0] text-white dark:text-[#141213] px-4 py-3 text-xs sm:text-sm font-semibold shadow-xl flex items-center gap-2.5"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#8E6069] text-white">
              {toast.includes('completed') || toast.includes('saved') ? (
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
            </span>
            <span className="leading-snug">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
