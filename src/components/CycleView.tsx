import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Droplets,
  Minus,
  Moon,
  Plus,
  Trash2,
} from 'lucide-react';
import { CycleDayLog, CycleState, MakeUpFastsState } from '../types/app';
import { ModuleIllustration } from './PastelIcons';

interface CycleViewProps {
  cycle: CycleState;
  makeUpFasts: MakeUpFastsState;
  stayConnectedMenses: boolean;
  onUpdateCycle: (next: CycleState) => void;
  onUpdateMakeUpFasts: (next: MakeUpFastsState) => void;
  onToggleStayConnected: (enabled: boolean) => void;
  onCopyCycleSummary: () => void;
  onNotify: (msg: string) => void;
}

type CyclePhase = 'Menstrual' | 'Follicular' | 'Ovulation' | 'Luteal';

const SYMPTOMS = [
  'Cramps',
  'Fatigue',
  'Headache',
  'Bloating',
  'Backache',
  'Peaceful',
  'Reflective',
  'Grateful',
];

const FLOW_LEVELS: Array<{ id: NonNullable<CycleDayLog['flow']>; label: string }> = [
  { id: 'spotting', label: 'Spotting' },
  { id: 'light', label: 'Light' },
  { id: 'medium', label: 'Medium' },
  { id: 'heavy', label: 'Heavy' },
];

const DISCHARGE_SIGNS: Array<{ id: NonNullable<CycleDayLog['dischargeSign']>; label: string }> = [
  { id: 'red', label: 'Red' },
  { id: 'brown', label: 'Brown' },
  { id: 'yellow', label: 'Yellowish' },
  { id: 'clear', label: 'Clear / White' },
];

const PHASE_DOT_COLOR: Record<CyclePhase, string> = {
  Menstrual: '#D8A68A',
  Follicular: '#9DB895',
  Ovulation: '#D9C66A',
  Luteal: '#B4A4CC',
};

function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(ymd: string, offset: number): string {
  const base = new Date(ymd + 'T00:00:00');
  base.setDate(base.getDate() + offset);
  return toYmd(base);
}

function diffDaysBetween(startYmd: string, endYmd: string): number {
  const a = new Date(startYmd + 'T00:00:00').getTime();
  const b = new Date(endYmd + 'T00:00:00').getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const clampedSpan = Math.min(359.5, Math.max(2, endAngle - startAngle));
  const actualEnd = startAngle + clampedSpan;
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, actualEnd);
  const largeArcFlag = clampedSpan > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function getPhaseForCycleDay(day: number, periodLength: number, cycleLength: number): CyclePhase {
  const ovulationDay = Math.max(periodLength + 3, cycleLength - 14);
  if (day <= periodLength) return 'Menstrual';
  if (day < ovulationDay - 1) return 'Follicular';
  if (day <= ovulationDay + 1) return 'Ovulation';
  return 'Luteal';
}

