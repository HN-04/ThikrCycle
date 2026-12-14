import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AthkarModule, PrayerLocationConfig, PrayerSlot } from '../types/app';
import { INITIAL_ATHKAR, THEME_STYLES } from '../data/adhkarData';
import {
  AvatarIllustration,
  AvatarVariant,
  ModuleIllustration,
  SKIN_TONES,
  SkinTone,
} from './PastelIcons';

export type { AvatarVariant, SkinTone };

export interface OnboardingResult {
  userName: string;
  avatar: AvatarVariant;
  skinTone: SkinTone;
  scheduleMode: 'salah' | '24h';
  prayerConfig: PrayerLocationConfig;
  selectedModuleIds: string[];
  isOnPeriod: boolean;
  remindersEnabled: boolean;
}

interface OnboardingFlowProps {
  initialName?: string;
  initialAvatar?: AvatarVariant;
  initialSkinTone?: SkinTone;
  initialPrayerConfig: PrayerLocationConfig;
  isPreview?: boolean;
  onComplete: (result: OnboardingResult) => void;
  onCancelPreview?: () => void;
}

const AVATARS: Array<{ id: AvatarVariant; label: string }> = [
  { id: 'sana', label: 'Rose' },
  { id: 'layla', label: 'Lavender' },
  { id: 'amina', label: 'Mint' },
  { id: 'noor', label: 'Peach' },
];

export const STARTER_ATHKAR_SLOTS: Record<string, PrayerSlot[]> = {
  'sayyid-al-istighfar': ['fajr', 'maghrib'],
  'palm-trees-paradise': ['dhuhr'],
  'treasure-of-paradise': ['asr'],
  'ayatul-kursi': ['isha'],
  'four-words-heavy-weight': ['fajr'],
  'five-comprehensive-words': ['asr'],
  'morning-athkar-sea-foam': ['fajr', 'maghrib'],
  'protection-four-evils': ['isha'],
};

const SLOT_LABELS: Record<PrayerSlot, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

const STARTER_IDS = [
  'sayyid-al-istighfar',
  'palm-trees-paradise',
  'treasure-of-paradise',
  'ayatul-kursi',
  'four-words-heavy-weight',
  'five-comprehensive-words',
  'morning-athkar-sea-foam',
  'protection-four-evils',
];

