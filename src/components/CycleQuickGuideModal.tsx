import React from 'react';
import {
  ArrowRight,
  Check,
  ExternalLink,
  Heart,
  ListChecks,
  RotateCcw,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { TabId } from '../types/app';
import { GHUSL_STEP_CHECKLIST, LEARN_SOURCES } from '../data/learnData';

interface CycleQuickGuideModalProps {
  ghuslChecklist: string[];
  onToggleGhuslStep: (stepId: string) => void;
  onResetGhuslChecklist: () => void;
  onNavigate: (tab: TabId) => void;
  onClose: () => void;
}

export function CycleQuickGuideModal({
  ghuslChecklist,
  onToggleGhuslStep,
  onResetGhuslChecklist,
  onNavigate,
  onClose,
}: CycleQuickGuideModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C191A]/45 dark:bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 18 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-xl max-h-[90dvh] flex flex-col rounded-t-[2rem] sm:rounded-[2rem] bg-white dark:bg-[#191618] border border-transparent dark:border-[#2E292B] shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-guide-title"
      >
        {/* Sticky Modal Header */}
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-[#F0ECEA] dark:border-[#2B2628]">
          <div className="space-y-0.5">
            <h2
              id="quick-guide-title"
              className="text-xl font-extrabold tracking-tight text-[#1C191A] dark:text-[#F4EFF0]"
            >
              Cycle &amp; Worship Guide
            </h2>
            <p className="text-xs font-medium text-[#736D6F] dark:text-[#A49C9F]">
              This info follows the Hanafi madhhab · What pauses · Normal bleeding range · Ghusl
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F4F1F0] dark:bg-[#272325] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#353032] transition-colors cursor-pointer"
            aria-label="Close guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* 1. What Stays Open & What Pauses */}
          <section className="rounded-3xl bg-[#F6F3F8] dark:bg-[#211E26] p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <Heart className="h-4 w-4 text-[#9B6978] dark:text-[#E2A8BA]" />
              <h3 className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                What pauses &amp; what stays open
              </h3>
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm text-[#4A4446] dark:text-[#D3CCD8] leading-relaxed">
              <div className="rounded-2xl bg-white dark:bg-[#2A2630] p-3.5 space-y-1">
                <p className="font-bold text-[#1C191A] dark:text-[#F4EFF0]">Stays open</p>
                <p className="text-xs text-[#57515A] dark:text-[#B9B0C0]">
                  Dhikr, short Qurʾānic verses habitually used as duʿāʾ or dhikr (without intending
                  Qurʾān recitation), and seeking knowledge.
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#2A2630] p-3.5 space-y-2">
                <p className="font-bold text-[#1C191A] dark:text-[#F4EFF0]">Pauses during ḥayḍ</p>
                <ul className="space-y-1.5 text-xs text-[#57515A] dark:text-[#B9B0C0]">
                  <li>
                    <strong className="font-semibold text-[#1C191A] dark:text-[#F4EFF0]">Ṣalāh &amp; sajdah:</strong>{' '}
                    Excused and not made up later.
                  </li>
                  <li>
                    <strong className="font-semibold text-[#1C191A] dark:text-[#F4EFF0]">Fasting:</strong>{' '}
                    Missed obligatory fasts (and any voluntary fast interrupted by menstruation) are
                    made up later (qaḍāʾ).
                  </li>
                  <li>
                    <strong className="font-semibold text-[#1C191A] dark:text-[#F4EFF0]">
                      Qurʾān recitation &amp; touching the muṣḥaf:
                    </strong>{' '}
                    Pause direct recitation and touching without a separate external cover.
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* 2. Normal Range Accepted as Bleeding (Hayd) */}
          <section className="rounded-3xl bg-[#F8F5F3] dark:bg-[#211D1F] p-5 space-y-3.5">
            <h3 className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
              Normal range accepted as bleeding (ḥayḍ)
            </h3>

            <div className="divide-y divide-[#EAE4E1] dark:divide-[#302A2D]">
              <div className="py-2.5 flex items-center justify-between gap-4">
                <div className="tabular-nums">
                  <p className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">3 days</p>
                  <p className="text-[11px] text-[#6E686A] dark:text-[#A49C9F]">72 hours</p>
                </div>
                <p className="text-xs sm:text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0] text-right">
                  Shortest ḥayḍ
                </p>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <div className="tabular-nums">
                  <p className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">10 days</p>
                  <p className="text-[11px] text-[#6E686A] dark:text-[#A49C9F]">240 hours</p>
                </div>
                <p className="text-xs sm:text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0] text-right">
                  Longest ḥayḍ
                </p>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <div className="tabular-nums">
                  <p className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">15 days</p>
                  <p className="text-[11px] text-[#6E686A] dark:text-[#A49C9F]">360 hours</p>
                </div>
                <p className="text-xs sm:text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0] text-right">
                  Shortest purity (ṭuhr) between periods
                </p>
              </div>
            </div>

            <ul className="space-y-1.5 text-xs text-[#544E50] dark:text-[#C5BDBF] leading-relaxed">
              <li className="flex items-start gap-2">
                <Check className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#8E6069] dark:text-[#DF9FAE]" />
                <span>
                  Pure days inside a valid 10-day period count as part of the bleeding, and bleeding
                  returning within 15 days links back to the previous bleeding.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#8E6069] dark:text-[#DF9FAE]" />
                <span>
                  Bleeding under 3 days, over 10 days, or before 15 days of purity is irregular
                  bleeding (istiḥāḍah), which does not pause ṣalāh or fasting.
                </span>
              </li>
            </ul>
          </section>

          {/* 3. Ghusl (Purification) */}
          <section className="rounded-3xl bg-[#F3F6F3] dark:bg-[#1C221E] p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ListChecks className="h-4 w-4 text-[#6D93AC] dark:text-[#9FC6E0]" />
                <h3 className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                  Ghusl (purification)
                </h3>
              </div>
              {ghuslChecklist.length > 0 && (
                <button
                  type="button"
                  onClick={onResetGhuslChecklist}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#6E686A] dark:text-[#A49C9F] hover:text-[#1C191A] dark:hover:text-[#F4EFF0] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <p className="text-xs text-[#525A55] dark:text-[#B2BDB6] leading-relaxed">
              <strong className="font-bold text-[#1C191A] dark:text-[#F4EFF0]">
                3 farḍ (obligatory) acts:
              </strong>{' '}
              rinse the mouth, rinse the nose, and ensure the whole body is washed.
            </p>

            <div className="space-y-1.5">
              {GHUSL_STEP_CHECKLIST.map((step, idx) => {
                const checked = ghuslChecklist.includes(step.id);
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => onToggleGhuslStep(step.id)}
                    className={`w-full min-h-[44px] text-left rounded-2xl px-3.5 py-2 flex items-center gap-3 transition-colors cursor-pointer ${
                      checked
                        ? 'bg-white/90 dark:bg-[#262E29]'
                        : 'bg-white/65 dark:bg-[#222925] hover:bg-white dark:hover:bg-[#2A332E]'
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        checked
                          ? 'bg-[#8E6069] border-[#8E6069] text-white'
                          : 'border-[#BDB7B9] dark:border-[#55615A] bg-transparent'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </span>
                    <span className="text-xs font-bold text-[#6E686A] dark:text-[#A0ADA5] tabular-nums w-4">
                      {idx + 1}.
                    </span>
                    <span
                      className={`flex-1 text-xs sm:text-sm font-semibold leading-snug ${
                        checked
                          ? 'line-through text-[#8A8385] dark:text-[#86928B]'
                          : 'text-[#1C191A] dark:text-[#F4EFF0]'
                      }`}
                    >
                      {step.label}
                    </span>
                    <span className="text-[11px] font-semibold text-[#7A7275] dark:text-[#9AA8A0]">
                      {step.tag}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Sources */}
          <section className="space-y-2.5 pt-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#736D6F] dark:text-[#968E91]">
              Sources
            </h3>
            <div className="space-y-2">
              {LEARN_SOURCES.map((src) => (
                <a
                  key={src.id}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start justify-between gap-3 rounded-2xl bg-[#F6F3F2] dark:bg-[#231F21] p-3 hover:bg-[#EFEBE9] dark:hover:bg-[#2D282A] transition-colors"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-bold text-[#1C191A] dark:text-[#F4EFF0] leading-snug">
                      {src.title}
                    </p>
                    <p className="text-[11px] text-[#6E686A] dark:text-[#A49C9F]">{src.publisher}</p>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#8E6069] dark:text-[#DF9FAE]" />
                </a>
              ))}
            </div>
            <p className="text-[11px] text-[#736D6F] dark:text-[#968E91] leading-relaxed">
              Individual circumstances may require personalized guidance from a scholar.
            </p>
          </section>
        </div>

        {/* Modal Footer Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-t border-[#F0ECEA] dark:border-[#2B2628] bg-[#FAF9F8] dark:bg-[#1E1A1C]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('cycle');
            }}
            className="min-h-[42px] rounded-full bg-white dark:bg-[#2A2527] px-4 text-xs font-bold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EFECEB] dark:hover:bg-[#353033] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Track make-up fasts in Cycle</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('tasbih');
            }}
            className="btn-pastel-rose min-h-[42px] rounded-full px-5 text-xs font-bold text-white cursor-pointer"
          >
            Open Tasbih
          </button>
        </div>
      </motion.div>
    </div>
  );
}
