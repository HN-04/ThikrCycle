import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Check, Heart, RotateCcw, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AthkarModule } from '../types/app';
import { THEME_STYLES } from '../data/adhkarData';
import { ModuleIllustration, TreasureChestIcon } from './PastelIcons';
import { TasbihBeads } from './TasbihBeads';

interface AthkarFlowModalProps {
  module: AthkarModule;
  initialCount?: number;
  isFavorite: boolean;
  onToggleFavorite: (moduleId: string) => void;
  onDeleteCustomDua?: (duaId: string) => void;
  onClose: () => void;
  onProgressChange?: (count: number) => void;
  onComplete: (finalCount: number) => void;
}

export function AthkarFlowModal({
  module,
  initialCount = 0,
  isFavorite,
  onToggleFavorite,
  onDeleteCustomDua,
  onClose,
  onProgressChange,
  onComplete,
}: AthkarFlowModalProps) {
  const [step, setStep] = useState<1 | 2>(module.isCustomDua ? 2 : 1);
  const [count, setCount] = useState(initialCount);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    setStep(module.isCustomDua ? 2 : 1);
    setCount(initialCount);
    setConfirmingDelete(false);
  }, [module.id, module.isCustomDua, initialCount]);

  const themeStyle = THEME_STYLES[module.theme];

  const handleTap = () => {
    const next = count + 1;
    setCount(next);
    onProgressChange?.(next);
  };

  const handleReset = () => {
    setCount(0);
    onProgressChange?.(0);
  };

  const handleDone = () => {
    const finalVal = Math.max(count, module.targetCount);
    onComplete(finalVal);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C191A]/40 dark:bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-lg max-h-[94dvh] overflow-y-auto rounded-t-[2rem] sm:rounded-[2rem] bg-white dark:bg-[#1D1A1C] border border-transparent dark:border-[#2E292B] shadow-2xl"
      >
        {/* Sticky Top Bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-white/95 dark:bg-[#1D1A1C]/95 backdrop-blur-md px-5 pt-5 pb-3 border-b border-[#F1EEEC] dark:border-[#2C2729]">
          <button
            type="button"
            onClick={() => {
              if (step === 2 && !module.isCustomDua) {
                setStep(1);
              } else {
                onClose();
              }
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F0EE] dark:bg-[#2A2527] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#353032] transition-colors cursor-pointer"
            aria-label={step === 2 && !module.isCustomDua ? 'Back to Reward & Hadith' : 'Close'}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <h2 className="text-base font-bold text-[#1C191A] dark:text-[#F4EFF0] truncate">{module.title}</h2>

          <button
            type="button"
            onClick={() => onToggleFavorite(module.id)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F0EE] dark:bg-[#2A2527] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#353032] transition-colors cursor-pointer"
            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart
              className={`h-5 w-5 transition-colors ${
                isFavorite ? 'fill-[#A8586B] text-[#A8586B] dark:fill-[#D47A90] dark:text-[#D47A90]' : 'text-[#8C8587] dark:text-[#9D9598]'
              }`}
            />
          </button>
        </div>

        <div className="px-5 pt-4 pb-6 space-y-5">
          {/* Step Header + Illustration */}
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2.5 min-w-0">
              {!module.isCustomDua && (
                <div className="inline-flex items-center gap-2 rounded-full bg-[#F3F0EE] dark:bg-[#2A2527] px-3 py-1 text-xs font-semibold text-[#524C4E] dark:text-[#D5CED0]">
                  <span>Step {step} of 2</span>
                  <span className="flex items-center gap-1" aria-hidden="true">
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#8B5D66] text-white text-[10px] font-bold">
                      {step === 2 ? <Check className="h-2.5 w-2.5 stroke-[3]" /> : '1'}
                    </span>
                    <span className="h-[1.5px] w-2.5 bg-[#8B5D66]/50" />
                    <span
                      className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
                        step === 2
                          ? 'bg-[#8B5D66] text-white'
                          : 'border border-[#8B5D66] text-[#8B5D66] dark:text-[#D4A0AB] bg-white dark:bg-[#1D1A1C]'
                      }`}
                    >
                      2
                    </span>
                  </span>
                </div>
              )}
              <h3 className="text-2xl font-extrabold tracking-tight text-[#1C191A] dark:text-[#F4EFF0] leading-tight text-balance">
                {module.title}
              </h3>
            </div>

            <div className={`shrink-0 rounded-3xl p-2.5 ${themeStyle.card} border ${themeStyle.border}`}>
              <ModuleIllustration type={module.illustration} size={52} />
            </div>
          </div>

          {/* Dhikr / Dua Card (stays visible in both Step 1 and Step 2, adapting to darker module tint in dark mode) */}
          <div className={`rounded-3xl p-5 border ${themeStyle.card} ${themeStyle.border} space-y-2.5`}>
            {module.arabic && (
              <p className="font-arabic text-2xl sm:text-[26px] font-bold text-[#1C191A] dark:text-[#F6F1F2] text-right leading-loose whitespace-pre-line">
                {module.arabic}
              </p>
            )}
            {module.transliteration && (
              <p className="text-sm font-semibold text-[#4A4446] dark:text-[#DDD5D8] leading-relaxed whitespace-pre-line">
                {module.transliteration}
              </p>
            )}
            <p className="text-sm text-[#1C191A] dark:text-[#F4EFF0] leading-relaxed whitespace-pre-line">
              {module.isCustomDua ? module.personalReflection || module.translation : module.translation}
            </p>
          </div>

          <AnimatePresence mode="wait">
            {step === 1 && !module.isCustomDua ? (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                {/* Listed Reward & Hadith Card */}
                <div className="rounded-3xl bg-[#F7F3EA] dark:bg-[#26211E] p-5 space-y-3.5">
                  <p className="text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0]">Listed Reward &amp; Hadith</p>

                  <div className="flex items-start gap-3.5">
                    <div className="shrink-0 mt-0.5">
                      <TreasureChestIcon size={46} />
                    </div>
                    <h4 className="text-base font-bold text-[#1C191A] dark:text-[#F4EFF0] leading-snug">
                      {module.rewardHeadline}
                    </h4>
                  </div>

                  <p className="text-sm text-[#3E393B] dark:text-[#CFC8C4] leading-relaxed">
                    {module.hadithText}
                  </p>

                  <p className="text-xs font-medium text-[#6E686A] dark:text-[#A8A09B]">— {module.hadithSource}</p>
                </div>

                {/* Next Step Preview */}
                <div className="rounded-2xl bg-[#F3F5F8] dark:bg-[#1E232B] px-4 py-3 text-sm text-[#524C4E] dark:text-[#B4BCC8] flex items-center justify-between gap-2">
                  <span>
                    Step 2 up next: <strong className="font-semibold text-[#1C191A] dark:text-[#F4EFF0]">Digital Tasbih</strong> ({module.targetCount}×)
                  </span>
                </div>

                {/* Primary CTA + Quick Skip */}
                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="btn-pastel-rose w-full min-h-[52px] rounded-full text-white font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="w-full py-2 text-sm font-medium text-[#6E686A] dark:text-[#A49C9F] hover:text-[#1C191A] dark:hover:text-[#F4EFF0] transition-colors cursor-pointer"
                  >
                    Skip to Tasbih
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                {!module.isCustomDua ? (
                  /* Digital Tasbih Bead Card */
                  <div className="rounded-3xl bg-[#FFFDFB] dark:bg-[#231F22] border border-[#F0E3DD] dark:border-[#342D30] p-5 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#3B1E2E] dark:text-[#F4EFF0]">Digital Tasbih</span>
                      <span className="text-xs font-medium text-[#7E6873] dark:text-[#A49C9F]">
                        Tap beads or button below
                      </span>
                    </div>

                    <TasbihBeads
                      variant="arc"
                      count={count}
                      target={module.targetCount}
                      onBeadTap={handleTap}
                      centerContent={
                        <div className="pt-1">
                          <div className="flex items-baseline justify-center gap-1 tabular-nums">
                            <span className="text-4xl font-extrabold text-[#2F1A26] dark:text-[#F4EFF0]">{count}</span>
                            <span className="text-xl font-semibold text-[#917E88] dark:text-[#A49C9F]">
                              / {module.targetCount}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-[#7C6873] dark:text-[#9D9598] mt-0.5">
                            {count >= module.targetCount ? 'Target reached!' : 'beads completed'}
                          </p>
                        </div>
                      }
                    />

                    <div className="flex items-center justify-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={handleTap}
                        className="btn-tap-pill flex-1 max-w-[230px] min-h-[48px] rounded-full px-5 text-[#4B1D31] dark:text-[#FBE6EE] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#8E4460] dark:border-[#DF94AE] text-xs font-bold">
                          +1
                        </span>
                        <span className="tabular-nums">Tap to Count ({count})</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleReset}
                        className="min-h-[44px] px-3.5 rounded-full text-sm font-semibold text-[#6F5B66] dark:text-[#B8B0B3] hover:bg-[#F7ECE8] dark:hover:bg-[#312B2E] transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="h-4 w-4" />
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-3xl bg-[#F6F3F2] dark:bg-[#252123] p-5 space-y-2">
                    <p className="text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0]">Personal Dua Moment</p>
                    <p className="text-sm text-[#524C4E] dark:text-[#BCB4B7] leading-relaxed">
                      When you&apos;ve finished your dua, tap below to mark it complete.
                    </p>
                  </div>
                )}

                {/* Prominent I'm done button */}
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={handleDone}
                    className="btn-pastel-rose w-full min-h-[52px] rounded-full text-white font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Check className="h-5 w-5 stroke-[2.5]" />
                    <span>I&apos;m done</span>
                  </button>
                  {!module.isCustomDua && (
                    <p className="text-center text-xs text-[#736D6F] dark:text-[#9D9598]">
                      Using your own tasbih or fingers? Tap &ldquo;I&apos;m done&rdquo; anytime to mark complete.
                    </p>
                  )}

                  {module.isCustomDua && onDeleteCustomDua && (
                    <div className="pt-2">
                      {confirmingDelete ? (
                        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#FDF2F4] dark:bg-[#331D23] border border-[#EBC6CE] dark:border-[#5C323E] px-4 py-3">
                          <span className="text-xs font-bold text-[#8E2D43] dark:text-[#F4A6B8]">
                            Delete this personal dua from your library?
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setConfirmingDelete(false)}
                              className="rounded-full px-3 py-1.5 text-xs font-semibold text-[#5C5558] dark:text-[#CFC7CA] hover:bg-white/70 dark:hover:bg-black/25 transition-colors cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteCustomDua(module.id)}
                              className="rounded-full bg-[#B43D56] hover:bg-[#993047] px-3.5 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmingDelete(true)}
                          className="w-full py-2.5 text-xs font-semibold text-[#8C6E75] dark:text-[#C59EA7] hover:text-[#A83850] dark:hover:text-[#F4A6B8] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete personal dua</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