export function CycleView({
  cycle,
  makeUpFasts,
  stayConnectedMenses,
  onUpdateCycle,
  onUpdateMakeUpFasts,
  onToggleStayConnected,
  onCopyCycleSummary,
  onNotify,
}: CycleViewProps) {
  const todayStr = useMemo(() => toYmd(new Date()), []);
  const [viewDate, setViewDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [draggingRing, setDraggingRing] = useState(false);

  // Nested UI state to keep Cycle compact while preserving every feature
  const [activePanel, setActivePanel] = useState<'calendar' | 'fasts' | 'settings'>('calendar');
  const [showDayLogDetails, setShowDayLogDetails] = useState(false);

  // Interactive Make-up Fasts state
  const [showScheduleFast, setShowScheduleFast] = useState(false);
  const [scheduleDateInput, setScheduleDateInput] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    return toYmd(d);
  });

  const ringSvgRef = useRef<SVGSVGElement | null>(null);
  const logSectionRef = useRef<HTMLDivElement | null>(null);

  const handleScheduleFastDate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleDateInput) return;
    if (makeUpFasts.scheduledDates.includes(scheduleDateInput)) {
      onNotify('That date is already scheduled for a make-up fast');
      return;
    }
    onUpdateMakeUpFasts({
      ...makeUpFasts,
      scheduledDates: [...makeUpFasts.scheduledDates, scheduleDateInput].sort(),
    });
    setShowScheduleFast(false);
    onNotify('Make-up fast date scheduled');
  };

  // Current cycle window start (aligned to lastPeriodStart modulo cycleLength)
  const currentCycleAnchorStart = useMemo(() => {
    const diff = diffDaysBetween(cycle.lastPeriodStart, todayStr);
    if (diff < 0) return cycle.lastPeriodStart;
    const completedCycles = Math.floor(diff / cycle.cycleLength);
    return addDays(cycle.lastPeriodStart, completedCycles * cycle.cycleLength);
  }, [cycle.lastPeriodStart, cycle.cycleLength, todayStr]);

  const todayCycleDay = useMemo(() => {
    const diff = diffDaysBetween(currentCycleAnchorStart, todayStr);
    return ((diff % cycle.cycleLength) + cycle.cycleLength) % cycle.cycleLength + 1;
  }, [currentCycleAnchorStart, todayStr, cycle.cycleLength]);

  const selectedCycleDay = useMemo(() => {
    const diff = diffDaysBetween(currentCycleAnchorStart, selectedDate);
    return ((diff % cycle.cycleLength) + cycle.cycleLength) % cycle.cycleLength + 1;
  }, [currentCycleAnchorStart, selectedDate, cycle.cycleLength]);

  const selectedLog: CycleDayLog = cycle.logs[selectedDate] ?? {
    date: selectedDate,
    isPeriod: false,
    symptoms: [],
  };

  const selectedPhase = useMemo(() => {
    if (selectedLog.isPeriod) return 'Menstrual';
    return getPhaseForCycleDay(selectedCycleDay, cycle.periodLength, cycle.cycleLength);
  }, [selectedLog.isPeriod, selectedCycleDay, cycle.periodLength, cycle.cycleLength]);

  const daysUntilNextFromSelected = useMemo(() => {
    return Math.max(0, cycle.cycleLength - selectedCycleDay + 1);
  }, [cycle.cycleLength, selectedCycleDay]);

  const nextPredictedDateLabel = useMemo(() => {
    const nextStart = addDays(currentCycleAnchorStart, cycle.cycleLength);
    return new Date(nextStart + 'T00:00:00').toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  }, [currentCycleAnchorStart, cycle.cycleLength]);

  // Select a cycle day (1..cycleLength) within the current cycle
  const selectCycleDay = (day: number) => {
    const clamped = Math.max(1, Math.min(cycle.cycleLength, day));
    const targetYmd = addDays(currentCycleAnchorStart, clamped - 1);
    setSelectedDate(targetYmd);
    const dt = new Date(targetYmd + 'T00:00:00');
    if (dt.getMonth() !== viewDate.getMonth() || dt.getFullYear() !== viewDate.getFullYear()) {
      setViewDate(new Date(dt.getFullYear(), dt.getMonth(), 1));
    }
  };

  const stepSelectedDate = (deltaDays: number) => {
    const nextYmd = addDays(selectedDate, deltaDays);
    setSelectedDate(nextYmd);
    const dt = new Date(nextYmd + 'T00:00:00');
    if (dt.getMonth() !== viewDate.getMonth() || dt.getFullYear() !== viewDate.getFullYear()) {
      setViewDate(new Date(dt.getFullYear(), dt.getMonth(), 1));
    }
  };

  const handleRingPointer = (clientX: number, clientY: number) => {
    const svg = ringSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    // Angle clockwise from 12 o'clock (0..360)
    let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (angle < 0) angle += 360;
    const rawDay = Math.round((angle / 360) * cycle.cycleLength) + 1;
    const normalizedDay = rawDay > cycle.cycleLength ? 1 : Math.max(1, rawDay);
    selectCycleDay(normalizedDay);
  };

  const calendarDays = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ dateStr: string; dayNum: number }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ dateStr: '', dayNum: 0 });
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        dateStr: toYmd(new Date(year, month, d)),
        dayNum: d,
      });
    }
    return cells;
  }, [viewDate]);

  const updateDayLog = (patch: Partial<CycleDayLog>) => {
    const nextLog: CycleDayLog = {
      ...selectedLog,
      ...patch,
      date: selectedDate,
    };
    const nextLogs = { ...cycle.logs, [selectedDate]: nextLog };
    const isTodayToggled = selectedDate === todayStr && patch.isPeriod !== undefined;
    onUpdateCycle({
      ...cycle,
      isCurrentlyOnPeriod: isTodayToggled ? Boolean(patch.isPeriod) : cycle.isCurrentlyOnPeriod,
      lastPeriodStart:
        patch.isPeriod && selectedDate > cycle.lastPeriodStart
          ? selectedDate
          : cycle.lastPeriodStart,
      logs: nextLogs,
    });
  };

  const togglePeriodToday = () => {
    const nextActive = !cycle.isCurrentlyOnPeriod;
    const existingToday = cycle.logs[todayStr] ?? {
      date: todayStr,
      isPeriod: false,
      symptoms: [],
    };
    onUpdateCycle({
      ...cycle,
      isCurrentlyOnPeriod: nextActive,
      lastPeriodStart: nextActive ? todayStr : cycle.lastPeriodStart,
      logs: {
        ...cycle.logs,
        [todayStr]: {
          ...existingToday,
          isPeriod: nextActive,
          flow: nextActive ? existingToday.flow || 'medium' : undefined,
        },
      },
    });
    setSelectedDate(todayStr);
  };

  const toggleSymptom = (symptom: string) => {
    const has = selectedLog.symptoms.includes(symptom);
    updateDayLog({
      symptoms: has
        ? selectedLog.symptoms.filter((s) => s !== symptom)
        : [...selectedLog.symptoms, symptom],
    });
  };

  // Build the 4 phase arc spans in degrees (0..360)
  const phaseArcs = useMemo(() => {
    const len = cycle.cycleLength;
    const pLen = Math.min(len - 4, Math.max(3, cycle.periodLength));
    const ovStart = Math.max(pLen + 2, len - 15);
    const ovEnd = Math.min(len - 2, ovStart + 2);
    const toDeg = (dayZeroBased: number) => (dayZeroBased / len) * 360;

    return {
      menstrual: describeArc(140, 140, 108, toDeg(0) + 2, toDeg(pLen) - 2),
      follicular: describeArc(140, 140, 108, toDeg(pLen) + 2, toDeg(ovStart - 1) - 2),
      ovulation: describeArc(140, 140, 108, toDeg(ovStart - 1) + 2, toDeg(ovEnd) - 2),
      luteal: describeArc(140, 140, 108, toDeg(ovEnd) + 2, 358),
    };
  }, [cycle.cycleLength, cycle.periodLength]);

  const handleAngle = ((selectedCycleDay - 1) / cycle.cycleLength) * 360;
  const handlePos = polarToCartesian(140, 140, 108, handleAngle);

  const selectedDateFormatted = new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const monthTitle = viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const estimatedTuhr = Math.max(15, cycle.cycleLength - cycle.periodLength);
  const remainingFasts = Math.max(0, makeUpFasts.totalOwed - makeUpFasts.completed);
  const fastPct =
    makeUpFasts.totalOwed > 0
      ? Math.min(100, Math.round((makeUpFasts.completed / makeUpFasts.totalOwed) * 100))
      : 100;
  const phaseDotColor = PHASE_DOT_COLOR[selectedPhase];

  // Check if a calendar date falls in the predicted next period window
  const isPredictedPeriodDate = (dateStr: string) => {
    if (!dateStr || cycle.logs[dateStr]?.isPeriod) return false;
    const diff = diffDaysBetween(currentCycleAnchorStart, dateStr);
    if (diff < cycle.cycleLength) return false;
    const dayInFutureCycle = (diff % cycle.cycleLength) + 1;
    return dayInFutureCycle <= cycle.periodLength;
  };

  return (
    <div className="space-y-5">
      {/* Header Row with Copy Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#1C191A] dark:text-[#F4EFF0]">
            Cycle
          </h1>
          <p className="text-sm font-medium text-[#6E686A] dark:text-[#A49C9F]">
            Track your pattern, phases, and spiritual rhythm
          </p>
        </div>

        <button
          type="button"
          onClick={onCopyCycleSummary}
          className="min-h-[40px] rounded-full bg-[#F3F0EE] dark:bg-[#242022] px-4 text-xs font-bold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#332E30] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Copy className="h-3.5 w-3.5" />
          <span>Copy summary</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Draggable Multi-Phase Cycle Ring + Phase Guidance + Stay Connected */}
        <div className="lg:col-span-5 space-y-4">
          {/* Interactive Draggable Cycle Ring Card */}
          <section className="rounded-3xl bg-[#F8F5F4] dark:bg-[#1E1B1D] border border-[#EFEAE8] dark:border-[#2E292B] p-5 sm:p-6 space-y-4 text-center">
            <div className="relative mx-auto w-full max-w-[276px] select-none touch-none">
              <svg
                ref={ringSvgRef}
                viewBox="0 0 280 280"
                className="w-full h-auto cursor-grab active:cursor-grabbing overflow-visible"
                role="slider"
                aria-label="Cycle day ring selector"
                aria-valuemin={1}
                aria-valuemax={cycle.cycleLength}
                aria-valuenow={selectedCycleDay}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    stepSelectedDate(1);
                  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    stepSelectedDate(-1);
                  }
                }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDraggingRing(true);
                  handleRingPointer(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (!draggingRing) return;
                  handleRingPointer(e.clientX, e.clientY);
                }}
                onPointerUp={(e) => {
                  if (draggingRing) {
                    setDraggingRing(false);
                    try {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    } catch {
                      // ignore capture errors
                    }
                  }
                }}
                onPointerCancel={() => setDraggingRing(false)}
              >
                {/* Base subtle track */}
                <circle
                  cx="140"
                  cy="140"
                  r="108"
                  fill="none"
                  className="stroke-[#ECE6E4] dark:stroke-[#2D272A]"
                  strokeWidth="20"
                />

                {/* 4 Phase Arcs */}
                <path
                  d={phaseArcs.luteal}
                  fill="none"
                  className="stroke-[#CEC4DC] dark:stroke-[#685887]"
                  strokeWidth="20"
                  strokeLinecap="round"
                />
                <path
                  d={phaseArcs.menstrual}
                  fill="none"
                  className="stroke-[#E6C7B3] dark:stroke-[#8C5A4B]"
                  strokeWidth="20"
                  strokeLinecap="round"
                />
                <path
                  d={phaseArcs.follicular}
                  fill="none"
                  className="stroke-[#BACBB4] dark:stroke-[#4F7456]"
                  strokeWidth="20"
                  strokeLinecap="round"
                />
                <path
                  d={phaseArcs.ovulation}
                  fill="none"
                  className="stroke-[#E5D79E] dark:stroke-[#9A843B]"
                  strokeWidth="20"
                  strokeLinecap="round"
                />

                {/* Draggable Day Handle */}
                <g transform={`translate(${handlePos.x}, ${handlePos.y})`}>
                  <circle
                    r="19"
                    className="fill-white dark:fill-[#1C191B] stroke-[#1C191A] dark:stroke-[#F4EFF0]"
                    strokeWidth="2.4"
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="fill-[#1C191A] dark:fill-[#F4EFF0] text-[15px] font-extrabold tabular-nums select-none"
                  >
                    {selectedCycleDay}
                  </text>
                </g>
              </svg>

              {/* Center Readout Inside Ring */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-12 text-center">
                <span className="text-xs font-medium text-[#6E686A] dark:text-[#A49C9F]">
                  {selectedDateFormatted}
                </span>
                <div className="mt-1 flex items-center justify-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full ring-1 ring-[#1C191A]/40 dark:ring-white/40"
                    style={{ backgroundColor: phaseDotColor }}
                    aria-hidden="true"
                  />
                  <span className="text-xl font-extrabold text-[#1C191A] dark:text-[#F4EFF0] tracking-tight">
                    {selectedPhase}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#6E686A] dark:text-[#A49C9F] leading-snug tabular-nums">
                  {selectedPhase === 'Menstrual'
                    ? selectedLog.isPeriod
                      ? `Day ${selectedCycleDay} · period logged`
                      : `Day ${selectedCycleDay} of ${cycle.periodLength} · estimate`
                    : `Period in ${daysUntilNextFromSelected}d · estimate`}
                </p>
              </div>
            </div>

            {/* Day Stepper + Back to Today */}
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => stepSelectedDate(-1)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-[#2A2527] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EFECEB] dark:hover:bg-[#363033] transition-colors cursor-pointer"
                aria-label="Previous day"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedDate(todayStr);
                  setViewDate(new Date());
                }}
                className={`min-h-[40px] rounded-full px-4 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedDate === todayStr
                    ? 'bg-white dark:bg-[#2A2527] text-[#6E686A] dark:text-[#A49C9F]'
                    : 'bg-[#1C191A] dark:bg-[#F4EFF0] text-white dark:text-[#141213]'
                }`}
              >
                {selectedDate === todayStr ? `Today · Day ${todayCycleDay}` : 'Back to today'}
              </button>

              <button
                type="button"
                onClick={() => stepSelectedDate(1)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-[#2A2527] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EFECEB] dark:hover:bg-[#363033] transition-colors cursor-pointer"
                aria-label="Next day"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs font-medium text-[#6E686A] dark:text-[#A49C9F]">
              Drag the ring to travel through your cycle.
            </p>

            {/* Primary Action Row */}
            <div className="grid grid-cols-2 gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={togglePeriodToday}
                className="btn-pastel-rose min-h-[46px] rounded-full px-4 text-sm font-bold text-white cursor-pointer whitespace-nowrap"
              >
                {cycle.isCurrentlyOnPeriod ? 'Period ended' : 'Period started'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedDate(todayStr);
                  setViewDate(new Date());
                  setActivePanel('calendar');
                  setShowDayLogDetails(true);
                  window.setTimeout(() => {
                    logSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }, 60);
                }}
                className="min-h-[46px] rounded-full bg-white dark:bg-[#2B2628] px-4 text-sm font-bold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EFECEB] dark:hover:bg-[#383235] transition-colors cursor-pointer whitespace-nowrap"
              >
                Log today
              </button>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Nested Segmented Workspace (Calendar & Log · Make-up Fasts · Habit & Alerts) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Segmented Section Switcher */}
          <div
            className="grid grid-cols-3 gap-1 rounded-2xl bg-[#F4F1F0] dark:bg-[#221E20] p-1"
            role="tablist"
            aria-label="Cycle sections"
          >
            {(
              [
                { id: 'calendar', label: 'Calendar & Log' },
                {
                  id: 'fasts',
                  label: remainingFasts > 0 ? `Fasts (${remainingFasts})` : 'Make-up Fasts',
                },
                { id: 'settings', label: 'Habit & Alerts' },
              ] as const
            ).map((tab) => {
              const active = activePanel === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActivePanel(tab.id)}
                  className={`min-h-[40px] rounded-xl px-2.5 text-xs font-bold transition-all cursor-pointer truncate ${
                    active
                      ? 'bg-white dark:bg-[#312B2E] text-[#1C191A] dark:text-[#F4EFF0] shadow-xs'
                      : 'text-[#6A6466] dark:text-[#A49C9F] hover:text-[#1C191A] dark:hover:text-[#F4EFF0]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* PANEL 1: CALENDAR & COLLAPSIBLE DAY LOG */}
          {activePanel === 'calendar' && (
            <div className="space-y-3.5">
              {/* Interactive Monthly Calendar */}
              <section className="rounded-3xl bg-[#F6F3F2] dark:bg-[#1E1B1D] p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                      {monthTitle}
                    </h2>
                    <p className="text-[11px] text-[#736D6F] dark:text-[#9D9598]">
                      Tap any date to inspect or log period, signs, and notes
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#2B2628] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#363033] cursor-pointer"
                      aria-label="Previous month"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#2B2628] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#363033] cursor-pointer"
                      aria-label="Next month"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-[#736D6F] dark:text-[#9D9598]">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <span key={d} className="py-1">
                      {d}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {calendarDays.map((cell, idx) => {
                    if (!cell.dateStr) return <div key={`empty-${idx}`} />;
                    const log = cycle.logs[cell.dateStr];
                    const isSelected = cell.dateStr === selectedDate;
                    const isToday = cell.dateStr === todayStr;
                    const isPeriod = Boolean(log?.isPeriod);
                    const isPredicted = isPredictedPeriodDate(cell.dateStr);
                    const hasExtra = Boolean(log && (log.symptoms.length > 0 || log.note?.trim()));

                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        onClick={() => setSelectedDate(cell.dateStr)}
                        className={`relative min-h-[42px] rounded-full text-xs font-bold tabular-nums transition-all flex flex-col items-center justify-center cursor-pointer ${
                          isSelected
                            ? 'bg-[#1C191A] text-white dark:bg-[#F4EFF0] dark:text-[#141213]'
                            : isPeriod
                              ? 'bg-[#EFE0E4] dark:bg-[#3D2830] text-[#6A3844] dark:text-[#F2C9D2] hover:bg-[#E7D2D8] dark:hover:bg-[#4B313B]'
                              : isPredicted
                                ? 'bg-white/75 dark:bg-[#262123] text-[#7A545E] dark:text-[#D5A7B3] border border-dashed border-[#C79AA5] dark:border-[#7B525E]'
                                : 'bg-white dark:bg-[#272325] text-[#1C191A] dark:text-[#E5DFE1] hover:bg-[#EAE5E3] dark:hover:bg-[#332E30]'
                        } ${isToday && !isSelected ? 'ring-2 ring-[#966973] dark:ring-[#B6848E]' : ''}`}
                      >
                        <span>{cell.dayNum}</span>
                        {(isPeriod || hasExtra) && (
                          <span className="mt-0.5 flex items-center gap-0.5">
                            {isPeriod && (
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  isSelected
                                    ? 'bg-[#E3B4BF] dark:bg-[#8E6069]'
                                    : 'bg-[#8E6069] dark:bg-[#DF9FAE]'
                                }`}
                              />
                            )}
                            {hasExtra && !isPeriod && (
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  isSelected
                                    ? 'bg-white/70 dark:bg-[#141213]/60'
                                    : 'bg-[#8E9BA8] dark:bg-[#8FA6B8]'
                                }`}
                              />
                            )}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Subtle Calendar Legend */}
                <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] font-medium text-[#6E686A] dark:text-[#A49C9F]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#EFE0E4] dark:bg-[#3D2830] ring-1 ring-[#8E6069]/50" />
                    <span>Logged period</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full border border-dashed border-[#C79AA5] dark:border-[#7B525E]" />
                    <span>Estimated period</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#8E9BA8]" />
                    <span>Notes / symptoms</span>
                  </span>
                </div>
              </section>

              {/* Compact Collapsible Day Log Drawer */}
              <section
                ref={logSectionRef}
                className="rounded-3xl bg-[#F7F3EA] dark:bg-[#231F1D] p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowDayLogDetails((v) => !v)}
                    className="flex-1 min-w-[180px] text-left space-y-0.5 cursor-pointer"
                    aria-expanded={showDayLogDetails}
                  >
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm sm:text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                        Log for {selectedDateFormatted}
                      </h3>
                      <span className="text-[#7A7162] dark:text-[#B4AA99]">
                        {showDayLogDetails ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E686A] dark:text-[#B4AA99] truncate">
                      {[
                        selectedLog.isPeriod
                          ? `${selectedLog.flow ?? 'Period'} flow`
                          : 'No period logged',
                        selectedLog.dischargeSign ? selectedLog.dischargeSign : null,
                        selectedLog.symptoms.length > 0
                          ? `${selectedLog.symptoms.length} symptom${selectedLog.symptoms.length > 1 ? 's' : ''}`
                          : null,
                        selectedLog.note?.trim() ? 'Note added' : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}{' '}
                      · {showDayLogDetails ? 'Tap to collapse' : 'Tap to edit details'}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const nextIsPeriod = !selectedLog.isPeriod;
                      updateDayLog({
                        isPeriod: nextIsPeriod,
                        flow: nextIsPeriod ? selectedLog.flow || 'medium' : undefined,
                      });
                      if (nextIsPeriod) setShowDayLogDetails(true);
                    }}
                    className={`min-h-[40px] rounded-full px-4 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                      selectedLog.isPeriod
                        ? 'bg-[#8B5D66] text-white'
                        : 'bg-white dark:bg-[#312C29] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EFECE6] dark:hover:bg-[#3D3733]'
                    }`}
                  >
                    <Droplets className="h-3.5 w-3.5" />
                    <span>{selectedLog.isPeriod ? 'Period Logged' : 'Mark Period Day'}</span>
                  </button>
                </div>

                {showDayLogDetails && (
                  <div className="space-y-4 pt-3 border-t border-[#EAE2D2] dark:border-[#363029]">
                    {selectedLog.isPeriod && (
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <p className="text-xs font-bold text-[#524C4E] dark:text-[#C5BDB0]">
                            Flow intensity
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {FLOW_LEVELS.map((lvl) => (
                              <button
                                key={lvl.id}
                                type="button"
                                onClick={() => updateDayLog({ flow: lvl.id })}
                                className={`min-h-[38px] rounded-full px-4 text-xs font-bold transition-colors cursor-pointer ${
                                  selectedLog.flow === lvl.id
                                    ? 'bg-[#8B5D66] text-white'
                                    : 'bg-white dark:bg-[#312C29] text-[#524C4E] dark:text-[#D5CED0] hover:bg-[#EFECE6] dark:hover:bg-[#3D3733]'
                                }`}
                              >
                                {lvl.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <p className="text-xs font-bold text-[#524C4E] dark:text-[#C5BDB0]">
                            Sign / color{' '}
                            <span className="font-normal text-[#7A7162] dark:text-[#A49B8C]">
                              (optional)
                            </span>
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {DISCHARGE_SIGNS.map((sign) => {
                              const active = selectedLog.dischargeSign === sign.id;
                              return (
                                <button
                                  key={sign.id}
                                  type="button"
                                  onClick={() =>
                                    updateDayLog({ dischargeSign: active ? undefined : sign.id })
                                  }
                                  className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-[#1C191A] text-white dark:bg-[#F4EFF0] dark:text-[#141213]'
                                      : 'bg-white dark:bg-[#312C29] text-[#524C4E] dark:text-[#D5CED0] hover:bg-[#EFECE6] dark:hover:bg-[#3D3733]'
                                  }`}
                                >
                                  {sign.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[#524C4E] dark:text-[#C5BDB0]">
                        Mood &amp; symptoms
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {SYMPTOMS.map((sym) => {
                          const active = selectedLog.symptoms.includes(sym);
                          return (
                            <button
                              key={sym}
                              type="button"
                              onClick={() => toggleSymptom(sym)}
                              className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#1C191A] text-white dark:bg-[#F4EFF0] dark:text-[#141213]'
                                  : 'bg-white dark:bg-[#312C29] text-[#524C4E] dark:text-[#D5CED0] hover:bg-[#EFECE6] dark:hover:bg-[#3D3733]'
                              }`}
                            >
                              {sym}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="cycle-day-note"
                        className="block text-xs font-bold text-[#524C4E] dark:text-[#C5BDB0]"
                      >
                        Personal note
                      </label>
                      <textarea
                        id="cycle-day-note"
                        rows={2}
                        value={selectedLog.note ?? ''}
                        onChange={(e) => updateDayLog({ note: e.target.value })}
                        placeholder="Optional note—e.g. started before Asr, noticed clear sign, took ghusl after Maghrib..."
                        className="w-full rounded-2xl bg-white dark:bg-[#312C29] px-3.5 py-2.5 text-xs sm:text-sm text-[#1C191A] dark:text-[#F4EFF0] placeholder:text-[#968E8C] dark:placeholder:text-[#8E8680] focus:outline-none focus:ring-2 focus:ring-[#8E6069]/40 resize-none"
                      />
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* PANEL 2: MAKE-UP FASTS (QADA) */}
          {activePanel === 'fasts' && (
            <section className="rounded-3xl bg-[#F7F3EA] dark:bg-[#24201C] border border-[#EDE6D8] dark:border-[#363029] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Moon className="h-4 w-4 text-[#8979A8] dark:text-[#C8B9E8]" />
                  <h2 className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                    Make-up fasts (qaḍāʾ)
                  </h2>
                </div>
                <span className="text-xs font-bold text-[#6E686A] dark:text-[#B4AA99] tabular-nums">
                  {makeUpFasts.completed} of {makeUpFasts.totalOwed} made up
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-3 tabular-nums">
                <p className="text-3xl font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                  {remainingFasts} left
                </p>
                <button
                  type="button"
                  onClick={() => setShowScheduleFast((v) => !v)}
                  className="min-h-[38px] rounded-full bg-white dark:bg-[#312C27] px-4 text-xs font-bold text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EFECE6] dark:hover:bg-[#3D3731] transition-colors cursor-pointer"
                >
                  {showScheduleFast ? 'Hide date picker' : 'Schedule a fast'}
                </button>
              </div>

              <div className="h-2.5 w-full rounded-full bg-white/90 dark:bg-[#342F2A] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#8EAAC2] dark:bg-[#7DA3C0] transition-all duration-300"
                  style={{ width: `${fastPct}%` }}
                />
              </div>

              {/* Inline Fasts Steppers */}
              <div className="pt-2 border-t border-[#E8E0D0] dark:border-[#3A332C] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-[#4A4446] dark:text-[#D5CED0]">
                    Total fasts owed
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateMakeUpFasts({
                          ...makeUpFasts,
                          totalOwed: Math.max(0, makeUpFasts.totalOwed - 1),
                          completed: Math.min(
                            makeUpFasts.completed,
                            Math.max(0, makeUpFasts.totalOwed - 1)
                          ),
                        })
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#312C27] text-[#1C191A] dark:text-[#F4EFF0] cursor-pointer"
                      aria-label="Decrease total fasts owed"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center text-sm font-extrabold tabular-nums text-[#1C191A] dark:text-[#F4EFF0]">
                      {makeUpFasts.totalOwed}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateMakeUpFasts({
                          ...makeUpFasts,
                          totalOwed: Math.min(30, makeUpFasts.totalOwed + 1),
                        })
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#312C27] text-[#1C191A] dark:text-[#F4EFF0] cursor-pointer"
                      aria-label="Increase total fasts owed"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-[#4A4446] dark:text-[#D5CED0]">
                    Fasts made up
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateMakeUpFasts({
                          ...makeUpFasts,
                          completed: Math.max(0, makeUpFasts.completed - 1),
                        })
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#312C27] text-[#1C191A] dark:text-[#F4EFF0] cursor-pointer"
                      aria-label="Decrease completed fasts"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center text-sm font-extrabold tabular-nums text-[#1C191A] dark:text-[#F4EFF0]">
                      {makeUpFasts.completed}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextCompleted = Math.min(
                          makeUpFasts.totalOwed,
                          makeUpFasts.completed + 1
                        );
                        onUpdateMakeUpFasts({
                          ...makeUpFasts,
                          completed: nextCompleted,
                        });
                        if (nextCompleted > makeUpFasts.completed) {
                          onNotify('Make-up fast logged! May Allah accept it.');
                        }
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#8E6069] text-white cursor-pointer"
                      aria-label="Log one fast made up"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {showScheduleFast && (
                <form
                  onSubmit={handleScheduleFastDate}
                  className="pt-3 border-t border-[#E8E0D0] dark:border-[#3A332C] flex flex-wrap items-center gap-2"
                >
                  <input
                    type="date"
                    value={scheduleDateInput}
                    onChange={(e) => setScheduleDateInput(e.target.value)}
                    className="min-h-[42px] flex-1 rounded-2xl bg-white dark:bg-[#312C27] px-3.5 text-sm font-semibold text-[#1C191A] dark:text-[#F4EFF0] focus:outline-none focus:ring-2 focus:ring-[#8E6069]/40"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] rounded-full bg-[#1C191A] dark:bg-[#F4EFF0] px-4 text-xs font-bold text-white dark:text-[#141213] cursor-pointer"
                  >
                    Save date
                  </button>
                </form>
              )}

              {makeUpFasts.scheduledDates.length > 0 && (
                <div className="pt-1 space-y-1.5">
                  <p className="text-[11px] font-bold text-[#6E686A] dark:text-[#B4AA99]">
                    Upcoming planned fasts
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {makeUpFasts.scheduledDates.map((dt) => (
                      <span
                        key={dt}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-[#312C27] px-3 py-1 text-xs font-semibold text-[#1C191A] dark:text-[#F4EFF0]"
                      >
                        <span>
                          {new Date(dt + 'T00:00:00').toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateMakeUpFasts({
                              ...makeUpFasts,
                              scheduledDates: makeUpFasts.scheduledDates.filter((d) => d !== dt),
                            })
                          }
                          aria-label={`Remove scheduled fast ${dt}`}
                          className="text-[#8C8587] hover:text-[#9E4558] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* PANEL 3: HABIT ('ADAH) & STAY CONNECTED ALERTS */}
          {activePanel === 'settings' && (
            <div className="space-y-4">
              {/* Cycle Habit ('Adah) Settings */}
              <section className="rounded-3xl bg-[#F6F3F2] dark:bg-[#1E1B1D] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                    Cycle habit (ʿādah) &amp; estimates
                  </h2>
                  <span className="text-xs font-semibold text-[#736D6F] dark:text-[#A49C9F]">
                    Next ~{nextPredictedDateLabel}
                  </span>
                </div>

                <div className="space-y-3">
                  {/* Period Length Stepper */}
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#1C191A] dark:text-[#F4EFF0]">
                        Usual period length
                      </p>
                      <p className="text-[11px] text-[#6E686A] dark:text-[#A49C9F]">
                        Normal ḥayḍ range: 3–10 days
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCycle({
                            ...cycle,
                            periodLength: Math.max(3, cycle.periodLength - 1),
                          })
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#2B2628] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#363033] cursor-pointer"
                        aria-label="Decrease usual period length"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-12 text-center text-sm font-extrabold tabular-nums text-[#1C191A] dark:text-[#F4EFF0]">
                        {cycle.periodLength}d
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCycle({
                            ...cycle,
                            periodLength: Math.min(10, cycle.periodLength + 1),
                          })
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#2B2628] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#363033] cursor-pointer"
                        aria-label="Increase usual period length"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Cycle Length Stepper */}
                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#EAE4E2] dark:border-[#2E292B]">
                    <div>
                      <p className="text-xs font-bold text-[#1C191A] dark:text-[#F4EFF0]">
                        Average cycle length
                      </p>
                      <p className="text-[11px] text-[#6E686A] dark:text-[#A49C9F] tabular-nums">
                        Estimated purity (ṭuhr): ~{estimatedTuhr} days
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCycle({
                            ...cycle,
                            cycleLength: Math.max(21, cycle.cycleLength - 1),
                          })
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#2B2628] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#363033] cursor-pointer"
                        aria-label="Decrease average cycle length"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-12 text-center text-sm font-extrabold tabular-nums text-[#1C191A] dark:text-[#F4EFF0]">
                        {cycle.cycleLength}d
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCycle({
                            ...cycle,
                            cycleLength: Math.min(40, cycle.cycleLength + 1),
                          })
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-[#2B2628] text-[#1C191A] dark:text-[#F4EFF0] hover:bg-[#EAE5E3] dark:hover:bg-[#363033] cursor-pointer"
                        aria-label="Increase average cycle length"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* Stay Connected at Salah Time Opt-In */}
              <section className="rounded-3xl bg-[#F3F5F8] dark:bg-[#1C2026] p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <ModuleIllustration type="crescent" size={42} className="shrink-0" />
                    <div>
                      <h4 className="text-sm font-extrabold text-[#1C191A] dark:text-[#F4EFF0]">
                        Stay Connected at Salah Time
                      </h4>
                      <p className="text-xs text-[#6E686A] dark:text-[#A5ADB8] leading-relaxed mt-0.5">
                        During menstruation, get brief check-in reminders around your usual prayer
                        times to pause for dua, dhikr, or reflection.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={stayConnectedMenses}
                    aria-label="Opt into stay connected reminders during menstruation"
                    onClick={() => onToggleStayConnected(!stayConnectedMenses)}
                    className={`relative shrink-0 h-7 w-12 rounded-full transition-colors cursor-pointer ${
                      stayConnectedMenses
                        ? 'bg-[#8E6069] dark:bg-[#A7737E]'
                        : 'bg-[#D6D1D3] dark:bg-[#3A3E46]'
                    }`}
                  >
                    <span
                      className={`block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                        stayConnectedMenses ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
