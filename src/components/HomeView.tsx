import React, { useMemo } from 'react';
import { ArrowRight, BookOpen, Check, Clock, Plus, Sparkles } from 'lucide-react';
import { AthkarModule, CycleState, ScheduledItem, TabId } from '../types/app';
import { BLESSED_DUA_TIMES, PRAYER_TIMES, THEME_STYLES } from '../data/adhkarData';
import { ModuleIllustration } from './PastelIcons';

interface HomeViewProps {
  schedule: ScheduledItem[];
  modules: AthkarModule[];
  todayBeadsTotal: number;
  cycle: CycleState;
  onOpenModule: (module: AthkarModule, item?: ScheduledItem) => void;
  onNavigate: (tab: TabId) => void;
  onOpenAddModal: () => void;
  onOpenQuickGuide: () => void;
}

export function HomeView({
  schedule,
  modules,
  todayBeadsTotal,
  cycle,
  onOpenModule,
  onNavigate,
  onOpenAddModal,
  onOpenQuickGuide,
}: HomeViewProps) {
  const completedCount = schedule.filter((s) => s.completedToday).length;
  const totalScheduled = schedule.length;
  const completionPct =
    totalScheduled > 0 ? Math.round((completedCount / totalScheduled) * 100) : 0;

  // Clean 7-day calendar strip matching the serene weekly header
  const weekDays = useMemo(() => {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const isToday =
        d.getFullYear() === today.getFullYear() &&
        d.getMonth() === today.getMonth() &&
        d.getDate() === today.getDate();
      return {
        key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,
        weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: d.getDate(),
        isToday,
      };
    });
  }, []);

  // Dynamic blessed dua spotlight (highlights Wednesday Dhuhr-Asr, Friday Hour, or Between Adhan & Iqamah)
  const dayOfWeek = new Date().getDay();
  const spotlightDuaTime =
    dayOfWeek === 3
      ? BLESSED_DUA_TIMES.find((b) => b.id === 'wednesday-dhuhr-asr')!
      : dayOfWeek === 5
        ? BLESSED_DUA_TIMES.find((b) => b.id === 'hour-on-friday')!
        : BLESSED_DUA_TIMES.find((b) => b.id === 'between-adhan-iqamah')!;

  const upNextItems = schedule.filter((s) => !s.completedToday).slice(0, 3);
  const displayItems = upNextItems.length > 0 ? upNextItems : schedule.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Clean 7-Day Week Strip */}
      <div className="grid grid-cols-7 gap-2 max-w-lg" aria-label="This week">
        {weekDays.map((day) => (
          <div key={day.key} className="flex flex-col items-center gap-1.5">
            <span className="text-[11px] font-medium text-[#7C7577] dark:text-[#9D9598]">{day.weekday}</span>
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold tabular-nums transition-colors ${
                day.isToday
                  ? 'bg-[#F6F2F1] dark:bg-[#2B2427] text-[#1C191A] dark:text-[#F4EFF0] ring-2 ring-[#966973] dark:ring-[#B6848E]'
                  : 'bg-[#F6F3F2] dark:bg-[#211E20] text-[#2A2627] dark:text-[#D5CED0]'
              }`}
            >
              {day.dayNum}
            </div>
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                day.isToday ? 'ring-1.5 ring-[#4A4345] dark:ring-[#C5939D] bg-transparent' : 'bg-transparent'
              }`}
              aria-hidden="true"
            />
          </div>
        ))}
      </div>

      {/* Top 2-Column Overview Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Daily Spiritual Progress Card (Warm Alabaster Sand Surface) */}
        <div className="lg:col-span-7 rounded-3xl bg-[#F7F3EA] dark:bg-[#231F1D] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A7162] dark:text-[#B4AA99]">
                Today&apos;s Sanctuary
              </p>
              <h2 className="text-2xl font-bold text-[#1C191A] dark:text-[#F4EFF0] leading-tight text-balance">
                Keep your heart anchored in remembrance
              </h2>
            </div>
            <div className="shrink-0 text-right tabular-nums">
              <span className="text-3xl font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">{completionPct}%</span>
              <p className="text-[11px] font-medium text-[#7A7162] dark:text-[#B4AA99]">scheduled done</p>
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-white/90 dark:bg-[#332E2B] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#8E6069] dark:bg-[#B47D88] transition-all duration-300"
              style={{ width: `${Math.max(8, completionPct)}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
            <div className="flex items-center gap-3 text-xs font-semibold text-[#5E574C] dark:text-[#C5BDB0] tabular-nums">
              <span>
                {completedCount}/{totalScheduled} athkar done
              </span>
              <span aria-hidden="true">·</span>
              <span>{todayBeadsTotal} beads today</span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('tasbih')}
              className="btn-pastel-rose min-h-[40px] rounded-full px-5 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>Open Digital Tasbih</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Cycle & Stay Connected Summary Card (Cool Mist Surface) */}
        <div className="lg:col-span-5 rounded-3xl bg-[#F3F5F8] dark:bg-[#1C2026] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6D737C] dark:text-[#98A1AE]">
                Cycle &amp; Worship
              </p>
              <h3 className="text-lg font-bold text-[#1C191A] dark:text-[#F4EFF0]">
                {cycle.isCurrentlyOnPeriod
                  ? 'Cycle Mode · Reflection & Dua'
                  : 'State of Taharah'}
              </h3>
              <p className="text-xs text-[#646971] dark:text-[#A5ADB8] leading-relaxed">
                {cycle.isCurrentlyOnPeriod
                  ? 'Stay connected around prayer times with adhkar, personal duas, and authentic guidance.'
                  : 'Track your cycle comfortably and keep your daily adhkar rhythm steady.'}
              </p>
            </div>
            <ModuleIllustration type="crescent" size={44} className="shrink-0" />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('cycle')}
              className="min-h-[38px] rounded-full bg-white dark:bg-[#2A3038] px-4 text-xs font-bold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAECEF] dark:hover:bg-[#353C46] transition-colors cursor-pointer"
            >
              Open Tracker
            </button>
          </div>
        </div>
      </div>

      {/* Up Next on Today's Schedule (Preserving Bright Pastel Module Colors!) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xl font-bold text-[#1C191A] dark:text-[#F4EFF0] tracking-tight">Up Next in Your Day</h3>
            <p className="text-xs text-[#736D6F] dark:text-[#A49C9F] mt-0.5">
              Tap any module to read its hadith reward and begin counting
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('schedule')}
            className="min-h-[34px] rounded-full bg-[#F3F0EE] dark:bg-[#272325] px-4 text-xs font-semibold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#E9E4E2] dark:hover:bg-[#332E30] transition-colors cursor-pointer whitespace-nowrap"
          >
            See all
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {displayItems.map((item) => {
            const mod = modules.find((m) => m.id === item.moduleId);
            if (!mod) return null;
            const style = THEME_STYLES[mod.theme];
            const slotInfo = PRAYER_TIMES.find((p) => p.id === item.prayerSlot);

            return (
              <button
                key={item.instanceId}
                type="button"
                onClick={() => onOpenModule(mod, item)}
                className={`group text-left rounded-3xl p-4 border ${style.card} ${style.border} hover:shadow-md active:scale-[0.985] transition-all flex flex-col justify-between min-h-[150px] cursor-pointer`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/85 dark:bg-black/30 px-2.5 py-1 text-[11px] font-bold text-[#3C3538] dark:text-[#EFE9EB]">
                    <Clock className="h-3 w-3" />
                    <span>Around {slotInfo?.label}</span>
                  </span>
                  <ModuleIllustration type={mod.illustration} size={44} />
                </div>

                <div className="mt-3 space-y-2">
                  <h4 className="text-base font-extrabold text-[#1C191A] dark:text-[#F6F1F2] leading-snug">
                    {mod.title}
                  </h4>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#524A4E] dark:text-[#D4CCD0] truncate">
                      {mod.shortSubtitle}
                    </span>
                    {item.completedToday ? (
                      <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white/90 dark:bg-black/35 px-2.5 py-1 text-[11px] font-bold text-[#3B2E12] dark:text-[#F6F1F2]">
                        Done <Check className="h-3 w-3" />
                      </span>
                    ) : (
                      <span className="shrink-0 flex h-8 w-8 items-center justify-center rounded-full bg-[#1C191A] dark:bg-[#F4EFF0] text-white dark:text-[#141213] group-hover:bg-[#8B5D66] dark:group-hover:bg-[#D4A0AB] transition-colors">
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Summarized Openable Learnings Card */}
      <section className="rounded-3xl bg-[#F6F2F6] dark:bg-[#201C22] border border-[#EBE3EC] dark:border-[#322B35] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#7A6274] dark:text-[#C5A5BE]">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Quick Guide · Taahirah Health &amp; Haydh Handbook</span>
            </div>
            <h3 className="text-lg font-extrabold text-[#1C191A] dark:text-[#F4EFF0] tracking-tight">
              Cycle &amp; Worship Essentials
            </h3>
            <p className="text-xs font-medium text-[#6B5F68] dark:text-[#B4A7B2]">
              This info follows the Hanafi madhhab.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenQuickGuide}
            className="min-h-[40px] self-start sm:self-center rounded-full bg-[#1C191A] dark:bg-[#F4EFF0] px-4 text-xs font-bold text-white dark:text-[#141213] hover:bg-[#3A3236] dark:hover:bg-[#E2DBDE] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span>Open &amp; read</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
          <div className="rounded-2xl bg-white/90 dark:bg-[#29242C] p-3.5 space-y-1">
            <p className="font-bold text-[#1C191A] dark:text-[#F4EFF0]">What pauses</p>
            <p className="text-[#5A535C] dark:text-[#BDB4C2] leading-relaxed">
              Ṣalāh, fasting, and Qurʾān recitation pause during ḥayḍ; dhikr and short duʿāʾ verses stay open.
            </p>
          </div>
          <div className="rounded-2xl bg-white/90 dark:bg-[#29242C] p-3.5 space-y-1">
            <p className="font-bold text-[#1C191A] dark:text-[#F4EFF0]">Normal bleeding range</p>
            <p className="text-[#5A535C] dark:text-[#BDB4C2] leading-relaxed">
              3–10 full days (72–240h) for ḥayḍ, with at least 15 days of purity between two periods.
            </p>
          </div>
          <div className="rounded-2xl bg-white/90 dark:bg-[#29242C] p-3.5 space-y-1">
            <p className="font-bold text-[#1C191A] dark:text-[#F4EFF0]">Ghusl</p>
            <p className="text-[#5A535C] dark:text-[#BDB4C2] leading-relaxed">
              3 farḍ steps (mouth, nose, whole body) plus a step-by-step checklist.
            </p>
          </div>
        </div>
      </section>

      {/* Blessed Dua Time Spotlight + Quick Add Custom Dua */}
      <section className="rounded-3xl bg-[#F6F3F2] dark:bg-[#1E1B1D] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#7A6368] dark:text-[#C59AA3]">
            <Sparkles className="h-3.5 w-3.5 text-[#8E6069] dark:text-[#C5939D]" />
            <span>Blessed Time for Dua · {spotlightDuaTime.bestWindow}</span>
          </div>
          <h3 className="text-base font-bold text-[#1C191A] dark:text-[#F4EFF0]">{spotlightDuaTime.title}</h3>
          <p className="text-xs sm:text-sm text-[#575153] dark:text-[#BCB4B7] leading-relaxed">
            {spotlightDuaTime.hadith}
          </p>
          <p className="text-[11px] font-semibold text-[#847C7F] dark:text-[#968E91]">— {spotlightDuaTime.source}</p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap md:flex-col gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAddModal}
            className="min-h-[40px] rounded-full bg-[#8B5D66] px-4 text-xs font-bold text-white hover:bg-[#7A4F58] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Custom Dua</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="min-h-[38px] rounded-full bg-white dark:bg-[#2B2628] px-4 text-xs font-semibold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#ECE8E6] dark:hover:bg-[#363033] transition-colors cursor-pointer whitespace-nowrap"
          >
            See All 8 Times
          </button>
        </div>
      </section>
    </div>
  );
}
