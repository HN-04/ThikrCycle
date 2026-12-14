import React, { useState } from 'react';
import { Check, Loader2, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { PrayerLocationConfig, PrayerSlot } from '../types/app';

interface PrayerTimesModalProps {
  config: PrayerLocationConfig;
  onSave: (next: PrayerLocationConfig) => void;
  onClose: () => void;
}

const CALC_METHODS = [
  { id: 2, label: 'ISNA (North America)' },
  { id: 3, label: 'Muslim World League' },
  { id: 4, label: 'Umm al-Qura (Makkah)' },
  { id: 5, label: 'Egyptian General Authority' },
  { id: 1, label: 'University of Karachi' },
  { id: 15, label: 'Moonsighting Committee' },
];

const SLOT_LABELS: Array<{ id: PrayerSlot; label: string }> = [
  { id: 'fajr', label: 'Fajr' },
  { id: 'dhuhr', label: 'Dhuhr' },
  { id: 'asr', label: 'Asr' },
  { id: 'maghrib', label: 'Maghrib' },
  { id: 'isha', label: 'Isha' },
];

export function PrayerTimesModal({ config, onSave, onClose }: PrayerTimesModalProps) {
  const [city, setCity] = useState(config.city);
  const [country, setCountry] = useState(config.country);
  const [method, setMethod] = useState(config.method);
  const [locationLabel, setLocationLabel] = useState(config.locationLabel);
  const [times24, setTimes24] = useState<Record<PrayerSlot, string>>(config.times24);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchByCity = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const c = city.trim();
    const ctr = country.trim();
    if (!c) {
      setErrorMsg('Enter a city name to look up prayer times.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const params = new URLSearchParams({
        city: c,
        country: ctr || 'USA',
        method: String(method),
      });
      const res = await fetch(`/api/prayer-times?${params.toString()}`);
      const data = (await res.json()) as {
        times?: Record<PrayerSlot, string>;
        error?: string;
      };
      if (!res.ok || !data.times) {
        throw new Error(data.error || 'Could not load prayer times for that city.');
      }
      setTimes24(data.times);
      const label = ctr ? `${c}, ${ctr}` : c;
      setLocationLabel(label);
      setStatusMsg(`Updated today's prayer times for ${label}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to look up prayer times.');
    } finally {
      setLoading(false);
    }
  };

  const fetchByGPS = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Location detection is not supported in this browser. Search by city instead.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const params = new URLSearchParams({
            lat: String(pos.coords.latitude),
            lng: String(pos.coords.longitude),
            method: String(method),
          });
          const res = await fetch(`/api/prayer-times?${params.toString()}`);
          const data = (await res.json()) as {
            times?: Record<PrayerSlot, string>;
            timezone?: string;
            error?: string;
          };
          if (!res.ok || !data.times) {
            throw new Error(data.error || 'Could not fetch prayer times for your location.');
          }
          setTimes24(data.times);
          const tzCity = data.timezone
            ? data.timezone.split('/').pop()?.replace(/_/g, ' ') || 'Current Location'
            : 'Current Location';
          setLocationLabel(tzCity);
          setCity(tzCity);
          setStatusMsg(`Updated today's prayer times for ${tzCity}`);
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to load prayer times.');
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
        setErrorMsg('Location permission denied. You can search by city below instead.');
      },
      { timeout: 10000 }
    );
  };

  const handleSave = () => {
    onSave({
      locationLabel: locationLabel || city.trim() || 'Custom Times',
      city: city.trim(),
      country: country.trim(),
      method,
      times24,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C191A]/40 dark:bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-[2rem] sm:rounded-[2rem] bg-white dark:bg-[#1D1A1C] border border-transparent dark:border-[#2E292B] shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between bg-white/95 dark:bg-[#1D1A1C]/95 backdrop-blur-md px-6 pt-5 pb-3 border-b border-[#F1EEEC] dark:border-[#2C2729]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F3F0EE] dark:bg-[#2A2527] text-[#8B5D66] dark:text-[#C5939D]">
              <MapPin className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">Prayer Times &amp; Location</h2>
              <p className="text-xs text-[#6E686A] dark:text-[#A49C9F]">Auto-sync by location or fine-tune manually</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F0EE] dark:bg-[#2A2527] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#353032] cursor-pointer"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* GPS Auto-Detect Button */}
          <button
            type="button"
            disabled={loading}
            onClick={fetchByGPS}
            className="w-full min-h-[46px] rounded-full bg-[#F3F5F8] dark:bg-[#1E232B] px-4 text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#E7ECF2] dark:hover:bg-[#282F3A] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#8B5D66] dark:text-[#C5939D]" />
            ) : (
              <LocateFixed className="h-4 w-4 text-[#8B5D66] dark:text-[#C5939D]" />
            )}
            <span>Use My Current Location</span>
          </button>

          {/* City & Country Search */}
          <form onSubmit={fetchByCity} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label htmlFor="loc-city" className="block text-xs font-bold text-[#524C4E] dark:text-[#C5BDBF]">
                  City
                </label>
                <input
                  id="loc-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Chicago, Toronto, London"
                  className="w-full min-h-[44px] rounded-2xl bg-[#F4F1F0] dark:bg-[#272325] px-3.5 text-sm text-[#1C191A] dark:text-[#F4EFF0] placeholder:text-[#8C8587] dark:placeholder:text-[#8D8588] focus:bg-white dark:focus:bg-[#2F2A2C] focus:ring-2 focus:ring-[#966973]/40 focus:outline-none transition-all"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="loc-country" className="block text-xs font-bold text-[#524C4E] dark:text-[#C5BDBF]">
                  Country
                </label>
                <input
                  id="loc-country"
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="e.g., USA, Canada, UK"
                  className="w-full min-h-[44px] rounded-2xl bg-[#F4F1F0] dark:bg-[#272325] px-3.5 text-sm text-[#1C191A] dark:text-[#F4EFF0] placeholder:text-[#8C8587] dark:placeholder:text-[#8D8588] focus:bg-white dark:focus:bg-[#2F2A2C] focus:ring-2 focus:ring-[#966973]/40 focus:outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="calc-method" className="block text-xs font-bold text-[#524C4E] dark:text-[#C5BDBF]">
                Calculation Method
              </label>
              <select
                id="calc-method"
                value={method}
                onChange={(e) => setMethod(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-2xl bg-[#F4F1F0] dark:bg-[#272325] px-3.5 text-sm font-medium text-[#1C191A] dark:text-[#F4EFF0] focus:bg-white dark:focus:bg-[#2F2A2C] focus:ring-2 focus:ring-[#966973]/40 focus:outline-none transition-all"
              >
                {CALC_METHODS.map((m) => (
                  <option key={m.id} value={m.id} className="bg-white dark:bg-[#1D1A1C] text-[#1C191A] dark:text-[#F4EFF0]">
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] rounded-full bg-[#1C191A] dark:bg-[#F4EFF0] text-white dark:text-[#141213] text-xs font-bold hover:bg-[#8B5D66] dark:hover:bg-[#E2DCDE] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              <span>Look Up Prayer Times</span>
            </button>
          </form>

          {statusMsg && (
            <p className="rounded-2xl bg-[#EDF6F1] dark:bg-[#1D2D25] px-3.5 py-2.5 text-xs font-semibold text-[#1F563D] dark:text-[#92DFB8]">
              {statusMsg}
            </p>
          )}

          {errorMsg && (
            <p className="rounded-2xl bg-[#F9EDF0] dark:bg-[#331E24] px-3.5 py-2.5 text-xs font-semibold text-[#9E3952] dark:text-[#F49EB3]">
              {errorMsg}
            </p>
          )}

          {/* Editable Individual Prayer Times */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[#524C4E] dark:text-[#C5BDBF]">Today&apos;s Times (Editable)</p>
              <span className="text-[11px] font-medium text-[#736D6F] dark:text-[#9D9598]">{locationLabel}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SLOT_LABELS.map((slot) => (
                <label
                  key={slot.id}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-[#F6F3F2] dark:bg-[#252123] px-3.5 py-2.5"
                >
                  <span className="text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0]">{slot.label}</span>
                  <input
                    type="time"
                    value={times24[slot.id]}
                    onChange={(e) =>
                      setTimes24((prev) => ({
                        ...prev,
                        [slot.id]: e.target.value,
                      }))
                    }
                    className="rounded-full bg-white dark:bg-[#1A1719] px-3 py-1 text-xs font-bold text-[#1C191A] dark:text-[#F4EFF0] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#966973]/40"
                  />
                </label>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="btn-pastel-rose w-full min-h-[52px] rounded-full text-white font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            <Check className="h-4 w-4 stroke-[2.5]" />
            <span>Save Prayer Times</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
