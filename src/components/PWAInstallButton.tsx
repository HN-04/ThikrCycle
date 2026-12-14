import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  fullWidth?: boolean;
  label?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  fullWidth = false,
  label,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-1.5 rounded-full font-bold transition-colors cursor-pointer ${
          fullWidth
            ? 'w-full min-h-[44px] bg-[#1C191A] dark:bg-[#F4EFF0] px-4 text-xs text-white dark:text-[#141213] hover:bg-[#3A3436] dark:hover:bg-[#E2DCDE]'
            : compact
            ? 'h-10 px-3 bg-[#F4ECEE] dark:bg-[#2F2428] text-xs text-[#6F414C] dark:text-[#E8C5CD] hover:bg-[#EBDFE2] dark:hover:bg-[#3B2C31]'
            : 'min-h-[38px] px-4 bg-[#1C191A] dark:bg-[#F4EFF0] text-xs text-white dark:text-[#141213] hover:bg-[#3A3436]'
        }`}
        aria-label="Install ThikrCycle App"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>{label ?? 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-full font-bold transition-colors cursor-pointer ${
            fullWidth
              ? 'w-full min-h-[44px] bg-[#1C191A] dark:bg-[#F4EFF0] px-4 text-xs text-white dark:text-[#141213] hover:bg-[#3A3436] dark:hover:bg-[#E2DCDE]'
              : compact
              ? 'h-10 px-3 bg-[#F4ECEE] dark:bg-[#2F2428] text-xs text-[#6F414C] dark:text-[#E8C5CD] hover:bg-[#EBDFE2] dark:hover:bg-[#3B2C31]'
              : 'min-h-[38px] px-4 bg-[#1C191A] dark:bg-[#F4EFF0] text-xs text-white dark:text-[#141213] hover:bg-[#3A3436]'
          }`}
          aria-label="Add ThikrCycle to Home Screen on iPhone"
        >
          <Smartphone className="h-3.5 w-3.5 shrink-0" />
          <span>{label ?? (compact ? 'Install' : 'Add to Home Screen')}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#1C191A]/50 dark:bg-black/70 backdrop-blur-sm p-0 sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowIOSGuide(false);
            }}
          >
            <div className="w-full max-w-sm rounded-t-[2rem] sm:rounded-[2rem] bg-white dark:bg-[#1D1A1C] border border-transparent dark:border-[#2E292B] p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                    Add ThikrCycle to Home Screen
                  </h3>
                  <p className="text-xs text-[#6E686A] dark:text-[#A49C9F] mt-1">
                    Required on iPhone &amp; iPad to enable real lock-screen notifications.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F3F0EE] dark:bg-[#2A2527] text-[#1C191A] dark:text-[#F4EFF0] cursor-pointer"
                  aria-label="Close guide"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ol className="space-y-2.5 text-sm text-[#3F393B] dark:text-[#D5CED0]">
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F4ECEE] dark:bg-[#34272B] text-[11px] font-bold text-[#8B5D66] dark:text-[#D9A7B2] mt-0.5">
                    1
                  </span>
                  <span>
                    Tap the <strong className="font-bold text-[#1C191A] dark:text-[#F4EFF0] inline-flex items-center gap-1">Share <Share className="h-3.5 w-3.5 inline" /></strong> button in Safari&apos;s bottom bar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F4ECEE] dark:bg-[#34272B] text-[11px] font-bold text-[#8B5D66] dark:text-[#D9A7B2] mt-0.5">
                    2
                  </span>
                  <span>
                    Scroll down and tap <strong className="font-bold text-[#1C191A] dark:text-[#F4EFF0]">Add to Home Screen</strong>, then tap <strong className="font-bold text-[#1C191A] dark:text-[#F4EFF0]">Add</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F4ECEE] dark:bg-[#34272B] text-[11px] font-bold text-[#8B5D66] dark:text-[#D9A7B2] mt-0.5">
                    3
                  </span>
                  <span>
                    Open <strong className="font-bold text-[#1C191A] dark:text-[#F4EFF0]">ThikrCycle</strong> from your Home Screen and tap <strong className="font-bold text-[#1C191A] dark:text-[#F4EFF0]">Enable Phone Notifications</strong> in Reminders.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="btn-pastel-rose w-full min-h-[46px] rounded-full text-sm font-bold text-white cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
