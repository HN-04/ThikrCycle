import React, { useState } from 'react';
import { ArrowRight, Bookmark, Clock, Heart, Sparkles, X } from 'lucide-react';
import { motion } from 'motion/react';
import { AthkarModule, PrayerSlot, PrayerTimeInfo } from '../types/app';
import {
  BLESSED_DUA_TIMES,
  HOURS_24,
  THEME_STYLES,
  formatHourLabel,
  isMorningAndEveningAthkar,
} from '../data/adhkarData';
import { ModuleIllustration } from './PastelIcons';

interface AddModuleModalProps {
  modules: AthkarModule[];
  prayerTimes: PrayerTimeInfo[];
  scheduledItems?: Array<{ moduleId: string; prayerSlot: PrayerSlot }>;
  initialTab?: 'library' | 'dua';
  initialSlot?: PrayerSlot;
  libraryOnly?: boolean;
  scheduleMode: 'salah' | '24h';
  onClose: () => void;
  onScheduleAthkar: (module: AthkarModule, slot: PrayerSlot, hourSlot: number) => void;
  onScheduleAthkarSlots?: (
    module: AthkarModule,
    slots: Array<{ slot: PrayerSlot; hourSlot: number }>
  ) => void;
  onCreateCustomDua: (
    dua: AthkarModule,
    slot: PrayerSlot,
    hourSlot: number,
    favorite: boolean,
    scheduleAlso: boolean
  ) => void;
}

interface PendingRecommendation {
  kind: 'athkar' | 'dua';
  title?: string;
  module: AthkarModule;
  chosenSlot: PrayerSlot;
  recommendedSlot: PrayerSlot;
  recommendedSlots?: PrayerSlot[];
  hourSlot: number;
  message: string;
  favorite?: boolean;
}

