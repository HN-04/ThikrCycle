import React, { useState } from 'react';
import { ArrowRight, Bookmark, Check, GripVertical, Lightbulb, MapPin, Plus, Trash2 } from 'lucide-react';
import { AthkarModule, PrayerSlot, PrayerTimeInfo, ScheduledItem } from '../types/app';
import { HOURS_24, THEME_STYLES, formatHourLabel } from '../data/adhkarData';
import { ModuleIllustration } from './PastelIcons';

interface ScheduleViewProps {
  schedule: ScheduledItem[];
  modules: AthkarModule[];
  prayerTimes: PrayerTimeInfo[];
  locationLabel: string;
  onOpenLocationModal: () => void;
  scheduleMode: 'salah' | '24h';
  onChangeMode: (mode: 'salah' | '24h') => void;
  isOnPeriod: boolean;
  onOpenModule: (module: AthkarModule, item: ScheduledItem) => void;
  onOpenAddModal: (slot?: PrayerSlot) => void;
  onMoveItem: (instanceId: string, newPrayerSlot: PrayerSlot, newHourSlot: number) => void;
  onRemoveItem: (instanceId: string) => void;
}

export function ScheduleView({
  schedule,
  modules,
  prayerTimes,
  locationLabel,
  onOpenLocationModal,
  scheduleMode,
  onChangeMode,
  isOnPeriod,
  onOpenModule,
  onOpenAddModal,
  onMoveItem,
  onRemoveItem,
}: ScheduleViewProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);
  const [dismissedTip, setDismissedTip] = useState(false);

  const dayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  // Detect if any morning/evening recommended dhikr is scheduled outside its optimal window
  const tipCandidate = !dismissedTip
    ? schedule.find((item) => {
        const mod = modules.find((m) => m.id === item.moduleId);
        return mod && mod.recommendedTimeNote && !mod.recommendedSlots.includes(item.prayerSlot);
      })
    : undefined;

  const tipModule = tipCandidate ? modules.find((m) => m.id === tipCandidate.moduleId) : undefined;
  const tipTargetSlot = tipModule?.recommendedSlots[0] ?? 'fajr';
  const tipTargetInfo = prayerTimes.find((p) => p.id === tipTargetSlot);

  const handleDropOnPrayer = (slot: PrayerSlot) => {
    if (!draggingId) return;
    const prayerInfo = prayerTimes.find((p) => p.id === slot);
    onMoveItem(draggingId, slot, prayerInfo?.defaultHour ?? 5);
    setDraggingId(null);
    setDragOverKey(null);
  };

  const handleDropOnHour = (hour: number) => {
    if (!draggingId) return;
    // Map hour back to nearest prayer slot
    let nearest: PrayerSlot = 'fajr';
    if (hour >= 19) nearest = 'isha';
    else if (hour >= 17) nearest = 'maghrib';
    else if (hour >= 15) nearest = 'asr';
    else if (hour >= 11) nearest = 'dhuhr';
    onMoveItem(draggingId, nearest, hour);
    setDraggingId(null);
    setDragOverKey(null);
  };

  const renderModuleCard = (item: ScheduledItem) => {
    const mod = modules.find((m) => m.id === item.moduleId);
    if (!mod) return null;
    const style = THEME_STYLES[mod.theme];

    return (
      <div
        key={item.instanceId}
        draggable
        onDragStart={(e) => {
          setDraggingId(item.instanceId);
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', item.instanceId);
        }}
        onDragEnd={() => {
          setDraggingId(null);
          setDragOverKey(null);
        }}
        onClick={() => onOpenModule(mod, item)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenModule(mod, item);
          }
        }}
        className={`group relative rounded-3xl p-4 border ${style.card} ${style.border} transition-all cursor-pointer hover:shadow-md active:scale-[0.985] flex flex-col justify-between min-h-[146px] ${
          draggingId === item.instanceId ? 'opacity-55 scale-[0.97]' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/85 dark:bg-black/30 text-[#1C191A] dark:text-[#F4EFF0]"
              title="Drag to move to another time"
            >
              <Bookmark className="h-4 w-4" />
            </span>
            <span
              className="hidden sm:inline-flex h-7 w-7 items-center justify-center rounded-full text-[#6E686A] dark:text-[#D4CCD0] opacity-0 group-hover:opacity-100 transition-opacity cursor-grab"
              aria-hidden="true"
            >
              <GripVertical className="h-4 w-4" />
            </span>
          </div>

          <div className="flex items-start gap-1">
            <ModuleIllustration type={mod.illustration} size={44} />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemoveItem(item.instanceId);
              }}
              className="opacity-0 group-hover:opacity-100 focus:opacity-100 flex h-7 w-7 items-center justify-center rounded-full bg-white/85 dark:bg-black/35 text-[#736D6F] dark:text-[#D4CCD0] hover:text-[#9E4558] dark:hover:text-[#F48FA5] transition-opacity cursor-pointer"
              aria-label={`Remove ${mod.title} from schedule`}
              title="Remove from schedule"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-2.5 space-y-2">
          <h4 className="text-[15px] font-extrabold text-[#1C191A] dark:text-[#F6F1F2] leading-snug line-clamp-2">
            {mod.title}
          </h4>

          <div className="flex items-end justify-between gap-2">
            <span className="inline-block max-w-[65%] truncate rounded-xl bg-white/80 dark:bg-black/30 px-2.5 py-1 text-[11px] font-medium text-[#524C4E] dark:text-[#E2DBDE]">
              {mod.shortSubtitle}
            </span>

            {item.completedToday ? (
              <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white/95 dark:bg-black/35 px-2.5 py-1 text-xs font-bold text-[#1C191A] dark:text-[#F6F1F2]">
                <span>Done</span>
                <Check className="h-3.5 w-3.5 stroke-[2.5] text-[#8B5D66] dark:text-[#E2A8B4]" />
              </span>
            ) : (
              <span className="shrink-0 flex h-8 w-8 items-center justify-center rounded-full bg-[#1C191A] dark:bg-[#F4EFF0] text-white dark:text-[#141213] group-hover:bg-[#8B5D66] dark:group-hover:bg-[#D4A0AB] transition-colors">
                <ArrowRight className="h-4 w-4" />
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Mode Toggle: Salah | 24 Hour */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="grid grid-cols-2 rounded-full bg-[#F3F0EE] dark:bg-[#242022] p-1 w-full sm:max-w-[320px]">
          <button
            type="button"
            onClick={() => onChangeMode('salah')}
            className={`min-h-[40px] rounded-full text-sm font-bold transition-all cursor-pointer ${
              scheduleMode === 'salah'
                ? 'bg-[#1C191A] text-white dark:bg-[#F4EFF0] dark:text-[#141213] shadow-xs'
                : 'text-[#6E686A] dark:text-[#A49C9F] hover:text-[#1C191A] dark:hover:text-[#F4EFF0]'
            }`}
          >
            Salah
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('24h')}
            className={`min-h-[40px] rounded-full text-sm font-bold transition-all cursor-pointer ${
              scheduleMode === '24h'
                ? 'bg-[#1C191A] text-white dark:bg-[#F4EFF0] dark:text-[#141213] shadow-xs'
                : 'text-[#6E686A] dark:text-[#A49C9F] hover:text-[#1C191A] dark:hover:text-[#F4EFF0]'
            }`}
          >
            24 Hour
          </button>
        </div>

        <p className="text-xs text-[#736D6F] dark:text-[#9D9598]">
          Drag any card onto another time window to reschedule, or tap to begin.
        </p>
      </div>

      {/* Cycle Mode Banner (shown when on period) */}
      {isOnPeriod && (
        <div className="rounded-3xl bg-[#F7F3EA] dark:bg-[#231F1D] px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <ModuleIllustration type="crescent" size={44} className="shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0]">
                Cycle Mode <span aria-hidden="true">·</span>{' '}
                <span className="font-medium text-[#6E686A] dark:text-[#B4AA99]">Reflection &amp; dua active</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#1C191A] dark:text-[#F4EFF0]">
            Today&apos;s Schedule
          </h2>
          <p className="text-sm font-medium text-[#736D6F] dark:text-[#A49C9F] mt-0.5">{dayName}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenLocationModal}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#F3F0EE] dark:bg-[#272325] px-3.5 text-xs font-semibold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#332E30] transition-colors cursor-pointer whitespace-nowrap"
          >
            <MapPin className="h-3.5 w-3.5 text-[#585255] dark:text-[#B6AEB1]" />
            <span>{locationLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenAddModal('fajr')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#F3F0EE] dark:bg-[#272325] px-4 text-xs font-bold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#332E30] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 text-[#8B5D66] dark:text-[#C5939D]" />
            <span>Add Module</span>
          </button>
        </div>
      </div>

      {/* Schedule Content */}
      {schedule.length === 0 ? (
        <div className="rounded-3xl bg-[#F6F3F2] dark:bg-[#1E1B1D] p-8 text-center space-y-2">
          <p className="text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0]">Your schedule is clear</p>
          <p className="text-xs text-[#6E686A] dark:text-[#A49C9F]">
            Add an athkar or personal dua below and its time window will appear here.
          </p>
        </div>
      ) : scheduleMode === 'salah' ? (
        <div className="space-y-6">
          {prayerTimes.filter(
            (slot) =>
              draggingId !== null || schedule.some((item) => item.prayerSlot === slot.id)
          ).map((slot) => {
            const slotItems = schedule.filter((item) => item.prayerSlot === slot.id);
            const isDropActive = dragOverKey === slot.id;

            return (
              <section
                key={slot.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverKey(slot.id);
                }}
                onDragLeave={() => {
                  if (dragOverKey === slot.id) setDragOverKey(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnPrayer(slot.id);
                }}
                className={`rounded-3xl transition-colors ${
                  isDropActive ? 'bg-[#F6F3F2] dark:bg-[#231E21] ring-2 ring-[#966973]/50 p-3 -mx-3' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">{slot.label}</h3>
                    {slotItems.length > 0 && (
                      <span className="text-xs text-[#736D6F] dark:text-[#9D9598]">
                        · {slotItems.length} {slotItems.length === 1 ? 'module' : 'modules'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-semibold text-[#6E686A] dark:text-[#A49C9F] tabular-nums">
                      {slot.timeLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenAddModal(slot.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F3F0EE] dark:bg-[#272325] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#332E30] transition-colors cursor-pointer"
                      aria-label={`Add module around ${slot.label}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {slotItems.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {slotItems.map(renderModuleCard)}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-[#D6CBCF] dark:border-[#3E373A] bg-[#F6F3F2] dark:bg-[#1E1B1D] px-4 py-3 text-xs font-semibold text-[#6E686A] dark:text-[#A49C9F]">
                    Drop here to schedule around {slot.label}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        /* 24 Hour Breakdown — only displays populated hours (extra drop targets appear while dragging) */
        <div className="space-y-5">
          {draggingId && (
            <div className="rounded-2xl border border-dashed border-[#D6CBCF] dark:border-[#3E373A] bg-[#F6F3F2] dark:bg-[#1E1B1D] p-3 space-y-2">
              <p className="text-xs font-bold text-[#1C191A] dark:text-[#F4EFF0]">
                Drop onto any hour to reschedule:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {HOURS_24.map((hour) => {
                  const dropKey = `hour-${hour}`;
                  const active = dragOverKey === dropKey;
                  return (
                    <div
                      key={hour}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverKey(dropKey);
                      }}
                      onDragLeave={() => {
                        if (dragOverKey === dropKey) setDragOverKey(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDropOnHour(hour);
                      }}
                      className={`rounded-full px-2.5 py-1.5 text-[11px] font-bold tabular-nums transition-colors ${
                        active
                          ? 'bg-[#8B5D66] text-white'
                          : 'bg-white dark:bg-[#2A2527] text-[#524C4E] dark:text-[#D5CED0]'
                      }`}
                    >
                      {formatHourLabel(hour)}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {HOURS_24.filter((hour) => schedule.some((item) => item.hourSlot === hour)).map(
            (hour) => {
              const hourItems = schedule.filter((item) => item.hourSlot === hour);
              const dropKey = `hour-${hour}`;
              const isDropActive = dragOverKey === dropKey;

              return (
                <section
                  key={hour}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverKey(dropKey);
                  }}
                  onDragLeave={() => {
                    if (dragOverKey === dropKey) setDragOverKey(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropOnHour(hour);
                  }}
                  className={`rounded-3xl transition-colors ${
                    isDropActive ? 'bg-[#F6F3F2] dark:bg-[#231E21] ring-2 ring-[#966973]/50 p-3 -mx-3' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0] tabular-nums">
                        {formatHourLabel(hour)}
                      </h3>
                      <span className="text-xs text-[#736D6F] dark:text-[#9D9598]">
                        · {hourItems.length} {hourItems.length === 1 ? 'module' : 'modules'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {hourItems.map(renderModuleCard)}
                  </div>
                </section>
              );
            }
          )}
        </div>
      )}

      {/* Add Module Inline Button */}
      <div className="pt-1 space-y-3">
        <p className="text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0]">Add module</p>
        <button
          type="button"
          onClick={() => onOpenAddModal('fajr')}
          className="w-full min-h-[52px] rounded-3xl bg-[#F6F3F2] dark:bg-[#1E1B1D] px-4 flex items-center gap-3 text-sm font-semibold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EFEAE8] dark:hover:bg-[#292427] transition-colors cursor-pointer"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white dark:bg-[#2C2729] text-[#8B5D66] dark:text-[#C5939D]">
            <Plus className="h-4 w-4" />
          </span>
          <span>Add Athkar or Custom Dua</span>
        </button>

        {/* Contextual Morning/Evening Smart Tip Banner */}
        {tipCandidate && tipModule && tipTargetInfo && (
          <div className="rounded-3xl bg-[#F7F3EA] dark:bg-[#231F1D] p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <Lightbulb className="h-4 w-4 shrink-0 text-[#B88B3B] dark:text-[#DEB05A] mt-0.5" />
              <p className="text-sm text-[#1C191A] dark:text-[#F4EFF0] leading-snug">
                <strong className="font-extrabold">Tip:</strong> {tipModule.title} is best around{' '}
                {tipTargetInfo.label}!
              </p>
            </div>
            <div className="flex items-center gap-3 pl-6">
              <button
                type="button"
                onClick={() =>
                  onMoveItem(
                    tipCandidate.instanceId,
                    tipTargetSlot,
                    tipTargetInfo.defaultHour
                  )
                }
                className="min-h-[36px] rounded-full bg-white dark:bg-[#312C29] px-4 text-xs font-bold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EFECE8] dark:hover:bg-[#3D3733] transition-colors cursor-pointer"
              >
                Move to {tipTargetInfo.label}
              </button>
              <button
                type="button"
                onClick={() => setDismissedTip(true)}
                className="min-h-[36px] px-2 text-xs font-semibold text-[#6E686A] dark:text-[#A8A09B] hover:text-[#1C191A] dark:hover:text-[#F4EFF0] cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