function format24To12Short(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function OnboardingFlow({
  initialName = '',
  initialAvatar = 'sana',
  initialSkinTone = 'medium',
  initialPrayerConfig,
  isPreview = false,
  onComplete,
  onCancelPreview,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const [name, setName] = useState(initialName);
  const [avatar, setAvatar] = useState<AvatarVariant>(initialAvatar);
  const [skinTone, setSkinTone] = useState<SkinTone>(initialSkinTone);
  const [scheduleMode, setScheduleMode] = useState<'salah' | '24h'>('salah');

  const [city, setCity] = useState(initialPrayerConfig.city);
  const [country, setCountry] = useState(initialPrayerConfig.country || 'USA');
  const [prayerConfig, setPrayerConfig] = useState<PrayerLocationConfig>(initialPrayerConfig);
  const [locLoading, setLocLoading] = useState(false);
  const [locStatus, setLocStatus] = useState<string | null>(null);
  const [locError, setLocError] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([
    'sayyid-al-istighfar',
    'palm-trees-paradise',
    'treasure-of-paradise',
    'ayatul-kursi',
  ]);

  const [isOnPeriod, setIsOnPeriod] = useState(false);
  const [remindersEnabled, setRemindersEnabled] = useState(true);

  const starterModules: AthkarModule[] = STARTER_IDS.map((id) =>
    INITIAL_ATHKAR.find((m) => m.id === id)
  ).filter(Boolean) as AthkarModule[];

  const toggleModule = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleFetchCity = async () => {
    const c = city.trim();
    if (!c) {
      setLocError('Enter a city name first.');
      return;
    }
    setLocLoading(true);
    setLocError(null);
    setLocStatus(null);
    try {
      const params = new URLSearchParams({
        city: c,
        country: country.trim() || 'USA',
        method: String(prayerConfig.method || 2),
      });
      const res = await fetch(`/api/prayer-times?${params.toString()}`);
      const data = (await res.json()) as { times?: Record<PrayerSlot, string>; error?: string };
      if (!res.ok || !data.times) {
        throw new Error(data.error || 'Could not find prayer times for that city.');
      }
      const label = country.trim() ? `${c}, ${country.trim()}` : c;
      setPrayerConfig((prev) => ({
        ...prev,
        city: c,
        country: country.trim() || 'USA',
        locationLabel: label,
        times24: data.times!,
      }));
      setLocStatus(`Synced prayer times for ${label}`);
    } catch (err) {
      setLocError(err instanceof Error ? err.message : 'Unable to look up prayer times.');
    } finally {
      setLocLoading(false);
    }
  };

  const handleFetchGPS = () => {
    if (!navigator.geolocation) {
      setLocError('Location detection is unavailable here — type your city below instead.');
      return;
    }
    setLocLoading(true);
    setLocError(null);
    setLocStatus(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const params = new URLSearchParams({
            lat: String(pos.coords.latitude),
            lng: String(pos.coords.longitude),
            method: String(prayerConfig.method || 2),
          });
          const res = await fetch(`/api/prayer-times?${params.toString()}`);
          const data = (await res.json()) as {
            times?: Record<PrayerSlot, string>;
            timezone?: string;
            error?: string;
          };
          if (!res.ok || !data.times) {
            throw new Error(data.error || 'Could not load prayer times.');
          }
          const tzCity = data.timezone
            ? data.timezone.split('/').pop()?.replace(/_/g, ' ') || 'Current Location'
            : 'Current Location';
          setCity(tzCity);
          setPrayerConfig((prev) => ({
            ...prev,
            city: tzCity,
            locationLabel: tzCity,
            times24: data.times!,
          }));
          setLocStatus(`Synced prayer times for ${tzCity}`);
        } catch (err) {
          setLocError(err instanceof Error ? err.message : 'Unable to fetch times.');
        } finally {
          setLocLoading(false);
        }
      },
      () => {
        setLocLoading(false);
        setLocError('Location permission denied. You can enter your city below instead.');
      },
      { timeout: 10000 }
    );
  };

  const handleFinish = () => {
    onComplete({
      userName: name.trim() || 'Sana',
      avatar,
      skinTone,
      scheduleMode,
      prayerConfig,
      selectedModuleIds: selectedIds.length > 0 ? selectedIds : ['morning-athkar-sea-foam'],
      isOnPeriod,
      remindersEnabled,
    });
  };

  return (
    <div className="min-h-dvh bg-[#FAF9F8] dark:bg-[#141213] text-[#1C191A] dark:text-[#F4EFF0] flex items-center justify-center p-4 sm:p-6 transition-colors">
      <div className="w-full max-w-xl rounded-[2rem] bg-white dark:bg-[#1D1A1C] border border-[#EFECEB] dark:border-[#2E292B] shadow-[0_20px_50px_-15px_rgba(28,25,26,0.08)] dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.55)] overflow-hidden">
        {/* Top Progress Header */}
        <div className="px-6 pt-6 pb-4 border-b border-[#F1EEEC] dark:border-[#2C2729] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F3F0EE] dark:bg-[#2A2527] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#353032] cursor-pointer"
                aria-label="Previous step"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <span className="text-lg font-extrabold tracking-tight text-[#1C191A] dark:text-[#F4EFF0]">ThikrCycle</span>
            )}
          </div>

          {/* 4-Step Progress Dots */}
          <div className="flex items-center gap-1.5" aria-label={`Step ${step} of 4`}>
            {[1, 2, 3, 4].map((num) => (
              <span
                key={num}
                className={`h-2 rounded-full transition-all ${
                  num === step
                    ? 'w-7 bg-[#8E6069] dark:bg-[#B47D88]'
                    : num < step
                      ? 'w-2.5 bg-[#C8AEB4] dark:bg-[#6E535A]'
                      : 'w-2.5 bg-[#EAE5E3] dark:bg-[#342E30]'
                }`}
              />
            ))}
          </div>

          {isPreview && onCancelPreview ? (
            <button
              type="button"
              onClick={onCancelPreview}
              className="text-xs font-bold text-[#736D6F] dark:text-[#A49C9F] hover:text-[#1C191A] dark:hover:text-[#F4EFF0] cursor-pointer"
            >
              Exit Preview
            </button>
          ) : (
            <span className="text-xs font-semibold text-[#736D6F] dark:text-[#A49C9F] tabular-nums">
              {step} / 4
            </span>
          )}
        </div>

        {/* Step Body */}
        <div className="p-6 sm:p-7">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="ob-1"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.18 }}
                className="space-y-6"
              >
                <div className="text-center space-y-2">
                  <div className="flex justify-center">
                    <AvatarIllustration variant={avatar} skinTone={skinTone} size={76} />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C191A] dark:text-[#F4EFF0] tracking-tight text-balance">
                    Assalamu Alaikum
                  </h1>
                  <p className="text-sm text-[#6E686A] dark:text-[#A49C9F] max-w-md mx-auto leading-relaxed">
                    Let&apos;s set up your daily adhkar schedule, digital tasbih, and cycle tracker in under a minute.
                  </p>
                </div>

                {/* Skin Tone Picker */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#524C4E] dark:text-[#C5BDBF] text-center">Skin tone</p>
                  <div className="flex items-center justify-center gap-2.5 flex-wrap">
                    {SKIN_TONES.map((tone) => {
                      const active = skinTone === tone.id;
                      return (
                        <button
                          key={tone.id}
                          type="button"
                          onClick={() => setSkinTone(tone.id)}
                          aria-label={tone.label}
                          title={tone.label}
                          className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-all cursor-pointer ${
                            active
                              ? 'ring-2 ring-offset-2 dark:ring-offset-[#1D1A1C] ring-[#8E6069] dark:ring-[#B6848E] scale-105'
                              : 'ring-1 ring-[#E2DDDF] dark:ring-[#3A3437] hover:scale-105'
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

                {/* Hijab Color Picker */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#524C4E] dark:text-[#C5BDBF] text-center">Hijab color</p>
                  <div className="flex items-center justify-center gap-3">
                    {AVATARS.map((item) => {
                      const active = avatar === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setAvatar(item.id)}
                          className={`flex flex-col items-center gap-1 rounded-2xl p-2 transition-all cursor-pointer ${
                            active
                              ? 'bg-[#F6F3F2] dark:bg-[#2F2528] ring-2 ring-[#8E6069] dark:ring-[#B6848E]'
                              : 'hover:bg-[#F6F3F2] dark:hover:bg-[#282325]'
                          }`}
                        >
                          <AvatarIllustration variant={item.id} skinTone={skinTone} size={46} />
                          <span className="text-[11px] font-bold text-[#524C4E] dark:text-[#D5CED0]">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Name Input */}
                <div className="space-y-1.5">
                  <label htmlFor="ob-name" className="block text-xs font-bold text-[#524C4E] dark:text-[#C5BDBF]">
                    What should we call you?
                  </label>
                  <input
                    id="ob-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Sana, Amina, Noor"
                    className="w-full min-h-[50px] rounded-2xl bg-[#F4F1F0] dark:bg-[#272325] px-4 text-base font-semibold text-[#1C191A] dark:text-[#F4EFF0] placeholder:text-[#8C8587] dark:placeholder:text-[#8D8588] focus:bg-white dark:focus:bg-[#2F2A2C] focus:ring-2 focus:ring-[#966973]/40 focus:outline-none transition-all"
                  />
                </div>

                <p className="text-center text-xs text-[#736D6F] dark:text-[#9D9598]">
                  Your schedule, custom duas, and cycle logs are saved privately on this device.
                </p>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="btn-pastel-rose w-full min-h-[52px] rounded-full text-white font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="ob-2"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.18 }}
                className="space-y-5"
              >
                <div className="space-y-1">
                  <h2 className="text-2xl font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                    Schedule &amp; Prayer Times
                  </h2>
                  <p className="text-sm text-[#6E686A] dark:text-[#A49C9F]">
                    Choose how you prefer to organize your day and sync local prayer windows.
                  </p>
                </div>

                {/* Salah vs 24 Hour Preference */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setScheduleMode('salah')}
                    className={`rounded-3xl p-4 text-left transition-all cursor-pointer space-y-1.5 ${
                      scheduleMode === 'salah'
                        ? 'bg-[#F6F3F2] dark:bg-[#2A2326] ring-2 ring-[#8E6069] dark:ring-[#B6848E]'
                        : 'bg-[#F6F3F2]/60 dark:bg-[#242022] hover:bg-[#F6F3F2] dark:hover:bg-[#2B2628]'
                    }`}
                  >
                    <MapPin className="h-5 w-5 text-[#8B5D66] dark:text-[#C5939D]" />
                    <p className="text-sm font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">By Salah Times</p>
                    <p className="text-xs text-[#6E686A] dark:text-[#A49C9F]">
                      Group athkar around Fajr, Dhuhr, Asr, Maghrib &amp; Isha
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScheduleMode('24h')}
                    className={`rounded-3xl p-4 text-left transition-all cursor-pointer space-y-1.5 ${
                      scheduleMode === '24h'
                        ? 'bg-[#F3F5F8] dark:bg-[#1F252E] ring-2 ring-[#8E6069] dark:ring-[#B6848E]'
                        : 'bg-[#F3F5F8]/60 dark:bg-[#1C2026] hover:bg-[#F3F5F8] dark:hover:bg-[#242A32]'
                    }`}
                  >
                    <Clock className="h-5 w-5 text-[#524C4E] dark:text-[#B4BCC8]" />
                    <p className="text-sm font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">By 24-Hour Clock</p>
                    <p className="text-xs text-[#6E686A] dark:text-[#A5ADB8]">
                      Place athkar and duas at specific hours of your day
                    </p>
                  </button>
                </div>

                {/* Location Lookup */}
                <div className="rounded-3xl bg-[#F6F3F2] dark:bg-[#252123] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#524C4E] dark:text-[#C5BDBF]">
                      Local Prayer Times (optional)
                    </p>
                    <button
                      type="button"
                      disabled={locLoading}
                      onClick={handleFetchGPS}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8B5D66] dark:text-[#D4A0AB] hover:underline cursor-pointer disabled:opacity-50"
                    >
                      {locLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <LocateFixed className="h-3.5 w-3.5" />
                      )}
                      <span>Use my location</span>
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City (e.g., Chicago)"
                      className="flex-1 min-h-[42px] rounded-full bg-white dark:bg-[#1A1719] px-4 text-sm text-[#1C191A] dark:text-[#F4EFF0] placeholder:text-[#8C8587] dark:placeholder:text-[#8D8588] focus:ring-2 focus:ring-[#966973]/40 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="Country"
                      className="sm:w-28 min-h-[42px] rounded-full bg-white dark:bg-[#1A1719] px-4 text-sm text-[#1C191A] dark:text-[#F4EFF0] placeholder:text-[#8C8587] dark:placeholder:text-[#8D8588] focus:ring-2 focus:ring-[#966973]/40 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={locLoading}
                      onClick={handleFetchCity}
                      className="min-h-[42px] rounded-full bg-[#1C191A] dark:bg-[#F4EFF0] px-4 text-xs font-bold text-white dark:text-[#141213] hover:bg-[#8B5D66] dark:hover:bg-[#E2DCDE] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>Sync</span>
                    </button>
                  </div>

                  {locStatus && (
                    <p className="text-xs font-semibold text-[#1F563D] dark:text-[#92DFB8]">{locStatus}</p>
                  )}
                  {locError && (
                    <p className="text-xs font-semibold text-[#9E3952] dark:text-[#F49EB3]">{locError}</p>
                  )}

                  {/* Compact Prayer Time Strip */}
                  <div className="grid grid-cols-5 gap-1.5 pt-1 text-center">
                    {(
                      [
                        ['fajr', 'Fajr'],
                        ['dhuhr', 'Dhuhr'],
                        ['asr', 'Asr'],
                        ['maghrib', 'Maghrib'],
                        ['isha', 'Isha'],
                      ] as Array<[PrayerSlot, string]>
                    ).map(([id, label]) => (
                      <div
                        key={id}
                        className="rounded-2xl bg-white dark:bg-[#1A1719] py-1.5 px-1"
                      >
                        <p className="text-[10px] font-bold text-[#736D6F] dark:text-[#9D9598]">{label}</p>
                        <p className="text-[11px] font-extrabold text-[#1C191A] dark:text-[#F4EFF0] tabular-nums">
                          {format24To12Short(prayerConfig.times24[id])}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="btn-pastel-rose w-full min-h-[52px] rounded-full text-white font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Next: Pick Starter Athkar</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="ob-3"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.18 }}
                className="space-y-5"
              >
                <div className="space-y-1">
                  <h2 className="text-2xl font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                    Pick Your Starter Athkar
                  </h2>
                  <p className="text-sm text-[#6E686A] dark:text-[#A49C9F]">
                    Select what you&apos;d like on today&apos;s schedule—we&apos;ll place each in its recommended time window.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 max-h-[340px] overflow-y-auto pr-1">
                  {starterModules.map((mod) => {
                    const selected = selectedIds.includes(mod.id);
                    const style = THEME_STYLES[mod.theme];
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => toggleModule(mod.id)}
                        className={`relative text-left rounded-3xl p-3.5 border transition-all cursor-pointer flex flex-col justify-between min-h-[120px] ${
                          style.card
                        } ${
                          selected
                            ? 'border-[#1C191A] dark:border-[#F4EFF0] ring-2 ring-[#1C191A]/15 dark:ring-white/25'
                            : `${style.border} opacity-75 hover:opacity-100`
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                              selected
                                ? 'bg-[#1C191A] dark:bg-[#F4EFF0] border-[#1C191A] dark:border-[#F4EFF0] text-white dark:text-[#141213]'
                                : 'bg-white/85 dark:bg-black/35 border-[#D2CCCE] dark:border-white/25 text-transparent'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </span>
                          <ModuleIllustration type={mod.illustration} size={38} />
                        </div>

                        <div className="mt-2">
                          <p className="text-xs sm:text-sm font-extrabold text-[#1C191A] dark:text-[#F6F1F2] leading-snug line-clamp-2">
                            {mod.title}
                          </p>
                          <p className="text-[11px] text-[#524C4E] dark:text-[#D4CCD0] mt-0.5 truncate">
                            {mod.targetCount > 1 ? `${mod.targetCount}×` : '1×'} ·{' '}
                            {(STARTER_ATHKAR_SLOTS[mod.id] ?? [mod.recommendedSlots[0] ?? 'fajr'])
                              .map((s) => SLOT_LABELS[s])
                              .join(' & ')}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="btn-pastel-rose w-full min-h-[52px] rounded-full text-white font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Continue ({selectedIds.length} selected)</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="ob-4"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.18 }}
                className="space-y-5"
              >
                <div className="space-y-1">
                  <h2 className="text-2xl font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                    Cycle &amp; Check-In Setup
                  </h2>
                  <p className="text-sm text-[#6E686A] dark:text-[#A49C9F]">
                    Optional—you can change this anytime on the Cycle tab.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-[#524C4E] dark:text-[#C5BDBF]">
                    Are you currently on your period?
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setIsOnPeriod(true)}
                      className={`rounded-3xl p-4 text-left transition-all cursor-pointer space-y-1 ${
                        isOnPeriod
                          ? 'bg-[#F6F3F2] dark:bg-[#2A2326] ring-2 ring-[#8E6069] dark:ring-[#B6848E]'
                          : 'bg-[#F6F3F2]/60 dark:bg-[#242022] hover:bg-[#F6F3F2] dark:hover:bg-[#2B2628]'
                      }`}
                    >
                      <ModuleIllustration type="crescent" size={34} />
                      <p className="text-sm font-extrabold text-[#1C191A] dark:text-[#F4EFF0] pt-1">Yes, right now</p>
                      <p className="text-xs text-[#6E686A] dark:text-[#A49C9F]">
                        Show Cycle Mode banner for dua &amp; reflection
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsOnPeriod(false)}
                      className={`rounded-3xl p-4 text-left transition-all cursor-pointer space-y-1 ${
                        !isOnPeriod
                          ? 'bg-[#F7F3EA] dark:bg-[#292420] ring-2 ring-[#8E6069] dark:ring-[#B6848E]'
                          : 'bg-[#F7F3EA]/60 dark:bg-[#231F1D] hover:bg-[#F7F3EA] dark:hover:bg-[#2A2521]'
                      }`}
                    >
                      <ModuleIllustration type="sun" size={34} />
                      <p className="text-sm font-extrabold text-[#1C191A] dark:text-[#F4EFF0] pt-1">Not right now</p>
                      <p className="text-xs text-[#6E686A] dark:text-[#B4AA99]">
                        Start in standard view &amp; log whenever it begins
                      </p>
                    </button>
                  </div>
                </div>

                {/* Single Matching Reminder Toggle */}
                <div className="rounded-3xl bg-[#F3F5F8] dark:bg-[#1E232B] px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0]">
                      {scheduleMode === '24h'
                        ? '24-Hour Schedule Check-ins'
                        : 'Dhikr & Dua Check-in Around Salah Times'}
                    </p>
                    <p className="text-xs text-[#6E686A] dark:text-[#A5ADB8] leading-relaxed mt-0.5">
                      {scheduleMode === '24h'
                        ? 'Get a brief reminder at the hours you schedule your athkar and duas.'
                        : 'Get a brief reminder around prayer times to pause for athkar, dua, or reflection.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={remindersEnabled}
                    aria-label="Enable reminders"
                    onClick={() => setRemindersEnabled((v) => !v)}
                    className={`relative shrink-0 h-7 w-12 rounded-full transition-colors cursor-pointer ${
                      remindersEnabled ? 'bg-[#8E6069] dark:bg-[#A7737E]' : 'bg-[#D6D1D3] dark:bg-[#3A3E46]'
                    }`}
                  >
                    <span
                      className={`block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                        remindersEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleFinish}
                  className="btn-pastel-rose w-full min-h-[54px] rounded-full text-white font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Enter My Sanctuary</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