export function AddModuleModal({
  modules,
  prayerTimes,
  scheduledItems = [],
  initialTab = 'library',
  initialSlot = 'fajr',
  libraryOnly = false,
  scheduleMode,
  onClose,
  onScheduleAthkar,
  onScheduleAthkarSlots,
  onCreateCustomDua,
}: AddModuleModalProps) {
  const [tab, setTab] = useState<'library' | 'dua'>(libraryOnly ? 'dua' : initialTab);
  const [selectedSlot, setSelectedSlot] = useState<PrayerSlot>(initialSlot);
  const [selectedHour, setSelectedHour] = useState<number>(
    prayerTimes.find((p) => p.id === initialSlot)?.defaultHour ?? 5
  );

  // Custom Dua form
  const [duaTitle, setDuaTitle] = useState('');
  const [duaBody, setDuaBody] = useState('');
  const [duaFavorite, setDuaFavorite] = useState(false);

  // Smart morning/evening or blessed dua time recommendation popup
  const [recommendation, setRecommendation] = useState<PendingRecommendation | null>(null);

  const handleSlotChange = (slot: PrayerSlot) => {
    setSelectedSlot(slot);
    const info = prayerTimes.find((p) => p.id === slot);
    if (info) setSelectedHour(info.defaultHour);
  };

  const handlePickAthkar = (mod: AthkarModule) => {
    // If the hadith recommends reciting in both the morning and evening, suggest adding for both Fajr & Maghrib
    if (isMorningAndEveningAthkar(mod)) {
      const alreadyAtFajr = scheduledItems.some(
        (item) => item.moduleId === mod.id && item.prayerSlot === 'fajr'
      );
      const alreadyAtMaghrib = scheduledItems.some(
        (item) => item.moduleId === mod.id && item.prayerSlot === 'maghrib'
      );

      if (!alreadyAtFajr || !alreadyAtMaghrib) {
        setRecommendation({
          kind: 'athkar',
          title: 'Morning & Evening Sunnah',
          module: mod,
          chosenSlot: selectedSlot,
          recommendedSlot: 'fajr',
          recommendedSlots: ['fajr', 'maghrib'],
          hourSlot: selectedHour,
          message: `The hadith recommends reciting ${mod.title} in both the morning and evening. Would you like to add it for both Fajr & Maghrib?`,
        });
        return;
      }
    }

    // Check if this dhikr has a strong time recommendation that doesn't match the chosen slot
    if (mod.recommendedTimeNote && !mod.recommendedSlots.includes(selectedSlot)) {
      const bestSlot = mod.recommendedSlots[0] || 'fajr';
      setRecommendation({
        kind: 'athkar',
        module: mod,
        chosenSlot: selectedSlot,
        recommendedSlot: bestSlot,
        hourSlot: selectedHour,
        message: mod.recommendedTimeNote,
      });
      return;
    }

    onScheduleAthkar(mod, selectedSlot, selectedHour);
    onClose();
  };

  const handleSubmitDua = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = duaTitle.trim();
    const trimmedBody = duaBody.trim();
    if (!trimmedTitle || !trimmedBody) return;

    const newDua: AthkarModule = {
      id: `custom-dua-${Date.now()}`,
      title: trimmedTitle,
      shortSubtitle: trimmedBody.slice(0, 40) + (trimmedBody.length > 40 ? '...' : ''),
      arabic: '',
      transliteration: '',
      translation: trimmedBody,
      personalReflection: trimmedBody,
      targetCount: 1,
      rewardHeadline: 'Personal supplication from the heart',
      hadithText:
        'Anas (RA) narrated that the Messenger of Allah ﷺ said: "A supplication made between the Adhan and the Iqamah is not rejected."',
      hadithSource: 'Abu Dawud #521 & At-Tirmidhi #212',
      categories: ['Dua'],
      recommendedSlots: ['fajr', 'asr', 'isha'],
      theme: 'blush',
      illustration: 'duaHands',
      isCustomDua: true,
    };

    if (libraryOnly) {
      onCreateCustomDua(newDua, selectedSlot, selectedHour, duaFavorite, false);
      onClose();
      return;
    }

    // Recommend a blessed dua time when scheduling a personal dua!
    const dayOfWeek = new Date().getDay(); // 3 = Wednesday, 5 = Friday
    let suggestedSlot: PrayerSlot = 'fajr';
    let tipMessage =
      'Duas are especially answered in the last third of the night (before Fajr) and between Adhan & Iqamah!';

    if (dayOfWeek === 3) {
      suggestedSlot = 'dhuhr';
      tipMessage =
        'Today is Wednesday! Jabir (RA) narrated the Prophet’s ﷺ dua was answered between Dhuhr & Asr on Wednesday. Schedule around Dhuhr?';
    } else if (dayOfWeek === 5) {
      suggestedSlot = 'asr';
      tipMessage =
        'Today is Friday! There is a blessed hour after Asr until Maghrib when duas are answered. Schedule around Asr?';
    } else if (selectedSlot !== 'fajr' && selectedSlot !== 'asr') {
      suggestedSlot = 'fajr';
      tipMessage =
        'Personal duas are especially beloved before Fajr (last third of the night) or around Asr/Adhan windows. Would you like to place it at Fajr?';
    } else {
      // Already in a top blessed slot
      onCreateCustomDua(newDua, selectedSlot, selectedHour, duaFavorite, true);
      onClose();
      return;
    }

    if (suggestedSlot !== selectedSlot) {
      setRecommendation({
        kind: 'dua',
        module: newDua,
        chosenSlot: selectedSlot,
        recommendedSlot: suggestedSlot,
        hourSlot: selectedHour,
        message: tipMessage,
        favorite: duaFavorite,
      });
      return;
    }

    onCreateCustomDua(newDua, selectedSlot, selectedHour, duaFavorite, true);
    onClose();
  };

  const confirmRecommendation = (useRecommended: boolean) => {
    if (!recommendation) return;

    if (
      useRecommended &&
      recommendation.kind === 'athkar' &&
      recommendation.recommendedSlots &&
      recommendation.recommendedSlots.length > 1
    ) {
      const slotEntries = recommendation.recommendedSlots.map((slot) => ({
        slot,
        hourSlot: prayerTimes.find((p) => p.id === slot)?.defaultHour ?? recommendation.hourSlot,
      }));
      if (onScheduleAthkarSlots) {
        onScheduleAthkarSlots(recommendation.module, slotEntries);
      } else {
        for (const entry of slotEntries) {
          onScheduleAthkar(recommendation.module, entry.slot, entry.hourSlot);
        }
      }
      setRecommendation(null);
      onClose();
      return;
    }

    const finalSlot = useRecommended ? recommendation.recommendedSlot : recommendation.chosenSlot;
    const finalHour = useRecommended
      ? prayerTimes.find((p) => p.id === finalSlot)?.defaultHour ?? recommendation.hourSlot
      : recommendation.hourSlot;

    if (recommendation.kind === 'athkar') {
      onScheduleAthkar(recommendation.module, finalSlot, finalHour);
    } else {
      onCreateCustomDua(
        recommendation.module,
        finalSlot,
        finalHour,
        Boolean(recommendation.favorite),
        true
      );
    }
    setRecommendation(null);
    onClose();
  };

  const savedPersonalDuas = modules.filter((m) => m.isCustomDua);
  const standardAthkar = modules.filter((m) => !m.isCustomDua);
  const slotLabel = (slot: PrayerSlot) => prayerTimes.find((p) => p.id === slot)?.label ?? slot;

  const renderLibraryTile = (mod: AthkarModule) => {
    const style = THEME_STYLES[mod.theme];
    return (
      <button
        key={mod.id}
        type="button"
        onClick={() => handlePickAthkar(mod)}
        className={`group text-left rounded-3xl p-3.5 border ${style.card} ${style.border} hover:scale-[1.01] active:scale-[0.98] transition-transform flex flex-col justify-between min-h-[138px] cursor-pointer`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/85 dark:bg-black/30 text-[#1C191A] dark:text-[#F4EFF0]">
            <Bookmark className="h-4 w-4" />
          </span>
          <ModuleIllustration type={mod.illustration} size={40} />
        </div>

        <div className="mt-2.5 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#1C191A] dark:text-[#F6F1F2] leading-snug line-clamp-2">
              {mod.title}
            </p>
            <p className="text-[11px] text-[#524C4E] dark:text-[#D4CCD0] truncate mt-0.5">
              {mod.shortSubtitle}
            </p>
          </div>
          <span className="shrink-0 flex h-8 w-8 items-center justify-center rounded-full bg-[#1C191A] dark:bg-[#F4EFF0] text-white dark:text-[#141213] group-hover:bg-[#8B5D66] dark:group-hover:bg-[#D4A0AB] transition-colors">
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C191A]/40 dark:bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-[2rem] sm:rounded-[2rem] bg-white dark:bg-[#1D1A1C] border border-transparent dark:border-[#2E292B] shadow-2xl"
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="h-1.5 w-11 rounded-full bg-[#DFDADB] dark:bg-[#3A3437]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-4 pb-3">
          <h2 className="text-xl font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
            {libraryOnly ? 'Write Custom Dua' : 'Add Module'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F0EE] dark:bg-[#2A2527] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#353032] transition-colors cursor-pointer"
            aria-label={libraryOnly ? 'Close Write Custom Dua' : 'Close Add Module'}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 pb-6 space-y-5">
          {!libraryOnly && (
            <>
              {/* Segmented Switcher: Athkar Library | Blank Dua */}
              <div className="grid grid-cols-2 gap-1.5 rounded-full bg-[#F3F0EE] dark:bg-[#262224] p-1">
                <button
                  type="button"
                  onClick={() => setTab('library')}
                  className={`min-h-[40px] rounded-full text-sm font-bold transition-all cursor-pointer ${
                    tab === 'library'
                      ? 'bg-[#1C191A] text-white dark:bg-[#F4EFF0] dark:text-[#141213] shadow-xs'
                      : 'text-[#6E686A] dark:text-[#A49C9F] hover:text-[#1C191A] dark:hover:text-[#F4EFF0]'
                  }`}
                >
                  Athkar Library
                </button>
                <button
                  type="button"
                  onClick={() => setTab('dua')}
                  className={`min-h-[40px] rounded-full text-sm font-bold transition-all cursor-pointer ${
                    tab === 'dua'
                      ? 'bg-[#1C191A] text-white dark:bg-[#F4EFF0] dark:text-[#141213] shadow-xs'
                      : 'text-[#6E686A] dark:text-[#A49C9F] hover:text-[#1C191A] dark:hover:text-[#F4EFF0]'
                  }`}
                >
                  Blank Dua
                </button>
              </div>

              {/* Time Slot Picker */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#F4F1F0] dark:bg-[#272325] px-4 py-2 text-sm font-semibold text-[#1C191A] dark:text-[#F4EFF0]">
                  <Clock className="h-4 w-4 text-[#8B5D66] dark:text-[#C5939D]" />
                  <label htmlFor="slot-select" className="text-[#6E686A] dark:text-[#A49C9F] font-medium">
                    Around:
                  </label>
                  <select
                    id="slot-select"
                    value={selectedSlot}
                    onChange={(e) => handleSlotChange(e.target.value as PrayerSlot)}
                    className="bg-transparent font-bold text-[#1C191A] dark:text-[#F4EFF0] focus:outline-none cursor-pointer"
                  >
                    {prayerTimes.map((p) => (
                      <option key={p.id} value={p.id} className="bg-white dark:bg-[#1D1A1C] text-[#1C191A] dark:text-[#F4EFF0]">
                        {p.label} ({p.timeLabel})
                      </option>
                    ))}
                  </select>
                </div>

                {scheduleMode === '24h' && (
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#F4F1F0] dark:bg-[#272325] px-4 py-2 text-sm font-semibold text-[#1C191A] dark:text-[#F4EFF0]">
                    <label htmlFor="hour-select" className="text-[#6E686A] dark:text-[#A49C9F] font-medium">
                      Hour:
                    </label>
                    <select
                      id="hour-select"
                      value={selectedHour}
                      onChange={(e) => setSelectedHour(Number(e.target.value))}
                      className="bg-transparent font-bold text-[#1C191A] dark:text-[#F4EFF0] focus:outline-none cursor-pointer"
                    >
                      {HOURS_24.map((h) => (
                        <option key={h} value={h} className="bg-white dark:bg-[#1D1A1C] text-[#1C191A] dark:text-[#F4EFF0]">
                          {formatHourLabel(h)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'library' ? (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-[#1C191A] dark:text-[#F4EFF0]">
                  Quick Add from Library
                </h3>
                <p className="text-xs text-[#6E686A] dark:text-[#A49C9F]">
                  Tap any saved dua or athkar to add it to your {slotLabel(selectedSlot)} window
                </p>
              </div>

              {savedPersonalDuas.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#8B5D66] dark:text-[#D4A0AB]">
                    Your Saved Duas
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {savedPersonalDuas.map(renderLibraryTile)}
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                {savedPersonalDuas.length > 0 && (
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#736D6F] dark:text-[#9D9598]">
                    Athkar Library
                  </p>
                )}
                <div className="grid grid-cols-2 gap-3">
                  {standardAthkar.map(renderLibraryTile)}
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitDua} className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-[#1C191A] dark:text-[#F4EFF0]">Create Custom Dua</h3>
                <p className="text-xs text-[#6E686A] dark:text-[#A49C9F]">
                  {libraryOnly
                    ? 'Save a personal supplication under Dua in your Library'
                    : 'Write a personal supplication to schedule today and save to your Library'}
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="dua-title" className="block text-xs font-bold text-[#524C4E] dark:text-[#C5BDBF]">
                  Dua Title
                </label>
                <div className="relative flex items-center">
                  <input
                    id="dua-title"
                    type="text"
                    required
                    value={duaTitle}
                    onChange={(e) => setDuaTitle(e.target.value)}
                    placeholder="e.g., Guidance & Peace"
                    className="w-full min-h-[46px] rounded-2xl bg-[#F4F1F0] dark:bg-[#272325] px-4 pr-12 text-sm text-[#1C191A] dark:text-[#F4EFF0] placeholder:text-[#8C8587] dark:placeholder:text-[#8D8588] focus:bg-white dark:focus:bg-[#2F2A2C] focus:ring-2 focus:ring-[#966973]/40 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setDuaFavorite((v) => !v)}
                    className="absolute right-2 flex h-9 w-9 items-center justify-center rounded-full hover:bg-white dark:hover:bg-[#353032] cursor-pointer"
                    aria-label="Favorite this custom dua"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        duaFavorite ? 'fill-[#A8586B] text-[#A8586B] dark:fill-[#D47A90] dark:text-[#D47A90]' : 'text-[#8C8587] dark:text-[#9D9598]'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="dua-body" className="block text-xs font-bold text-[#524C4E] dark:text-[#C5BDBF]">
                  Your Dua
                </label>
                <textarea
                  id="dua-body"
                  required
                  rows={4}
                  value={duaBody}
                  onChange={(e) => setDuaBody(e.target.value)}
                  placeholder="Write your personal dua or reflection here..."
                  className="w-full rounded-2xl bg-[#F4F1F0] dark:bg-[#272325] p-4 text-sm text-[#1C191A] dark:text-[#F4EFF0] placeholder:text-[#8C8587] dark:placeholder:text-[#8D8588] focus:bg-white dark:focus:bg-[#2F2A2C] focus:ring-2 focus:ring-[#966973]/40 focus:outline-none resize-none transition-all"
                />
              </div>

              {!libraryOnly && (
                /* Quick Blessed Dua Time Hint */
                <div className="rounded-2xl bg-[#F7F3EA] dark:bg-[#26211E] p-3.5 text-xs text-[#524C4E] dark:text-[#C5BDB0] leading-relaxed">
                  <strong className="font-bold text-[#1C191A] dark:text-[#F4EFF0]">Blessed Dua Times:</strong>{' '}
                  {BLESSED_DUA_TIMES.slice(0, 4)
                    .map((b) => b.title)
                    .join(' · ')}
                </div>
              )}

              <button
                type="submit"
                className="btn-pastel-rose w-full min-h-[52px] rounded-full text-white font-bold text-base cursor-pointer"
              >
                {libraryOnly ? 'Save to Dua Library' : 'Add to Schedule & Library'}
              </button>
            </form>
          )}
        </div>

        {/* Smart Morning/Evening & Blessed Dua Time Recommendation Popup */}
        {recommendation && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-[#1C191A]/40 dark:bg-black/65 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#211E20] border border-transparent dark:border-[#342E30] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F7F3EA] dark:bg-[#2D2722] text-[#B88B3B] dark:text-[#DEB05A]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                    {recommendation.title ?? 'Recommended Time Tip'}
                  </h4>
                  <p className="text-sm text-[#6E686A] dark:text-[#B4ACB0] leading-relaxed">
                    {recommendation.message}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => confirmRecommendation(true)}
                  className="btn-pastel-rose w-full min-h-[46px] rounded-full text-white font-bold text-sm cursor-pointer"
                >
                  {recommendation.recommendedSlots && recommendation.recommendedSlots.length > 1
                    ? `Add for both ${recommendation.recommendedSlots.map(slotLabel).join(' & ')}`
                    : `Schedule around ${slotLabel(recommendation.recommendedSlot)}`}
                </button>
                <button
                  type="button"
                  onClick={() => confirmRecommendation(false)}
                  className="w-full min-h-[44px] rounded-full bg-[#F3F0EE] dark:bg-[#2C2729] text-sm font-semibold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#383235] transition-colors cursor-pointer"
                >
                  {recommendation.recommendedSlots && recommendation.recommendedSlots.length > 1
                    ? `Only around ${slotLabel(recommendation.chosenSlot)}`
                    : `Keep around ${slotLabel(recommendation.chosenSlot)}`}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
