import React from 'react';
import { ArrowLeft, Bell, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import { ReminderSettings } from '../types/app';
import { AvatarIllustration, AvatarVariant, SkinTone } from './PastelIcons';

interface RemindersSheetProps {
  userName: string;
  userAvatar?: AvatarVariant;
  userSkinTone?: SkinTone;
  scheduleMode: 'salah' | '24h';
  scheduledCount: number;
  reminders: ReminderSettings;
  onUpdateReminders: (next: ReminderSettings) => void;
  onTestReminder: (message: string) => void;
  onReplayOnboarding?: () => void;
  onClose: () => void;
}

export function RemindersSheet({
  userName,
  userAvatar = 'sana',
  userSkinTone,
  scheduleMode,
  scheduledCount,
  reminders,
  onUpdateReminders,
  onTestReminder,
  onReplayOnboarding,
  onClose,
}: RemindersSheetProps) {
  const is24h = scheduleMode === '24h';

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
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-[2rem] sm:rounded-[2rem] bg-white dark:bg-[#1D1A1C] border border-transparent dark:border-[#2E292B] shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center gap-3.5 bg-white/95 dark:bg-[#1D1A1C]/95 backdrop-blur-md px-5 pt-5 pb-3 border-b border-[#F1EEEC] dark:border-[#2C2729]">
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F0EE] dark:bg-[#2A2527] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#353032] transition-colors cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h2 className="text-xl font-extrabold text-[#1C191A] dark:text-[#F4EFF0] leading-tight">
              Reminders
            </h2>
            <p className="text-xs text-[#6E686A] dark:text-[#A49C9F]">
              {is24h
                ? 'Synced to your 24-hour schedule'
                : 'Synced to your Salah-time schedule'}
            </p>
          </div>
        </div>

        <div className="px-5 pt-4 pb-6 space-y-5">
          {/* Greeting Row */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AvatarIllustration variant={userAvatar} skinTone={userSkinTone} size={44} />
              <div>
                <p className="text-base font-bold text-[#1C191A] dark:text-[#F4EFF0]">Hey, {userName}</p>
                <p className="text-xs text-[#6E686A] dark:text-[#A49C9F]">
                  {scheduledCount} {scheduledCount === 1 ? 'module' : 'modules'} scheduled today
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onTestReminder(
                  is24h
                    ? '24h Schedule Reminder · Time for your scheduled athkar & reflection'
                    : 'Around Asr · Pause for your scheduled athkar, dua, or reflection'
                )
              }
              className="min-h-[38px] rounded-full bg-[#F3F0EE] dark:bg-[#2A2527] px-4 text-xs font-bold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#353032] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Bell className="h-3.5 w-3.5 text-[#8B5D66] dark:text-[#C5939D]" />
              <span>Preview</span>
            </button>
          </div>

          {is24h ? (
            /* Single toggle when user schedules by 24 Hour */
            <section className="space-y-2.5">
              <h3 className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                24 Hour Schedule Reminders
              </h3>
              <div className="rounded-3xl bg-[#F3F5F8] dark:bg-[#1E232B] px-5 py-4 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-[#2B313B] text-[#8B5D66] dark:text-[#D4A0AB]">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0]">
                      Hourly Athkar &amp; Dua Check-ins
                    </p>
                    <p className="text-xs text-[#6E686A] dark:text-[#A5ADB8] leading-relaxed mt-1">
                      Get a brief reminder at the hours you placed your athkar and personal duas on your 24-hour schedule.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={reminders.hourlyRemindersEnabled}
                  aria-label="Toggle 24 hour schedule reminders"
                  onClick={() =>
                    onUpdateReminders({
                      ...reminders,
                      hourlyRemindersEnabled: !reminders.hourlyRemindersEnabled,
                    })
                  }
                  className={`relative shrink-0 h-7 w-12 rounded-full transition-colors cursor-pointer ${
                    reminders.hourlyRemindersEnabled ? 'bg-[#8E6069] dark:bg-[#A7737E]' : 'bg-[#D6D1D3] dark:bg-[#3A3E46]'
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                      reminders.hourlyRemindersEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </section>
          ) : (
            /* Single toggle when user schedules by Salah times */
            <section className="space-y-2.5">
              <h3 className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                Stay Connected Around Prayer Times
              </h3>
              <div className="rounded-3xl bg-[#F6F3F2] dark:bg-[#252123] px-5 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0]">
                    Dhikr &amp; Dua Check-in Around Salah Times
                  </p>
                  <p className="text-xs text-[#6E686A] dark:text-[#A49C9F] leading-relaxed mt-1">
                    Opt in to get a brief reminder around prayer times for your scheduled athkar, dua, or reflection—including during your period.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={reminders.stayConnectedMenses}
                  aria-label="Toggle dhikr and dua check-in around salah times"
                  onClick={() =>
                    onUpdateReminders({
                      ...reminders,
                      stayConnectedMenses: !reminders.stayConnectedMenses,
                    })
                  }
                  className={`relative shrink-0 h-7 w-12 rounded-full transition-colors cursor-pointer ${
                    reminders.stayConnectedMenses ? 'bg-[#8E6069] dark:bg-[#A7737E]' : 'bg-[#D6D1D3] dark:bg-[#3D373A]'
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                      reminders.stayConnectedMenses ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </section>
          )}

          <button
            type="button"
            onClick={() => {
              onTestReminder('Reminder preference saved');
              onClose();
            }}
            className="btn-pastel-rose w-full min-h-[52px] rounded-full text-white font-bold text-base cursor-pointer"
          >
            Save Preferences
          </button>

          {onReplayOnboarding && (
            <button
              type="button"
              onClick={onReplayOnboarding}
              className="w-full py-2 text-xs font-bold text-[#736D6F] dark:text-[#9D9598] hover:text-[#1C191A] dark:hover:text-[#F4EFF0] transition-colors cursor-pointer"
            >
              Replay Welcome Setup
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
