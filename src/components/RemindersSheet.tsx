import React, { useEffect, useState } from 'react';
import { ArrowLeft, Bell, BellOff, Check, Clock, Smartphone } from 'lucide-react';
import { motion } from 'motion/react';
import { ReminderSettings } from '../types/app';
import { AvatarIllustration, AvatarVariant, SkinTone } from './PastelIcons';
import { PWAInstallButton } from './PWAInstallButton';
import {
  PushReminderSlot,
  disablePhoneNotifications,
  enablePhoneNotifications,
  getActivePushSubscription,
  getDeviceNotificationContext,
  sendRealTestNotification,
} from '../utils/phoneNotifications';

interface RemindersSheetProps {
  userName: string;
  userAvatar?: AvatarVariant;
  userSkinTone?: SkinTone;
  scheduleMode: 'salah' | '24h';
  scheduledCount: number;
  reminders: ReminderSettings;
  reminderSlots: PushReminderSlot[];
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
  reminderSlots,
  onUpdateReminders,
  onTestReminder,
  onReplayOnboarding,
  onClose,
}: RemindersSheetProps) {
  const is24h = scheduleMode === '24h';
  const activeReminderEnabled = is24h
    ? reminders.hourlyRemindersEnabled
    : reminders.stayConnectedMenses;

  const [deviceCtx, setDeviceCtx] = useState(() => getDeviceNotificationContext());
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [busyAction, setBusyAction] = useState<'enable' | 'test' | 'disable' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setDeviceCtx(getDeviceNotificationContext());
    void getActivePushSubscription().then((sub) => {
      if (active) setPushSubscribed(Boolean(sub));
    });
    return () => {
      active = false;
    };
  }, []);

  const notificationsReady =
    deviceCtx.permission === 'granted' && !deviceCtx.needsHomeScreenInstall;

  const handleEnablePhoneNotifications = async () => {
    setBusyAction('enable');
    setStatusMessage(null);
    const result = await enablePhoneNotifications(reminderSlots, true);
    const freshCtx = getDeviceNotificationContext();
    setDeviceCtx(freshCtx);
    setPushSubscribed(result.status === 'push-active');
    setStatusMessage(result.message);
    onTestReminder(result.message);

    // Ensure the active reminder toggle is turned on when user opts in
    if (result.status === 'push-active' || result.status === 'local-only') {
      if (!activeReminderEnabled) {
        onUpdateReminders(
          is24h
            ? { ...reminders, hourlyRemindersEnabled: true }
            : { ...reminders, stayConnectedMenses: true }
        );
      }
    }
    setBusyAction(null);
  };

  const handleDisablePhoneNotifications = async () => {
    setBusyAction('disable');
    await disablePhoneNotifications();
    setPushSubscribed(false);
    setStatusMessage('Background phone notifications paused.');
    onTestReminder('Background phone notifications paused');
    setBusyAction(null);
  };

  const handleSendTest = async () => {
    const title = is24h ? 'ThikrCycle · 24h Reminder' : 'Around Asr · ThikrCycle';
    const body = is24h
      ? 'Time for your scheduled adhkar and personal dua.'
      : 'Pause for a peaceful moment of adhkar, dua, or reflection.';

    if (!notificationsReady) {
      onTestReminder(`${title} · ${body}`);
      return;
    }

    setBusyAction('test');
    const result = await sendRealTestNotification(title, body);
    setStatusMessage(result.message);
    onTestReminder(result.message);
    setBusyAction(null);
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
              disabled={busyAction !== null}
              onClick={() => void handleSendTest()}
              className="min-h-[38px] rounded-full bg-[#F3F0EE] dark:bg-[#2A2527] px-4 text-xs font-bold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#353032] disabled:opacity-60 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Bell className="h-3.5 w-3.5 text-[#8B5D66] dark:text-[#C5939D]" />
              <span>{busyAction === 'test' ? 'Sending...' : notificationsReady ? 'Send Test' : 'Preview'}</span>
            </button>
          </div>

          {/* Phone Push Notifications Setup Card */}
          <section className="space-y-2.5">
            <h3 className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
              Phone Notifications
            </h3>

            <div className="rounded-3xl bg-[#F9F2F4] dark:bg-[#281E22] border border-[#EEDCE1] dark:border-[#3D2C32] p-4 space-y-3.5">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-[#36282D] text-[#8B5D66] dark:text-[#DCAAB5]">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0]">
                      {deviceCtx.needsHomeScreenInstall
                        ? 'Install on Home Screen for iPhone Alerts'
                        : notificationsReady && pushSubscribed
                        ? 'Phone Alerts Active'
                        : notificationsReady
                        ? 'Device Alerts Enabled'
                        : 'Receive Alerts on Your Phone'}
                    </p>
                    {notificationsReady && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2F6A4F] dark:text-[#9BE0BE]">
                        <Check className="h-3.5 w-3.5" />
                        On
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#5E5457] dark:text-[#C4B8BC] leading-relaxed mt-1">
                    {deviceCtx.needsHomeScreenInstall
                      ? 'iPhone Safari requires adding ThikrCycle to your Home Screen first so lock-screen push notifications can be delivered.'
                      : deviceCtx.permission === 'denied'
                      ? 'Notifications are currently blocked for this site. Open your phone or browser site settings to allow notifications for ThikrCycle.'
                      : notificationsReady && pushSubscribed
                      ? `${reminderSlots.length} daily ${
                          reminderSlots.length === 1 ? 'reminder' : 'reminders'
                        } synced to your local time. Tap Send Test anytime to verify on your phone.`
                      : 'Allow system push notifications so your prayer-time and scheduled athkar check-ins arrive right on your phone.'}
                  </p>
                </div>
              </div>

              {deviceCtx.needsHomeScreenInstall ? (
                <PWAInstallButton fullWidth label="Add to Home Screen for Notifications" />
              ) : deviceCtx.permission === 'denied' ? null : notificationsReady && pushSubscribed ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleSendTest()}
                    className="flex-1 min-h-[42px] rounded-full bg-[#1C191A] dark:bg-[#F4EFF0] px-4 text-xs font-bold text-white dark:text-[#141213] hover:bg-[#3A3436] dark:hover:bg-[#E2DCDE] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {busyAction === 'test' ? 'Sending...' : 'Send Test Notification'}
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleDisablePhoneNotifications()}
                    className="min-h-[42px] rounded-full bg-white dark:bg-[#35282D] border border-[#E5D3D8] dark:border-[#4D3A41] px-4 text-xs font-semibold text-[#6F414C] dark:text-[#E2B8C2] hover:bg-[#F6ECEF] dark:hover:bg-[#413137] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <BellOff className="h-3.5 w-3.5" />
                    <span>Turn Off</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={busyAction !== null || !deviceCtx.supported}
                    onClick={() => void handleEnablePhoneNotifications()}
                    className="btn-pastel-rose w-full min-h-[44px] rounded-full text-xs font-bold text-white flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    <Bell className="h-4 w-4" />
                    <span>
                      {busyAction === 'enable'
                        ? 'Enabling...'
                        : notificationsReady
                        ? 'Reconnect Background Push'
                        : 'Enable Phone Notifications'}
                    </span>
                  </button>
                  <PWAInstallButton fullWidth label="Install ThikrCycle App on Phone" />
                </div>
              )}

              {statusMessage && (
                <p className="text-xs font-medium text-[#6F414C] dark:text-[#E5BDC7]">
                  {statusMessage}
                </p>
              )}
            </div>
          </section>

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
              onTestReminder('Reminder preferences saved');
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
